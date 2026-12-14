"""Ida Mercer. Y up, +Z forward, floor origin midway between the heels."""
from pathlib import Path
import sys

import numpy as np

ROOT=Path(__file__).resolve().parent
CACHE=ROOT/'.scratch'
OUT=ROOT/'study'
sys.path[:0]=[str(ROOT.parent/k) for k in ('tools','AH-R0384','AH-R0046','AH-R0101')]
from cast import (Skeleton, GLB, Export, Panel, unit, center, ramp, compact, rigid,
                  skin, rotation, normals, apply_transform)
from performance import align, xyz, SIDES, DIGITS

FPS,SECONDS=24,7
TABLE=.500
HEIGHT=.372
DEPTH=.38808
GRIP=.310
RADIUS=.0145
ORIGIN=np.array([0,TABLE+HEIGHT,.389])
SOCKET=np.array([.164,1.327,-.036])
UPPER,FORE=.260,.217


KNUCKLES=np.array([[24,39,52],[92,128,151],[96,137,161],[96,132,154],[89,116,132]])*.001
LATERAL=np.array([-48,-32,-10,13,34])*.001


def source():
    g=GLB(ROOT/'source.glb')
    v,n,uv,f=g.body()
    v[:,1]-=.024
    v*=1.66/1.8
    v[:,1]+=.026
    return g,v,n,uv,f


def band(t,a,b,c,d):
    return ramp(a,b,t)*(1-ramp(c,d,t))


def load(t):
    return band(t,1.48,2.51,4.12,5.26)


def transfer(t):
    return band(t,.08,1.19,5.51,6.94)-.78*load(t)


def pelvis(t):
    bend=transfer(t)
    settle=band(t,1.43,1.78,1.81,2.25)+band(t,4.90,5.15,5.24,5.59)
    forward=band(t,1.01,1.42,5.42,5.79)
    shift=.009*band(t,.02,.57,1.24,1.95)-.012*band(t,2.02,2.92,3.53,4.54)
    # Pivot over both feet. Shift rearward under the loaded handle, taking
    # up the deceleration twice through bent knees instead of the wrists.
    return np.array([shift,-.023*bend*bend-.007*settle-.003*forward,
                     -.011*bend-.007*forward])


def basket(t):
    lift=load(t)
    offer=band(t,2.18,3.36,3.69,4.90)
    settle=band(t,1.71,2.38,2.39,2.99)
    return ORIGIN+[.038*offer,.151*lift+.009*settle-.014*offer,-.009*lift+.033*offer]


def pitch(t):
    lift=load(t)
    offer=band(t,2.29,3.09,3.51,4.59)
    # The rolled lip comes up first on her left. Pressure eases once the
    # transfer is level again. Restore the full base before it seats.
    return lift*np.array([.025-.037*offer,.067*offer,.021-.038*offer])


def hold(t,s):
    return band(t,.87-.030*s,1.333-.029*s,5.445-.024*s,5.87-.062*s)


def squeeze(t):
    return band(t,1.073,1.226,5.725,5.86)


def pressure(t):
    return band(t,1.409,1.482,5.264,5.38)


def wrist(t,s):
    seek=band(t,.037+.046*(1-s),1.023-.036*s,5.89-.038*s,6.84+.054*s)
    up=band(t,.095,.648,.72,1.205)+band(t,5.73,6.13,6.15,6.91)
    ready=np.array([s*.279,.915,.090])
    target=basket(t)+rotation(*pitch(t))@np.array([s*(GRIP-.006),.052,-.096])
    q=ready+seek*(target-ready)
    q[1]+=.098*up
    return q


def rest_hand(t,s):
    return 1-band(t,.061+.08*(1-s),.913-.06*s,5.946,6.85+.03*s)


def elbow(s,shoulder,goal,upper,lower):
    axis=unit(goal-shoulder)
    distance=np.linalg.norm(goal-shoulder)
    if not abs(upper-lower)<distance<upper+lower:
        raise ValueError(('reach',s,distance,shoulder,goal))
    pole=np.array([s*.42,-1.,-.36])
    pole=unit(pole-axis*(axis@pole))
    along=(distance**2+upper**2-lower**2)/(2*distance)
    return shoulder+along*axis+pole*np.sqrt(upper**2-along**2)


def spine(t):
    lift=band(t,1.48,2.51,4.12,5.26)
    lean=band(t,.09,.98,5.55,6.91)-.83*lift
    offer=band(t,2.18,3.36,3.69,4.90)
    nod=band(t,.0,.7,1.34,1.98)+band(t,4.16,4.94,5.72,6.88)
    sway=np.sin(t*np.pi*4/SECONDS)
    keys={
        'Pelvis':[.10*transfer(t),0.,0.],
        'Waist':[.128*lean+.006*sway, .087*offer, -.026*offer],
        'Chest':[.113*lean, .061*offer, .017*offer],
        'Neck':[.06*nod,.097*offer,.026*lift],
        'Head':[.162*nod-.027*offer,.176*offer-.060*nod,.018*nod],
    }
    for s,label in SIDES:
        keys['Clavicle'+label]=[0,-s*.074*lean,s*.027*lift]
    return keys


class Ida(Skeleton):
    def __init__(self):
        super().__init__()
        self.bone('Root','Cast',np.zeros(3))
        self.bone('Basket','Root',ORIGIN)
        self.bone('Pelvis','Root',np.array([0,.893,-.034]))
        for name,parent,h,z in [('Waist','Pelvis',1.010,-.032),('Chest','Waist',1.163,-.032),
                                ('Neck','Chest',1.403,-.046),('Head','Neck',1.476,-.033),
                                ('Jaw','Head',1.490,.024)]:
            self.bone(name,parent,np.array([0,h,z]))
        self.arms,self.legs={},{}
        for s,label in SIDES:
            sh=SOCKET*[s,1,1]
            wr=wrist(0,s)
            el=elbow(s,sh,wr,UPPER,FORE)
            self.arms[s]=np.array([sh,el,wr,wr+[0,-.060,.15]])
            self.bone('Eye'+label,'Head',np.array([s*.032,1.556,.050]))
            self.bone('Clavicle'+label,'Chest',np.array([s*.066,1.334,-.049]))
            self.bone('Arm'+label,'Clavicle'+label,sh)
            self.bone('Elbow'+label,'Arm'+label,el)
            self.bone('Hand'+label,'Elbow'+label,wr)
            for d,name in enumerate(DIGITS):
                previous='Hand'+label
                for j,length in enumerate([.092,.132,.154],1):
                    key=name+label+str(j)
                    station=KNUCKLES[d][j-1]
                    point=[s*LATERAL[d],-.032,station+.006]
                    if d==0:point=np.array([[-.020*s,-.022,.023],[-.046*s,-.037,.039],[-.062*s,-.047,.052]])[j-1]
                    self.bone(key,previous,wr+point)
                    previous=key
            leg=np.array([[s*.098,.893,-.034],[s*.104,.521,-.036],[s*.119,.121,-.054],[s*.142,.054,.083]])
            self.legs[s]=leg
            parent='Pelvis'
            for name,p in zip(('Hip','Knee','Ankle','Toe'),leg):
                self.bone(name+label,parent,p)
                parent=name+label
        self.bind()

    def shifted(self,keys,offset):
        m=self.pose(keys)
        m[self.id['Pelvis']:, :3,3]+=offset
        return m

    def controls(self,t):
        keys=spine(t)
        keys['Basket']=pitch(t)
        m=self.shifted(keys,pelvis(t))
        for s,label in SIDES:
            # Keep both soles planted using a two-link leg. The knee flexes
            # toward +Z around the ankle while the pelvis settles rearward.
            hip,knee,ankle,_=self.legs[s]
            trunk=m[self.id['Pelvis']]
            start=apply_transform(hip,trunk)
            ray=unit(ankle-start)
            length=np.linalg.norm(ankle-start)
            a,b=np.linalg.norm(knee-hip),np.linalg.norm(ankle-knee)
            along=(length**2+a*a-b*b)/(2*length)
            if along>a+1.e-6:raise ValueError(('leg over-extension',t,s,along-a))
            side=knee-hip-unit(ankle-hip)*np.dot(knee-hip,unit(ankle-hip))
            side=unit(side)
            rise=np.sqrt(max(0,a*a-along*along))
            side+=ramp(.010,.045,rise)*(np.array([s*.093,0,1])-side)
            bend=start+ray*along+unit(side-ray*np.dot(side,ray))*rise
            thigh=align(knee-hip,bend-start)
            calf=align(ankle-knee,ankle-bend)
            keys['Hip'+label]=xyz(trunk[:3,:3].T@thigh)
            keys['Knee'+label]=xyz(thigh.T@calf)
            keys['Ankle'+label]=xyz(calf.T)
            sh,el,wr,_=self.arms[s]
            target=wrist(t,s)
            base=m[self.id['Clavicle'+label]]
            origin=apply_transform(sh,base)
            joint=elbow(s,origin,target,np.linalg.norm(el-sh),np.linalg.norm(wr-el))
            upper=align(el-sh,joint-origin)
            fore=align(wr-el,target-joint)
            keys['Arm'+label]=xyz(base[:3,:3].T@upper)
            keys['Elbow'+label]=xyz(upper.T@fore)
            relax=rest_hand(t,s)
            keys['Hand'+label]=xyz(fore.T@rotation(*pitch(t))@rotation(.215*relax,.14*s*relax,-s*.56*relax))
            for d,name in enumerate(DIGITS):
                pressure=hold(t-.016*d,s)
                for j,amount in enumerate([.915,1.18,.878]):
                    if d==0:
                        oppose=.038*pressure if j==0 else 0.
                        angles=[.153-.10*pressure,-s*(.207-.104*pressure-oppose),s*.148*pressure]
                    else:
                        # A longer middle finger has to travel farther around
                        # the same handle to bring its distal pad under load.
                        amount=[(1.195,1.078,.771),(1.30,1.198,.546),
                                (1.30,1.029,.467),(1.23,.989,.527)][d-1][j]
                        rest=(.145+.023*d+relax*(.119+.030*d+.022*s))*[1,1.3,.6][j]
                        angles=[rest+pressure*(amount-rest),0,0]
                    keys[name+label+str(j+1)]=angles
        return keys

    def sample(self,t):
        m=self.shifted(self.controls(t),pelvis(t))
        m[self.id['Basket'],:3,3]+=basket(t)-ORIGIN
        for s,label in SIDES:
            q=apply_transform(self.arms[s][2],m[self.id['Hand'+label]])
            assert np.allclose(q,wrist(t,s),atol=1.e-8)
        return m


if __name__=='__main__':
    rig=Ida()
    for j in range(FPS*SECONDS):
        t=j/FPS
        m=rig.sample(t)
        if j%12==0:
            print(t,np.round([apply_transform(k,m[rig.id[b+'L']]) for k,b in zip(rig.arms[1],['Arm','Elbow','Hand'])],3).ravel())
