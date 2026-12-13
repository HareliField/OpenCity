"""Calibrated forearms, expressive face and two different working grips."""
import numpy as np
from bench import *
from reduce import trim
from fitting import legs, stance, digit_weights


def coordinates(v,s):
    wrist=np.array([s*.381,.925,.037])
    along=unit(np.array([s*.072,-.177,.066]))
    radial=unit(np.array([-along[1]*s,along[0]*s,0]))
    normal=np.cross(along,radial)*s
    return ((v-wrist)@np.stack([along,radial,normal],1)).T


def guide(u,v,w):
    """The right hand keeps the index extended, curling the remaining fingers."""
    d=u-.014
    thumb=ramp(.037,.074,v)*ramp(.118,.094,u)*ramp(.001,.025,w)
    pit=ramp(.121,.164,u)
    finger=ramp(.031+.013*pit,.059-.012*pit,v)*(1-thumb)
    depth=w+.006-.014*ramp(.012,.062,v)*ramp(.050,.130,u)
    # The outer three fingers fold in different arcs around the palmar crease.
    turn=np.clip((d-.081)*13.2,0,1.69)*(1-.83*finger)
    slide=np.maximum(0,d-.079)
    a=np.minimum(.079,d)+slide*np.sinc(turn/np.pi)-depth*np.sin(turn)
    b=slide*np.sin(turn/2)*np.sinc(turn/(2*np.pi))+depth*np.cos(turn)
    y=.83*v-.022*ramp(.009,.078,u)
    x=.751*a+.51*b
    z=.469*a-.864*b
    # Preserve thumb volume over the rounded pad. Point the last joint
    # diagonally out of the palm instead of pulling it into the index.
    base=.55*(u-.083)+.835*(v-.075)
    span=.835*(u-.083)-.55*(v-.075)
    pad=w-.032
    x+=.61*thumb*(.061+.62*base+.86*span+.37*pad-x)
    y+=.61*thumb*(.044+.80*base-.54*span+.12*pad-y)
    z+=.61*thumb*(.019-.15*base+.51*span-.98*pad-z)
    # Rest the little and ring fingers together, clear of the indicating pad.
    y+=.011*ramp(.091,.160,u)*ramp(.028,-.036,v)
    local=np.stack([x,y,z],1)+RIGHT
    # Fit the index pad against the outer edge of the raised sample.
    centre,keys,hands=pose(2.2)
    orient=rotation(*keys['Fan'])@rotation(*keys['Swatch01'])
    outer=-orient[:,0]
    ray=hands[1][1].T@outer
    radial=local@ray
    local+=np.outer(.0014*ramp(.126,.192,u)*finger,ray)
    local+=np.outer(ramp(.126,.188,u)*finger,[.00018,.00013,.0013])
    return local


def hold(u,v,w):
    """Left thumb behind the wrapped grip. The fingers curl around its front."""
    d=u-.014
    off=w+.006-.013*ramp(.005,.059,v)*ramp(.048,.121,u)
    thumb=ramp(.041,.085,v)*ramp(.133,.101,u)
    x=.108-.679*d-.67*off-.035*thumb
    z=-.101+1.023*d-.36*off+.14*v
    z-=np.logaddexp(0,(z+.0141)*270)/270*ramp(.049,.062,v)*ramp(.126,.111,u)
    y=LEFT[1]+.78*v-.015*ramp(.015,.08,d)
    # Bend the distal joints around the handle, preserving a section on
    # each finger instead of projecting through the centre of the pivot.
    theta=.56+(d-.100)/.029+.072*np.cos(74*v)
    radius=.0117+np.logaddexp(0,(.013-.80*off)*480)/480
    weight=ramp(.082,.129,d)
    x+=weight*(radius*np.cos(theta)-x)
    z+=weight*(radius*np.sin(theta)-z)
    y-=ramp(.075,.134,d)*(.004+.082*v)
    radial=np.maximum(.0001,np.hypot(x,z))
    shift=np.maximum(0,.0117-radial)
    x+=x*shift/radial
    z+=z*shift/radial
    z-=.0036*ramp(.046,.070,v)*ramp(.126,.110,u)
    y-=ramp(.052,.015,radial)*ramp(.010,.033,z)*np.maximum(0,y+.011)*.58
    return np.stack([x,y,z],1)


def arm(v,s,rig):
    # Preserve the measured ellipticity of the fleshy forearm. Anchor the
    # wrist fold to the lower radius. Blend into the new grip past that fold.
    u,b,h=coordinates(v,s)
    d=u-.014
    thumb=ramp(.038,.069,b)*ramp(.115,.094,u)*ramp(.003,.024,h)
    center,keys,hands=pose(0)
    i=0 if s>0 else 1
    wr,rotation0=hands[i]
    offset=LEFT if s>0 else RIGHT
    local=hold(u,b,h) if s>0 else guide(u,b,h)
    grip=wr+(local-offset)@rotation0.T
    el=rig.arms[s][1]
    axis=unit(wr-el)
    sideways=np.array([0.,1.,0.])
    sideways=unit(sideways-axis*(sideways@axis))
    front=unit(np.cross(axis,sideways))*s
    along=1.068*d
    # Cubital-side bias in the cutting pose, measured from cross sections.
    lateral=b-np.interp(u,[-.16,-.12,-.08,-.04,0,.044],[-.037,-.032,-.025,-.014,-.003,.003])
    lateral-=(.004 if s>0 else .008)*ramp(-.122,-.165,d)
    elevation=h+.006
    radial=np.hypot(lateral,elevation)
    width=np.interp(d,[-.23,-.20,-.17,-.13,-.070,-.025,.02,.065],
                    [.016,.019,.025,.039,.042,.039,.039,.048])
    scale=np.interp(d,[-.22,-.155,-.054,-.01],[.044,.043,.037,.033])
    shrink=width/np.power(scale**8+radial**8,.125)
    arm=wr+np.outer(along,axis)+np.outer(lateral*shrink,sideways)+np.outer(elevation*shrink,front)
    amount=ramp(-.012,.073,d)
    result=arm+amount[:,None]*(grip-arm)
    # Fit the three anatomical joints along each finger at rest.
    label='L' if s>0 else 'R'
    for digit,v0 in enumerate([.082,.059,.031,.004,-.026]):
        for k,t in enumerate([.49,.706,.868],1):
            target=rig.id[DIGITS[digit]+label+str(k)]
            radius=(.109 if digit==0 else .18 if digit==4 else .196)
            spread=np.interp(t,[.4,.87],[.64,1])
            dist=((u-t*radius)/.011)**2+((b-v0*spread)/.009)**2
            if not digit:dist+=((h-.024)/.009)**2
            q=result[np.argsort(dist)[:25]]
            rig.points[target]=center_of(q)
            rig.nodes[target]['translation']=(rig.points[target]-rig.points[rig.parent[target]]).tolist()
    rig.bind()
    # Wrist weights are based on anatomy, independent of depth in the room.
    reach=ramp(-.048,.029,d)
    distal=ramp(.058,.103,d)
    fingerIds=[rig.id[name+label+str(k)] for name in DIGITS for k in range(1,4)]
    scores=np.exp(-.5*np.sum(((result[:,None]-rig.points[fingerIds])/.012)**2,axis=2))
    mass=np.zeros((len(v),len(rig.nodes)))
    mass[:,rig.id['Elbow'+label]]=1-reach
    mass[:,rig.id['Hand'+label]]=reach*(1-distal)
    mass[:,fingerIds]=distal[:,None]*scores/np.maximum(1.e-90,scores.sum(1,keepdims=True))
    return result,compact(mass)


def center_of(points):
    return (points.min(0)+points.max(0))/2


def fit(rig,src):
    g,v,n,uv,tri=src
    x,y,z=v.T
    hands=(abs(x)>.226)&(y<1.073)
    for side in (1,-1):
        ids=np.flatnonzero(hands&(side*x>0))
        hands[ids]&=coordinates(v[ids],side)[0]>-.193
    head=y>1.331
    ids,inv=np.unique(tri[(hands|head)[tri].all(1)],return_inverse=True)
    q=v[ids]
    x,y,z=q.T
    reduce=((y>1.596)|((y>1.345)&(z<-.002)))
    new=trim(q,inv.reshape(-1,3),uv[ids],reduce,.0043,rounds=10)
    keep,inv=np.unique(new,return_inverse=True)
    p=q[keep]
    ids=ids[keep]
    x,y,z=p.T
    f=inv.reshape(-1,3).astype('i')
    # Taper only the concealed shoulder socket. The jaw and rear knot
    # sit at the same height; extending a neck cylinder up through them
    # would erase both profiles, especially when the head nods.
    throat=ramp(1.412,1.385,y)*ramp(1.18,1.28,y)
    radial=np.hypot(x,z+.046)
    narrow=throat*np.maximum(0,1-.052/np.maximum(.001,radial))
    x*=1-narrow
    z+=(-.046-z)*narrow
    bun=ramp(-.104,-.130,z)*ramp(1.522,1.478,y)
    jaw=ramp(1.385,1.441,y+.037*ramp(-.012,.036,z))
    neck=ramp(1.354,1.42,y)
    w=np.zeros((len(p),len(rig.nodes)))
    w[:,rig.id['Chest']]=(1-jaw)*(1-neck)
    w[:,rig.id['Neck']]=(1-jaw)*neck
    w[:,rig.id['Head']]=jaw*(1-bun)
    w[:,rig.id['Knot']]=jaw*bun
    joints,weights=compact(w)
    arm_ids=np.flatnonzero(y<1.24)
    for s,label in SIDES:
        use=arm_ids[s*src[1][ids[arm_ids],0]>0]
        p[use],(joints[use],weights[use])=arm(v[ids[use]],s,rig)
    # Average normals on the same position across texture seams.
    welded,remap=np.unique(np.round(p,7),axis=0,return_inverse=True)
    remap=remap.ravel()
    normal=n[ids].copy()
    normal[arm_ids]=normals(welded,remap[f])[remap[arm_ids]]
    return p,f,(joints,weights),uv[ids],normal
