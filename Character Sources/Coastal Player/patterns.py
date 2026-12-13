"""Sewn, parameterized cuts in metres. The torso and sleeves share armhole vertices."""
import numpy as np
from rig import unit,center,ramp
from package import normals
from math import pi

class Panel:
    def __init__(self):
        self.v=[]; self.f=[]; self.uv=[]; self.c=[]; self.hoops=[]
    def row(self,v,h,shade=1,scale=1):
        a=len(self.v)
        self.v.extend(v)
        self.uv.extend([[i/len(v)*scale,h] for i in range(len(v))])
        self.c.extend(np.broadcast_to(shade,(len(v),)))
        return list(range(a,len(self.v)))
    def join(self,lo,hi,closed=True,reverse=False,omit=()):
        assert len(lo)==len(hi)
        for i in range(len(lo)-int(not closed)):
            if i in omit:continue
            j=(i+1)%len(lo)
            a,b,c,d=lo[i],lo[j],hi[j],hi[i]
            self.f.extend([[a,c,b],[a,d,c]] if reverse else [[a,b,c],[a,c,d]])
    def finish(self):
        # Compact the unused rectangle interiors before exporting.
        f=np.array(self.f,'i')
        ids,inv=np.unique(f,return_inverse=True)
        for hoop in self.hoops:
            hoop['start']=int(np.searchsorted(ids,hoop['start']))
        self.v=np.array(self.v)[ids]
        self.f=inv.reshape(-1,3).astype('i')
        self.uv=np.array(self.uv)[ids]
        self.c=np.repeat(np.array(self.c)[ids,None],3,axis=1)
        return self

def wave(a,b,c):
    return .0021*np.sin(9*a+3*b+c)+.0016*np.cos(14*a-2*b)+.001*np.cos(22*a+2*b)

def section(points,y,halfwidth=.019):
    return points[np.abs(points[:,1]-y)<halfwidth]

def top(v,rig,jacket):
    out=Panel()
    n=48
    # Rows 14 through 24 form two ten-by-ten armholes.
    rows=np.r_[np.linspace(.895 if jacket else .913,1.257,15),np.linspace(1.282,1.507,10),1.520,1.532,1.545,1.551,1.557,1.569]
    x,y,z=v.T
    torso=v[abs(x)<.209]
    records=[]
    grid=[]
    for j,h in enumerate(rows):
        # The front edges of the field coat remain open.
        end=(.129+.086*ramp(1.35,1.552,h)+.025*ramp(1.1,.91,h)) if jacket else 0
        a=np.linspace(end,2*pi-end,n+int(jacket),endpoint=jacket)
        s,c=np.sin(a),np.cos(a)
        core=section(torso,min(h,1.497))
        lo,hi=core[:,2].min(),core[:,2].max()
        ry=(hi-lo)/2
        cz=(hi+lo)/2
        rx=min(.184,max(.157,abs(core[:,0]).max())) if h<1.25 else .189
        if h>=1.245:
            rx=np.interp(h,[1.245,1.36,1.452,1.507,1.52,1.532,1.545,1.551,1.557,1.569],[.171,.19,.193,.173,.153,.129,.104,.095,.089,.088])
        ry=np.interp(h,[1.447,1.507,1.545,1.56],[ry,.104,.08,.071])
        ease=(.022 if jacket else .009)*np.interp(h,[.9,1.18,1.36,1.5,1.56],[1.36,1,1,.64,.31])
        alpha=.83 if h<1.5 else 1
        dr=wave(a,j*.25,.5)*(1 if jacket else .55)
        dr+=.0026*np.sin(2.1*j+4*s)*ramp(1.26,.96,h)
        if j in [0,1,29]:dr+=.0025
        dr+=ramp(1.115,.955,h)*(.009 if jacket else .012)
        xx=(rx+ease+dr)*np.sign(s)*abs(s)**alpha
        xx*=1-(.11 if jacket else .075)*ramp(1.12,1.23,h)*ramp(1.36,1.26,h)*abs(s)**3
        zz=cz+(ry+ease+dr)*np.sign(c)*abs(c)**alpha
        yy=np.full_like(xx,h)-.042*np.maximum(0,c)**2*ramp(1.487,1.568,h)
        yy+=.002*np.sin(4*a+1.4)*ramp(1.12,.91,h)
        shade=np.ones_like(a)
        if jacket and j in [0,2,23,28,30]:shade*=.74
        if not jacket and j in [0,30]:shade*=.91
        if jacket:
            shade[[0,1,-2,-1]]*=.68
            zz[[0,-1]]+=.006
            if j>=27:
                yy+=.002*ramp(27,30,j)
                xx*=1-.13*ramp(27,30,j)
        else:
            yy-=(.027-.011*np.maximum(0,c))*ramp(1.423,1.568,h)
            xx*=1-.16*ramp(1.482,1.568,h)
        if not jacket:
            zz-=.008*ramp(1.100,.945,h)*np.maximum(0,c)
            zz+=.0023*np.maximum(0,c)*np.cos(s*13+2.8*h+np.sin(15*h))*ramp(1.4,1.2,h)
            if j>=28:
                shade*=.91
                zz+=.002*np.maximum(0,c)
        grid.append(out.row(np.stack([xx,yy,zz],1),h*3,shade,4))
        if j:
            omit=[*range(7,17),*range(31,41)] if 14<j<=24 else []
            out.join(grid[-2],grid[-1],not jacket,omit=omit)
    for side in (1,-1):
        loc=12 if side==1 else 36
        # Traverse the armhole in matching material order for the sleeve.
        rim=([grid[14][loc+side*k] for k in range(-5,5)]+
             [grid[j][loc+side*5] for j in range(14,24)]+
             [grid[24][loc+side*k] for k in range(5,-5,-1)]+
             [grid[j][loc-side*5] for j in range(24,14,-1)])
        origin=np.array(out.v)[rim]
        sh,el,wr,tip=rig.arms[side]
        a=-pi/4-np.arange(40)*pi/20
        upper=unit(el-sh)
        fore=unit(wr-el)
        length=np.linalg.norm(el-sh)
        total=length+np.linalg.norm(wr-el)
        last=rim
        num=24 if jacket else 9
        out.hoops.append(dict(start=len(out.v),count=40,rows=num))
        for j,d in enumerate(np.linspace(.038,total-.017 if jacket else length*.725,num)):
            axis=unit(upper+(fore-upper)*ramp(length-.085,length+.085,d))
            pt=sh+upper*min(d,length)+fore*max(0,d-length)
            high=unit(np.array([-axis[1]*side,axis[0]*side,0]))
            front=unit(np.cross(axis,high))*side
            # Separate radii and an offset center follow the actual arm, which
            # is elliptical and leans slightly behind the elbow-to-wrist ray.
            q=v[(v[:,0]*side>.16)&(abs((v-pt)@axis)<.014)]-pt
            q=q[np.linalg.norm(q,axis=1)<.098]
            ra,rb=np.percentile(np.stack([q@high,q@front],1),[.5,99.5],axis=0)
            radius=(rb-ra)*.5
            shift=(rb+ra)*.5
            pt=pt+shift[0]*high+shift[1]*front
            if jacket:
                radius+=np.interp(d,[.05,.15,.245,.315,.383,.448,.514,total],[.016,.012,.013,.014,.012,.012,.010,.008])
                radius=np.maximum(radius,[.043,.048])
            else:
                radius+=.004
            folds=wave(a,j*.41,side)*.68+.0022*np.sin(2.17*j+3*np.cos(a))*ramp(.122,.26,d)
            if jacket and j>=num-3:
                radius=np.array([.047,.054])
                folds*=.25
            ring=pt+np.outer((radius[0]+folds)*np.sin(a),high)+np.outer((radius[1]+folds)*np.cos(a),front)
            blend=min(1.,d/.159)
            # Roll over the shoulder before narrowing into the elbow.
            ring=origin*(1-blend)+ring*blend
            ring[:,1]+=(.049 if jacket else .039)*np.sin(pi*blend)*np.clip(np.sin(a),0,1)
            if jacket:
                ring[:,2]+=.012*np.cos(a)*(1-blend)
                ring[:,0]+=side*.012*(1-blend)
            else:
                ring[:,0]-=side*.006*(1-blend)
            # The inside armhole is a turning gusset. The first direction
            # rolls up and out from the side seam. The second leaves the fold
            # along the biceps, with the local section aligned to the actual
            # elbow. No straight diagonal bridges chest and cuff.
            ease=ramp(.22,-.87,np.sin(a))[:,None]
            turn=min(1.,(j+1)/8)
            contact=sh+.205*upper
            armring=contact+np.outer(.066*np.sin(a),high)+np.outer(.067*np.cos(a),front)
            startTangent=origin+np.array([side*.037,.028,-.013])
            endTangent=armring-.058*upper
            q=turn
            patch=(1-q)**3*origin+3*(1-q)**2*q*startTangent+3*(1-q)*q*q*endTangent+q**3*armring
            effect=ease*ramp(10,6,j)
            ring+=effect*(patch-ring)
            shade=np.ones(len(a))
            shade[5]=.68
            if j in [0,num-1,num-3]:shade*=.71
            row=out.row(ring,d*3,shade,2)
            out.join(last,row,reverse=side<0)
            last=row
    out.finish()
    # Smooth the sewn cap on the welded vertices, stopping before the cuffs.
    edges=np.vstack([out.f[:,[0,1]],out.f[:,[1,2]],out.f[:,[2,0]]])
    mask=(abs(out.v[:,0])>.101)&(out.v[:,1]>1.174)
    count=np.bincount(edges[:,0],minlength=len(out.v))
    for _ in range(8):
        around=np.zeros_like(out.v)
        np.add.at(around,edges[:,0],out.v[edges[:,1]])
        out.v[mask]=.52*out.v[mask]+.48*around[mask]/count[mask,None]
    if not jacket:
        # Raise the back rib of the crew neckline and round each short sleeve
        # independently. Keep the front fall of the jersey unchanged.
        x,y,z=out.v.T
        back=ramp(1.43,1.535,y)*ramp(.012,-.035,z)
        out.v[:,1]+=.025*back
        out.v[:,2]-=.012*back*ramp(.01,-.085,z)
        out.v[:,0]+=.006*back*np.sign(x)*ramp(.0,.053,abs(x))
        for tube in out.hoops:
            ids=tube['start']+np.arange(360)
            rings=out.v[ids].reshape(9,40,3)
            mid=rings.mean(1,keepdims=True)
            axis=unit(mid[8,0]-mid[5,0])
            out.v[ids]+=((rings-mid)*ramp(2,7,np.arange(9))[:,None,None]*.155).reshape(-1,3)
            # A whole circular rim terminates in a plane perpendicular
            # to the humerus. This is a real opening, not a scalp mask.
            side=1 if mid[8,0,0]>0 else -1
            sh,el,wr,_=rig.arms[side]
            normal=unit(el-sh)
            u=unit(np.array([-normal[1]*side,normal[0]*side,0]))
            w=unit(np.cross(normal,u))*side
            t=-np.pi/4-np.arange(40)*np.pi/20
            close=sh+.225*normal-.007*u-.011*w
            cuff=close+np.outer(.060*np.sin(t),u)+np.outer(.069*np.cos(t),w)
            for row in range(5,9):
                ids0=ids[row*40:(row+1)*40]
                final=cuff-(8-row)*.016*normal
                factor=ramp(4,8,row)
                out.v[ids0]+=factor*(final-out.v[ids0])
    return out

def trousers(v,rig):
    out=Panel()
    # Both leg panels share the centre inseam. The two outer arcs continue
    # into one waistband ring.
    bottom={}
    bridge=[]
    for side in [1,-1]:
        leg=v[(v[:,0]*side>.001)&(v[:,1]<1.12)&(v[:,0]*side<.305)]
        last=None
        for j,h in enumerate(np.r_[.121,.128,.143,np.linspace(.171,.796,30),.815]):
            points=section(leg,h)
            lo,hi=points.min(0),points.max(0)
            cx,_,cz=(hi+lo)*.5
            rx,_,rz=(hi-lo)*.5
            a=np.linspace(-.56,2*pi-.56,32,endpoint=False)
            r=.014+.011*ramp(.298,.165,h)+wave(a,h*15,side)
            r+=.004*np.sin(1.69*j+3*np.cos(a))*max(ramp(.32,.2,h),np.exp(-((h-.514)/.078)**2))
            if j<2:r+=.003
            # Hem clears the shoe upper and rolls down slightly at the heel.
            if j<4:
                anchor=rig.legs[side][2]
                cx=anchor[0]
                cz=anchor[2]-.001
                rx=.047;rz=.056
                r=.012+.002*np.sin(4*a+j)-.002*(j==1)
            xx=cx+side*(rx+r)*np.sin(a)
            # The upper outside seam follows the thigh before the pocket.
            # Preserve the inner crotch seam and leave room for swinging thumbs.
            xx-=side*.011*ramp(.153,.202,side*xx)*ramp(.6,.716,h)*ramp(.856,.783,h)
            zz=cz+(rz+r)*np.cos(a)
            zz+=.011*ramp(-.036,-.121,zz)*np.exp(-((h-.509)/.1)**2)
            # Make the top rim meet at the crotch without overlap.
            ratio=ramp(.672,.815,h)
            target=np.r_[.208*np.sin(np.linspace(0,pi,23)),np.zeros(9)]
            front=.106;back=-.145
            targetZ=np.r_[(front+back)/2+(front-back)*.5*np.cos(np.linspace(0,pi,23)),np.linspace(back,front,11)[1:-1]]
            xx=side*((1-ratio)*np.maximum(side*xx,.011)+ratio*target)
            zz=zz*(1-ratio)+ratio*targetZ
            yy=h+ratio*np.r_[.044*(1-np.sin(np.linspace(0,pi,23))),.044-.063*np.sin(np.linspace(0,pi,11)[1:-1])]
            yy+=(.006+.003*np.cos(a))*ramp(.234,.132,h)
            shade=np.ones(len(a))
            shade[[11,27]]=.62
            if j==1:shade*=.7
            row=out.row(np.stack([xx,yy,zz],1),h*3,shade,2)
            if j==33:
                if side==1:bridge=row[22:]+[row[0]]
                else:row[22:]=bridge[:-1];row[0]=bridge[-1]
                bottom[side]=row[:23]
            if last:out.join(last,row,reverse=side==-1)
            last=row
    last=bottom[1]+bottom[-1][-2:0:-1]
    foot=np.array(out.v)[last]
    a=np.arange(44)*(2*pi/44)
    for j,h in enumerate(np.linspace(.88,1.022,12)):
        x=np.interp(h,[.88,.943,1.045],[.206,.202,.183])
        z=np.interp(h,[.88,.943,1.045],[.136,.139,.132])
        ring=np.stack([(x+.002*np.cos(a*14))*np.sin(a),np.full_like(a,h),-.016+z*np.cos(a)],1)
        ring=foot+(ring-foot)*min(1,(h-.835)/.105)
        row=out.row(ring,h*3,.68 if j in [9,11] else 1,4)
        out.join(last,row)
        last=row
    return out.finish()

def shoes(v,rig):
    upper,sole,sock,lace,eye=Panel(),Panel(),Panel(),Panel(),Panel()
    for side in (1,-1):
        foot=v[(v[:,0]*side>0)&(v[:,1]<.118)]
        ankle=rig.legs[side][2]
        angle=np.arctan2((rig.legs[side][3]-ankle)[0],.17)
        # Build a last in each foot's own coordinate frame.
        f=np.array([np.sin(angle),0,np.cos(angle)])
        lateral=np.array([np.cos(angle),0,-np.sin(angle)])
        length=(foot-ankle)@f
        lo,hi=length.min()-.014,length.max()+.021
        def ellipse(h,w,back,front,alpha=.77):
            a=np.arange(36)*pi/18
            x=np.sin(a);z=np.cos(a)
            mid=(back+front)*.5
            sx=np.sign(x)*abs(x)**alpha*w*(1+.12*z)
            sz=mid+(front-back)*.5*np.sign(z)*abs(z)**alpha
            return np.array([ankle[0],h,ankle[2]])+np.outer(sx,lateral)+np.outer(sz,f)
        # The sole has a rolled edge, dark tread, sidewall stitch and an inset top.
        lower=[(0,.055,lo+.004,hi-.004,.32),(.004,.059,lo,hi,.3),(.007,.061,lo,hi,.79),
            (.021,.061,lo,hi,.98),(.023,.062,lo,hi,.5),(.025,.062,lo,hi,.95),(.029,.061,lo,hi,1)]
        vamp=[(.026,.06,lo,hi,.68),(.035,.059,lo,hi,.84),(.052,.058,lo,hi-.004,.96),
              (.064,.054,lo,hi-.016,1.11),(.074,.054,lo,hi-.047,1.03),(.085,.054,lo,.126,1),
              (.098,.053,lo,.095,.93),(.11,.052,lo+.003,.08,.94),(.115,.051,lo+.005,.073,.61),
              (.119,.05,lo+.008,.067,.81),(.118,.043,lo+.014,.058,.33)]
        stocking=[(.031,.055,lo+.007,hi-.021,1),(.058,.052,lo+.01,hi-.037,1),(.082,.049,lo+.013,.096,1),
              (.105,.042,-.057,.062,.89),(.135,.04,-.044,.042,1),(.19,.04,-.046,.037,1),
              (.234,.041,-.048,.037,.89),(.245,.042,-.046,.037,.6)]
        for panel,spec in [(sole,lower),(upper,vamp),(sock,stocking)]:
            last=None
            for j,(h,w,back,front,shade) in enumerate(spec):
                a=np.arange(36)*np.pi/18
                ring=ellipse(h,w,back,front)
                # Low, curved quarters leave the ribbed sock visible under the cuff.
                if panel is upper:
                    ring[:,1]-=.021*(np.sin(a)**2)*ramp(.055,.112,h)
                    shade=shade*(.9+.11*np.cos(a*4)+.055*np.cos(a*3))
                if panel is sock:
                    ring[:,1]-=.018*(np.sin(a)**2)*ramp(.065,.121,h)*ramp(.19,.13,h)
                row=panel.row(ring,h*4,shade)
                if last:panel.join(last,row)
                elif panel in (sole,sock):panel.f.extend([[row[0],row[i+1],row[i]] for i in range(1,35)])
                last=row
        # Distinct toe overlays and side panels share the leather material.
        base=len(upper.v)-len(vamp)*36
        for indices,heights,tone in [(range(-6,7),range(1,5),1.19),(range(12,25),range(1,9),.64),
                                     (range(6,13),range(2,7),.77),(range(24,31),range(2,7),.77)]:
            last=None
            for j in heights:
                ids=[base+j*36+i%36 for i in indices]
                row=np.array(upper.v)[ids]
                direction=row-ankle-f*.064
                direction[:,1]=0
                row+=.0013*direction/np.linalg.norm(direction,axis=1,keepdims=True)
                shading=tone*np.ones(len(row))
                if j in [heights.start,heights.stop-1]:shading*=.49
                shading[[0,-1]]*=.51
                row=upper.row(row,j*.2,shading)
                if last:upper.join(last,row,False)
                last=row
        # Tongue, eye stays and metal eyelets. Each crossing runs between two rings.
        up=np.array([0,1.,0])
        tongue=[]
        for j in range(8):
            z=.157-.013*j
            h=.081+.0049*j+.0015*max(0,j-3)
            pt=ankle+f*z+up*(h-ankle[1])
            tongue.append(pt)
            row=upper.row(np.stack([pt+lateral*x-up*(x/.04)**2*.009 for x in [-.041,-.034,-.027,0,.027,.034,.041]]),
                          j*.12,np.array([.72,1.17,.61,.82,.61,1.17,.72]))
            if j:upper.join(last,row,False)
            last=row
        axis=unit(up+f*.57)
        holes={}
        for j in range(6):
            for sign in (-1,1):
                p=tongue[j+1]+sign*.029*lateral-.002*up+.001*f
                holes[j,sign]=p
                a=np.arange(12)*np.pi/6
                circle=np.outer(np.cos(a),lateral)+np.outer(np.sin(a),unit(f-.57*up))
                for idx,(r,b) in enumerate([(.0047,.64),(.0041,1.38),(.0028,.83),(.002,.16)]):
                    row=eye.row(p+circle*r+(idx==1)*axis*.00065,idx*.2,b)
                    if idx:eye.join(last,row)
                    last=row
        for j in range(5):
            for sign in (-1,1):
                start=holes[j,sign]
                end=holes[j+1,-sign]
                tangent=unit(end-start)
                cross=unit(np.cross(axis,tangent))
                for i,t in enumerate(np.linspace(0,1,9)):
                    p=start+(end-start)*t+axis*(.001+(.004+.0015*sign)*np.sin(np.pi*t))
                    a=np.arange(5)*np.pi*.4
                    ring=p+np.outer(.0023*np.cos(a),cross)+np.outer(.0015*np.sin(a),axis)
                    row=lace.row(ring,t,1+.08*np.sin(i*2.3))
                    if i:lace.join(last,row)
                    last=row
    return [p.finish() for p in (upper,sole,sock,lace,eye)]
