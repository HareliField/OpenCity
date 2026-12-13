"""Adapt Rocketbox bind translations to the scan, retaining animation axes and names."""
import json
import numpy as np
from package import GAME,transform

def ramp(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)

def center(points):
    return (points.max(0)+points.min(0))*.5

def unit(v):
    return v/np.linalg.norm(v)

class Rig:
    def __init__(self,v):
        self.nodes=json.loads((GAME/'models/Male_Adult_07.json').read_text())['nodes'][:82]
        self.nodes[0]['children']=[1]
        self.world=np.empty((len(self.nodes),4,4))
        self.arms={}; self.legs={}
        x,y,z=v.T
        self.target=p={1:[0,.961,-.01],2:[0,.961,-.01]}
        for i,h in enumerate([1.064,1.192,1.348,1.535,1.600],3):
            k=v[(abs(y-h)<.019)&(abs(x)<.135)]
            p[i]=[center(k)[0],h,center(k)[2]]
        p[6][2]=-.025; p[7][2]=-.014
        for s in (1,-1):
            shoulder=37 if s==1 else 56
            hip=74 if s==1 else 78
            leg=[]
            for i,h in enumerate([.961,.516,.115,.066]):
                k=v[(abs(y-h)<.024)&(s*x>.002)&(s*x<.28)]
                a=center(k);a[1]=h
                if i==3:
                    # A floor-level toe marker matches the mocap's toe-base ray.
                    a[2]=leg[2][2]+.133; a[1]=.004
                if i==2:a[2]=k[:,2].min()+.06
                p[hip+i]=a;leg.append(a)
            self.legs[s]=np.array(leg)
            top=v[(s*x>.145)&(s*x<.23)&(y>1.32)]
            sh=np.array([s*.192,top[:,1].max()-.079,center(top)[2]])
            arm=v[(s*x>.26)&(y>.69)]
            end=arm[np.argmax(s*arm[:,0]-.8*arm[:,1])]
            axis=unit(end-sh)
            d=(v-sh)@axis
            arm=[]
            for i,t in enumerate([0,.43,.773,1]):
                h=t*np.linalg.norm(end-sh)
                k=v[(s*x>.245)&(abs(d-h)<.023)]
                a=sh if i==0 else center(k) if i!=3 else end
                arm.append(a)
                if i<3:p[shoulder+i]=a
            a,b,c,e=arm
            self.arms[s]=np.array(arm)
            p[shoulder-1]=[s*.071,a[1]+.012,a[2]]
            # Finger landmarks use a projected palm frame. Keep the full 3-link
            # chains even where the source has insufficient interdigital detail.
            axis=unit(e-c)
            u=unit(np.array([0,0,1])-axis[2]*axis)
            for finger in range(5):
                for j in range(3):
                    along=([.20,.38,.55] if finger==0 else [.49,.69,.84])[j]
                    spread=[.046,.029,.009,-.012,-.031][finger]
                    p[shoulder+3+finger*3+j]=c+along*(e-c)+u*spread
        def resolve(i,parent):
            node=self.nodes[i]
            node['name']=node['name'].replace(' ','_')
            if i in p:
                node['translation']=(np.linalg.inv(parent)@np.r_[p[i],1])[:3].tolist()
            self.world[i]=parent@transform(node)
            for child in node.get('children',[]):resolve(child,self.world[i])
        resolve(0,np.eye(4))

    def weights(self,v,region='body',hoops=None):
        x,y,z=v.T
        w=np.zeros((len(v),len(self.nodes)),np.float32)
        def chain(start,value,spans,mass):
            for k,(low,high) in enumerate(spans):
                part=ramp(low,high,value)*mass
                w[:,start+k]+=mass-part
                mass=part
            w[:,start+len(spans)]+=mass
        trunk=np.ones(len(v))
        for s in (1,-1):
            shoulder=37 if s==1 else 56
            hip=74 if s==1 else 78
            sh,el,wr,tip=self.arms[s]
            line=el-sh
            axis=unit(line)
            t=(v-sh)@axis
            d=v-sh-np.outer(t,axis)
            distance=np.linalg.norm(d,axis=1)
            arm=ramp(.133,.246,x*s)*ramp(.169,.07,distance)
            arm=np.maximum(arm,ramp(.205,.275,x*s)*ramp(.66,.8,y))
            arm*=ramp(.67,.77,y)
            if region=='top':
                # A forward-swinging wrist should not drag the side of the shirt.
                # A sleeve is a separate material domain after the armhole.
                # At equal spatial positions its inside must follow the arm
                # while the panel next to it remains on the ribcage.
                arm*=ramp(1.235,1.364,y)
                if hoops:
                    hoop=hoops[0 if s==1 else 1]
                    k=hoop['start']
                    rows=np.repeat(np.arange(hoop['rows']),hoop['count'])
                    stop=k+len(rows)
                    inside=.5-.5*np.sin(-np.pi/4-np.arange(len(rows))*np.pi/20)
                    # Ease into the short sleeve more slowly on the inside.
                    span=25.1 if hoop['rows']==9 else 11.1
                    u=ramp(-.4,4.9+span*inside,rows)
                    arm[k:stop]+=u*(1-arm[k:stop])
                    arm[hoops[0]['start']:] *= (x[hoops[0]['start']:]*s>0)
            if region=='sleeve':arm=np.where(s*x>0,1.,0.)
            if region in ['pants','shoes','socks']:arm*=0
            upper=np.linalg.norm(line)
            low=(v-el)@unit(wr-el)
            fore=ramp(-.113,.107,low) if region=='top' else ramp(-.078,.079,low)
            hand=ramp(-.042,.03,(v-wr)@unit(tip-wr))
            w[:,shoulder]+=arm*(1-fore)
            w[:,shoulder+1]+=arm*fore*(1-hand)
            w[:,shoulder+2]+=arm*fore*hand
            if region=='body':
                mask=np.flatnonzero((hand>.55)&(arm>.9))
                q=v[mask]
                ids=np.arange(shoulder+3,shoulder+18)
                delta=np.linalg.norm(q[:,None]-self.world[ids,:3,3][None],axis=2)
                finger=np.exp(-.5*(delta/.011)**2)
                strength=ramp(.053,.109,(q-wr)@unit(tip-wr))
                amount=w[mask,shoulder+2]*strength
                w[mask,shoulder+2]-=amount
                w[np.ix_(mask,ids)]=amount[:,None]*finger/np.maximum(finger.sum(1,keepdims=True),1.e-35)
            clav=ramp(1.345,1.482,y)*ramp(.035,.158,s*x)*(1-arm)*ramp(1.59,1.495,y)
            w[:,shoulder-1]=clav
            leg=ramp(.991,.802,y)*ramp(-.027,.027,s*x)*(1-arm)
            if region=='pants':
                leg=ramp(.978,.637,y)*ramp(-.075,.075,s*x)
            if region=='top':leg=ramp(.981,.698,y)*ramp(-.095,.095,s*x)*(1-arm)
            if region in ['shoes','socks']:leg=(s*x>0).astype(float)
            if region=='pants':
                span=.142+.087*ramp(-.034,-.122,z)
                knee=(-.516-span,-.516+span)
            else:knee=(-.606,-.429)
            chain(hip,-y,[knee,(-.168,-.089)],leg)
            trunk-=arm+clav+leg
        chain(2,y,[(.96,1.15),(1.15,1.276),(1.276,1.414),(1.48,1.571),(1.571,1.61)],np.maximum(trunk,0))
        if region=='body':
            # The lowest beard point lies 42 mm ahead of the throat, below
            # the neck pivot. Keep the entire jaw on the head throughout turns.
            jaw=ramp(1.535,1.566,y+.047*ramp(-.12,.058,z)-.046)
            jaw=np.maximum(jaw,ramp(1.553,1.57,y)*ramp(-.023,.042,z))
            jaw=np.where(y>1.61,1,jaw)
            mask=np.flatnonzero(y>1.50)
            w[mask]*=1-jaw[mask,None]
            w[mask,7]+=jaw[mask]
            # Facial influences are narrow and deliberately independent of gait.
            mask=np.flatnonzero((y>1.585)&(z>.021))
            d=np.linalg.norm(v[mask,None]-self.world[None,8:36,:3,3],axis=2)
            w[mask,8:36]=np.exp(-.5*(d/.015)**2)*.75
        idx=np.argpartition(-w,3,axis=1)[:,:4]
        weights=np.take_along_axis(w,idx,axis=1)
        idx[weights==0]=1
        return idx,weights/weights.sum(1)[:,None]
