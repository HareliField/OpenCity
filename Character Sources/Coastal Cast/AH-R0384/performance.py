"""Ivy Knight's counter take. +Y is up and the customer stands toward +Z."""
from pathlib import Path
import sys

import numpy as np

ROOT = Path(__file__).resolve().parent
CACHE = ROOT/'.scratch'
sys.path[:0] = [str(ROOT.parent/'tools'),str(ROOT.parent/'AH-R0046')]
from cast import GAME, Skeleton, unit, ramp, rotation, apply_transform, GLB

OUT = GAME/'assets/residents/coastal-cast'/ROOT.name
FPS, SECONDS = 24, 6
SIDES = ((1,'L'),(-1,'R'))
DIGITS = ('Thumb','Index','Middle','Ring','Little')
WIDTH, THICKNESS, TABLE = .315, .005, .950
OFFER = np.array([0,TABLE+WIDTH/2,.408])
SHOULDER = np.array([.176,1.317,-.039])


def wrist(s):
    # Support the lower left and the middle right, with the thumbs behind.
    return np.array([s*.194, .001 if s>0 else -.054, -.103])


def inspect(t):
    def pulse(a,b,c,d):
        return ramp(a,b,t)*ramp(d,c,t)
    lift = pulse(.54,1.88,3.68,5.06)
    study = pulse(.91,1.84,2.28,3.32)
    second = pulse(2.47,3.32,3.57,4.60)
    # The LP is clear of the wooden top before the first glint. It returns
    # to vertical before landing on the lower spine, out of the till's way.
    offset = np.array([.021*study-.013*second, .104*lift+.013*study, -.068*lift])
    angle = np.array([.31*study+.244*second+.057*lift, -.124*study+.092*second,
                      .041*study-.061*second])
    # A brief shift to catch the light on side two, then the wrists ease back.
    tip = pulse(2.25,2.70,2.90,3.61)
    offset += [-.008*tip,.009*tip,.008*tip]
    angle += [.037*tip,-.031*tip,-.032*tip]
    return offset,angle


def align(a,b):
    """Shortest rotation from one anatomical ray to another."""
    u,v = unit(a),unit(b)
    x,y,z = np.cross(u,v)
    k = np.array([[0,-z,y],[z,0,-x],[-y,x,0]])
    return np.eye(3)+k+k@k/(1+u@v)


def xyz(m):
    return [np.arctan2(-m[1,2],m[2,2]),np.arcsin(np.clip(m[0,2],-1,1)),
            np.arctan2(-m[0,1],m[0,0])]


def hinge(s, shoulder, hand, upper, lower):
    # Intersect the upper and lower arm spheres in the plane selected by
    # the outward elbow. The pole favors the hanging elbow, away from ribs.
    line = hand-shoulder
    length = np.linalg.norm(line)
    assert abs(upper-lower)<length<upper+lower
    axis = line/length
    pole = np.array([s*.66,-1.,-.36])
    pole = unit(pole-axis*(axis@pole))
    along = (length**2+upper**2-lower**2)/(2*length)
    return shoulder+along*axis+pole*np.sqrt(upper**2-along**2)


def source():
    g = GLB(ROOT/'source.glb')
    v,n,uv,f = g.body()
    if np.median(v[v[:,1]<.064,2]) < -.02 and v[v[:,1]<.063,2].max() < .116:
        v[:,[0,2]] *= -1
        n[:,[0,2]] *= -1
    v[:,1] -= .024
    v *= 1.655/1.8
    v[:,1] += .027
    return g,v,n,uv,f


class Ivy(Skeleton):
    """Joint centres in the offered pose. Fingers keep a closed grip on one LP."""
    def __init__(self):
        super().__init__()
        self.bone('Root','Cast',np.zeros(3))
        self.bone('Record','Root',OFFER)
        self.bone('Pelvis','Root',np.array([0,.884,-.04]))
        self.bone('Waist','Pelvis',np.array([0,1.025,-.025]))
        self.bone('Chest','Waist',np.array([0,1.187,-.034]))
        self.bone('Neck','Chest',np.array([0,1.411,-.048]))
        self.bone('Head','Neck',np.array([0,1.489,-.028]))
        self.bone('Jaw','Head',np.array([0,1.51,.018]))
        self.bone('Waves','Head',np.array([0,1.596,-.025]))
        self.arms,self.legs = {},{}
        for s,label in SIDES:
            self.bone('Eye'+label,'Head',np.array([s*.033,1.556,.058]))
            sh = SHOULDER*[s,1,1]
            wr = OFFER+wrist(s)
            el = hinge(s,sh,wr,.257,.229)
            self.arms[s] = np.array([sh,el,wr,OFFER+[s*.128,-.043,.01]])
            self.bone('Clavicle'+label,'Chest',np.array([s*.061,1.335,-.043]))
            self.bone('Arm'+label,'Clavicle'+label,sh)
            self.bone('Elbow'+label,'Arm'+label,el)
            self.bone('Hand'+label,'Elbow'+label,wr)
            for d,digit in enumerate(DIGITS):
                previous = 'Hand'+label
                for k in range(3):
                    name = digit+label+str(k+1)
                    x = [.187,.164,.141][k] if d==0 else [.185,.171,.144][k]
                    y = wr[1]+.012+[.054,.032,.011,-.008,-.028][d]
                    z = [-.062,-.029,-.015][k] if d==0 else [-.02,.012,.014][k]
                    self.bone(name,previous,np.array([s*x,y,OFFER[2]+z]))
                    previous=name
        self.bind()

    def controls(self,t):
        offset, angles = inspect(t)
        turn = rotation(*angles)
        lift = offset[1]/.117
        read = ramp(0,.07,offset[1])
        transfer = ramp(.96,2.03,t)*(1-ramp(3.02,4.42,t))
        release = ramp(3.55,4.57,t)*(1-ramp(4.85,5.68,t))
        breath = np.sin(t*np.pi/3)**2
        pose = {
            'Record':angles,
            'Waist':[.012*lift-.007*breath,.022*lift,-.025*transfer+.022*release],
            'Chest':[.021*read+.012*transfer,angles[1]*.24,-.035*transfer+.019*release],
            'ClavicleR':[-.013*breath,.037*transfer,-.037*transfer+.019*release],
            'ClavicleL':[.021*breath,-.029*lift,.036*release-.018*transfer],
            'Neck':[.054+.14*read,angles[1]*.31,-.018*lift],
            'Head':[.025+.348*read+.021*release,-.026+angles[1]*.93,.012-.051*read+.024*transfer],
            'Waves':[-.026*np.sin(np.pi*t)*read,.025*angles[1],-.035*angles[2]]
        }
        m = self.pose(pose)
        for s,label in SIDES:
            sh,el,wr,_ = self.arms[s]
            shoulder = apply_transform(sh,m[self.id['Clavicle'+label]])
            target = OFFER+offset+turn@wrist(s)
            elbow = hinge(s,shoulder,target,np.linalg.norm(el-sh),np.linalg.norm(wr-el))
            upper = align(el-sh,elbow-shoulder)
            fore = align(wr-el,target-elbow)
            pose['Arm'+label] = xyz(m[self.id['Clavicle'+label],:3,:3].T@upper)
            pose['Elbow'+label] = xyz(upper.T@fore)
            pose['Hand'+label] = xyz(fore.T@turn)
        return pose,offset

    def sample(self,t):
        pose,offset = self.controls(t)
        m = self.pose(pose)
        m[self.id['Record'],:3,3] += offset
        for s,label in SIDES:
            # Both wrists must land in the same rigid frame as the sleeve.
            assert np.allclose(m[self.id['Hand'+label]], m[self.id['Record']],atol=1.e-8)
        return m


if __name__=='__main__':
    rig = Ivy()
    print(rig.arms)
    for i in range(FPS*SECONDS): rig.sample(i/FPS)
