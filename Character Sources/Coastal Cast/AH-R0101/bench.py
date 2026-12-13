"""Shared coastal character tools and Suki's scale. +Y up, +Z facing the wall."""
from pathlib import Path
import sys

import numpy as np

ROOT = Path(__file__).resolve().parent
CACHE = ROOT/'.scratch'
sys.path[:0] = [str(ROOT.parent/'tools'),str(ROOT.parent/'AH-R0384'),str(ROOT.parent/'AH-R0046')]
from cast import GLB, GAME, Skeleton, rotation, unit, center, apply_transform, skin, compact, normals, rigid, Panel, ramp
from performance import align, xyz, SIDES, DIGITS, hinge as basic_hinge

OUT = GAME/'assets/residents/coastal-cast'/ROOT.name
FPS,SECONDS = 24,6
AISLE_YAW = -.729


def source():
    scan = GLB(ROOT/'source.glb')
    v,n,uv,f = scan.body()
    v[:,1] -= .024
    v *= 1.63/1.80
    v[:,1] += .026
    return scan,v,n,uv,f

PIVOT = np.array([.011,1.104,.365])
AXES = np.array([1.05,.969,1.07])
RADIUS = .126
# Positions relative to a brass eyelet. The fingers pinch the wrapped tail.
LEFT = np.array([.108,-.043,-.101])
# The raised index points to the outside rim of the edge shade.
RIGHT = np.array([-.126,-.036,-.075])
SHADES = [
    ('Accidental turquoise', '#0aa5ad'),('Sea glass','#9da589'),
    ('Lilac mist','#c6a6cf'),('Damson','#6d365a'),('Cassis','#8e4a62'),
    ('Rosewood','#ac6f71'),('Macaron','#ecc8af'),('Apricot','#d99376'),
    ('Persimmon','#c75c43'),('Dusty rose','#b66070')]


def hinge(s,shoulder,hand,upper,lower):
    answer = basic_hinge(s,shoulder,hand,upper,lower)
    if s < 0: return answer
    # Carry the working elbow clear of the soft front of the cardigan.
    axis=unit(hand-shoulder)
    centre=shoulder+axis*((answer-shoulder)@axis)
    pole=answer-centre
    return centre+np.cos(.394)*pole+np.sin(.394)*np.cross(axis,pole)


def pose(t):
    def band(on,up,down,off):
        return ramp(on,up,t)*ramp(off,down,t)
    show = band(.13,1.78,4.06,5.69)
    select = band(.78,2.04,2.51,3.15)
    tilt = band(1.16,1.94,2.39,3.08)
    turn = band(2.92,3.88,4.31,5.55)
    sweep = band(.61,1.72,2.38,3.32)
    lower = band(3.08,3.82,4.52,5.38)
    rock = band(1.95,2.23,2.47,2.76)
    shoulder=band(1.25,2.37,2.68,3.42)
    accept=band(3.58,4.18,4.74,5.87)
    settle=band(4.31,4.89,5.15,5.95)
    # Catch the daylight first. Leave a pause before presenting the choice.
    origin = PIVOT+[-.008*show-.049*turn,.046*show+.013*tilt-.026*turn,
                    -.041*show+.017*turn+.009*tilt]
    origin+=np.array([-.010*accept,-.024*settle+.009*rock,-.036*accept+.014*settle])
    breathe=band(3.23,3.85,4.05,4.80)
    origin+=[-.005*breathe,.018*breathe,-.005*breathe]
    angles = [-.19-.26*tilt-.062*show+.04*accept, -.111-.062*tilt-.646*turn-.104*accept,
              -.078+.162*sweep-.062*turn]
    fan = rotation(*angles)
    half = .556+.382*show
    spoke = half+.115*select
    tip = origin + fan@np.array([-RADIUS*np.sin(spoke),RADIUS*np.cos(spoke),.00945])
    left = origin+fan@LEFT
    # Balance on the edge of the outer sample. The index is free of the tips
    # while offering and returns with the other hand when the fan closes.
    rightAngles = [.098*(1-select)+.045*settle,-.017*select-.259*lower,.056*(1-select)-.233*lower-.11*settle]
    pointer = rotation(*rightAngles)
    loose = np.array([-.101-.080*lower,1.105-.151*lower-.048*settle,.327-.062*lower+.016*settle])
    atRim = tip+fan@rotation(z=spoke)@[-.0069,.000,.0025]
    target = (1-select)*loose+select*atRim
    right = target+pointer@RIGHT
    # Ease the back of the free hand into line with the lower arm. The
    # pointing position retains the measured contact with turquoise.
    fore=unit(right-basic_hinge(-1,np.array([-.179,1.297,-.047]),right,.254,.229))
    ray=unit(pointer@(-RIGHT))
    release=(.45+.32*lower)*(1-select)
    pointer=align(ray,ray+release*(fore-ray))@pointer
    lean = np.sin(t*np.pi/3)**2
    keys = {
        'Fan':angles,
        'Waist':[.024*lean,-.119*turn-.056*accept,.021*show-.047*turn+.045*settle],
        'Chest':[.022*sweep,-.105*turn-.024*select+.059*settle,-.039*select-.04*turn+.024*settle],
        'ClavicleL':[-.043*show+.051*accept,-.025*show+.055*accept,.042*sweep-.035*settle],
        'ClavicleR':[-.036*select+.073*settle,.054*select+.092*accept,.080*lower-.063*settle],
        'Neck':[.061+.124*sweep,-.127*turn,.014*select],
        'Head':[.085+.29*sweep+.052*rock,-.045-.052*sweep-.36*turn,-.043*sweep+.061*turn],
        'Knot':[.014*np.sin(2*t)*show,.038*turn,0]
    }
    # At the presentation let the free fingers fall in order. Keep the
    # selecting index extended until the turquoise sample clears it.
    for j,name in enumerate(DIGITS[1:]):
        curl=band(2.57+.10*j,3.49+.09*j,4.16+.13*j,5.78+.045*j)
        flex=(.20 if j==0 else .29-.024*j)*curl
        if j>0:
            flex+=(.097+.032*j)*band(.63+.12*j,1.60+.07*j,2.32+.067*j,3.21+.083*j)
        for link,amount in enumerate([.72,.56,.28],1):
            keys[name+'R'+str(link)]=[.028*flex,amount*flex,-.14*flex]
    for j in range(10):
        keys['Swatch%02d'%(j+1)] = [0,0,spoke if j==0 else half*(1-2*j/9)]
    return origin, keys, [(left,fan),(right,pointer)]


class Suki(Skeleton):
    def __init__(self):
        super().__init__()
        self.bone('Root','Cast',np.zeros(3))
        self.bone('Fan','Root',PIVOT)
        for j,(name,colour) in enumerate(SHADES):
            self.bone('Swatch%02d'%(j+1),'Fan',PIVOT+[0,0,.0021*(4.5-j)])
        self.bone('Pelvis','Root',np.array([0,.862,-.042]))
        self.bone('Waist','Pelvis',np.array([0,.995,-.022]))
        self.bone('Chest','Waist',np.array([0,1.164,-.031]))
        self.bone('Neck','Chest',np.array([0,1.373,-.050]))
        self.bone('Head','Neck',np.array([0,1.454,-.034]))
        self.bone('Knot','Head',np.array([-.051,1.456,-.096]))
        self.bone('Jaw','Head',np.array([0,1.479,.017]))
        self.arms,self.legs = {},{}
        for (s,label),(hand,rot) in zip(SIDES,pose(0)[2]):
            self.bone('Eye'+label,'Head',np.array([s*.030,1.531,.058]))
            sh = np.array([s*.179,1.297,-.047])
            el = hinge(s,sh,hand,.254,.229)
            tip = hand-rot@(LEFT if s>0 else RIGHT)
            self.arms[s] = np.array([sh,el,hand,tip])
            self.bone('Clavicle'+label,'Chest',np.array([s*.065,1.315,-.046]))
            self.bone('Arm'+label,'Clavicle'+label,sh)
            self.bone('Elbow'+label,'Arm'+label,el)
            self.bone('Hand'+label,'Elbow'+label,hand)
            for d,digit in enumerate(DIGITS):
                previous='Hand'+label
                for j,u in enumerate([.43,.64,.84]):
                    offset=np.array([0,[.035,.009,-.008,-.026,-.044][d],.015 if d else -.023])
                    loc=(1-u)*hand+u*tip+rot@offset
                    name=digit+label+str(j+1)
                    self.bone(name,previous,loc)
                    previous=name
        self.bind()

    def controls(self,t):
        centre,keys,hands=pose(t)
        torso=self.pose(keys)
        for i,(s,label) in enumerate(SIDES):
            sh,el,wr,_=self.arms[s]
            target,angle=hands[i]
            origin=apply_transform(sh,torso[self.id['Clavicle'+label]])
            bend=hinge(s,origin,target,np.linalg.norm(el-sh),np.linalg.norm(wr-el))
            upper=align(el-sh,bend-origin)
            fore=align(wr-el,target-bend)
            keys['Arm'+label]=xyz(torso[self.id['Clavicle'+label],:3,:3].T@upper)
            keys['Elbow'+label]=xyz(upper.T@fore)
            initial=pose(0)[2][i][1]
            keys['Hand'+label]=xyz(fore.T@angle@initial.T)
        return keys,centre-PIVOT

    def sample(self,t):
        keys,offset=self.controls(t)
        m=self.pose(keys)
        m[2:13,:3,3]+=offset
        for i,(s,label) in enumerate(SIDES):
            wr=self.arms[s][2]
            assert np.allclose(apply_transform(wr,m[self.id['Hand'+label]]),pose(t)[2][i][0],atol=1.e-7)
        return m


if __name__=='__main__':
    r=Suki()
    print(r.arms)
    for j in range(0,FPS*SECONDS,5):
        try: m=r.sample(j/FPS)
        except AssertionError:
            print(j,pose(j/FPS))
            raise
        print(round(j/FPS,2),[np.round(hand,3) for hand,q in pose(j/FPS)[2]])
