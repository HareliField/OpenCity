"""Zipped work jacket over a separate, long-sleeve charcoal knit.

The lower plackets meet on the centre seam. A single vertex splits into two
free edges from the train-token stop up to the neck. Four openings are expected.
"""
import json
import sys

import numpy as np

from actor import ROOT, OUT, Miro, base, take, FPS, DURATION, SIDES
from cast import Panel, unit, skin, compact, ramp
from fabric import profile, bake, verify, finish

CACHE = ROOT / '.scratch'


def shell(rig, denim):
    out = Panel()
    # Measured widths, front and back from Miro's fitted T-shirt, plus knit ease.
    # The lower hem of the sweater comes out below the jacket.
    levels = np.array([
        [846,207,113,-178], [861,207,114,-179], [889,209,116,-180],
        [911,210,117,-181], [939,209,119,-175], [964,204,118,-160],
        [990,191,119,-141], [1016,180,123,-125], [1042,169,125,-121],
        [1068,157,127,-120], [1094,148,130,-119], [1120,144,131,-119],
        [1146,143,132,-120], [1172,145,132,-125], [1198,150,137,-131],
        [1224,157,144,-139], [1250,164,145,-141], [1276,169,137,-144],
        [1302,174,118,-148], [1328,177,96,-149], [1354,179,73,-147],
        [1375,166,55,-143], [1393,138,40,-137], [1406,111,33,-131],
        [1420,80,26,-123], [1435,66,21,-117], [1445,64,20,-115]
    ], dtype=float)*.001
    start = 2 if denim else 0
    grid = {}
    armholes = [*range(6, 14), *range(26, 34)]
    for j in range(start, len(levels)):
        h, width, front, back = levels[j]
        z0, depth = (front+back)/2, (front-back)/2
        split = denim and j > 10
        edge = np.interp(j,[10,11,14,20,24,26], [0,.070,.115,.17,.54,.73]) if split else 0
        a = np.linspace(edge, 2*np.pi-edge, 40+int(split), endpoint=split)
        sx, cz = np.sin(a), np.cos(a)
        ease = np.interp(j, [2,6,9,12,17,21,24,26], [.016,.022,.019,.010,.016,.018,.013,.012]) if denim else 0
        grain = (.0019*np.cos(13*a+7*h)+.0012*np.sin(7*a+2*j))*(1 if denim else .42)
        width += ease+grain-.015*ramp(21,17,j)-.009*ramp(12,5,j)
        depth += ease+grain-.007*ramp(21,17,j)
        exponent = .89 if j<21 else 1
        x = width*np.sign(sx)*abs(sx)**exponent
        y = h - .037*ramp(20,26,j)*np.maximum(0,cz)**2
        z = z0+depth*np.sign(cz)*abs(cz)**exponent
        if denim:
            y += .011*ramp(16,22,j) + .0022*np.sin(4*a)*ramp(10,3,j)
            z += .007*ramp(.12,0,abs(x))*np.maximum(cz,0)
        row = out.row(np.stack([x,y,z],1), j)
        if j>start:
            lo = grid[j-1]
            if not split: out.join(lo, row, omit=armholes if 12<j<=20 else ())
            else: out.join(lo if j>11 else lo+[lo[0]], row, False, omit=armholes if 12<j<=20 else ())
        grid[j] = row
    out.rims = [grid[start], grid[26]]
    out.anchor = grid[10][0]
    for s, label in SIDES:
        i = 10 if s==1 else 30
        rim = ([grid[12][i+s*k] for k in range(-4,4)] +
               [grid[j][i+s*4] for j in range(12,20)] +
               [grid[20][i+s*k] for k in range(4,-4,-1)] +
               [grid[j][i-s*4] for j in range(20,12,-1)])
        a = -np.pi/4 - np.arange(32)*np.pi/16
        near = np.array(out.v)[rim]
        sh, el, wr, _ = rig.arms[s]
        upper, fore = unit(el-sh), unit(wr-el)
        l1, l2 = np.linalg.norm(el-sh), np.linalg.norm(wr-el)
        count = 21
        out.hoops.append(dict(start=len(out.v), count=32, rows=count))
        last = rim
        for row, d in enumerate(np.linspace(.025, l1+l2+(-.043 if denim else .010), count)):
            axis = unit(upper + (fore-upper)*ramp(l1-.09, l1+.09, d))
            high = unit(np.array([-axis[1]*s, axis[0]*s, 0]))
            front = unit(np.cross(axis,high))*s
            pivot = sh + upper*min(d,l1) + fore*max(0,d-l1)
            rx = np.interp(d,[.025,.11,.18,.26,.32,.436,.48],[.068,.051,.049,.046,.043,.037,.036])
            rz = np.interp(d,[.025,.11,.18,.26,.32,.436,.48],[.073,.054,.049,.045,.043,.040,.040])
            ease = .011 if denim else 0
            wrinkle = (.0031*np.sin(5*a+1.20*row)+.0025*np.cos(3*a-1.9*row))*ramp(0,10,row)
            if not denim: wrinkle *= .29
            if row > 17: wrinkle *= .15
            ring = (pivot + np.outer((rx+ease+wrinkle)*np.sin(a),high)
                    + np.outer((rz+ease+wrinkle)*np.cos(a),front))
            if row < 8:
                # Sleeve cap follows a cubic from the shoulder to a full ring
                # below the gusset. The armpit turns back towards the forearm.
                t = (row+1)/9
                up = np.maximum(0,np.sin(a))
                end = ring + (.205-d)*upper
                start_dir = np.array([s*.042,.003,0]) + np.outer(.04*up,[0,1,0])
                start_dir += np.outer(.025*np.cos(a),front)
                pit = ramp(.3,-.85,np.sin(a))[:,None]
                start_dir += pit*(np.array([s*.019,.024,0])-start_dir)
                cap = end-(.103-.074*pit)*upper
                ring = ((1-t)**3*near + 3*t*(1-t)**2*(near+start_dir)
                        +3*(1-t)*t*t*cap + t**3*end)
            current = out.row(ring, row)
            out.join(last, current, reverse=s<0)
            last = current
        out.rims.append(last)
    reverse = np.searchsorted(np.unique(out.f), np.arange(len(out.v)))
    out.rims = [reverse[row] for row in out.rims]
    out.anchor = int(reverse[out.anchor])
    out.grid = {j: reverse[row] for j,row in grid.items()}
    out.finish()
    x, y, z = out.v.T
    mask = (abs(x)>.086)&(y>1.112)
    edges = out.f[:, [0,1,1,2,2,0]].reshape(-1,2)
    counts = np.bincount(edges[:,0])
    for _ in range(6):
        dst = np.zeros_like(out.v)
        np.add.at(dst, edges[:,0], out.v[edges[:,1]])
        out.v[mask] = .62*out.v[mask]+.38*(dst[mask]/counts[mask,None])
    pit = ramp(.102,.146,abs(x))*ramp(.218,.181,abs(x))*ramp(.133,.065,abs(z+.021))*ramp(.102,.029,abs(y-1.14))
    y += pit*(-.010 if denim else .010)
    return out


def weights_for(rig, top):
    x, y, z = top.v.T
    mass = np.zeros((len(x), len(rig.nodes)))
    chest = ramp(1.03,1.22,y)
    waist = ramp(.88,1.1,y)
    mass[:,rig.id['Chest']] = chest
    mass[:,rig.id['Waist']] = (1-chest)*waist
    mass[:,rig.id['Pelvis']] = (1-chest)*(1-waist)
    for (s, label), hoop in zip(SIDES, top.hoops):
        sh, el, wr, _ = rig.arms[s]
        ids = hoop['start'] + np.arange(hoop['rows'] * hoop['count'])
        arm = ramp(-.2,6.3,np.arange(len(ids))//hoop['count'])
        bend = ramp(-.108,.098,(top.v[ids]-el)@unit(wr-el))
        mass[ids] *= 1-arm[:,None]
        mass[ids,rig.id['Arm'+label]] = arm*(1-bend)
        mass[ids,rig.id['Elbow'+label]] = arm*bend
    # A triangular gusset carries part of the arm lift into the yoke.
    # Diffuse the attachment in material space, never across nearby sleeves.
    links = top.f[:, [0,1,1,2,2,0]].reshape(-1,2)
    counts = np.bincount(links[:,0])
    active = (abs(x)>.083)&(y>1.073)&(y<1.403)
    for _ in range(32):
        summed = np.zeros_like(mass)
        np.add.at(summed,links[:,0],mass[links[:,1]])
        mass[active] += .51*(summed[active]/counts[active,None]-mass[active])
    return compact(mass)


def lining(knit):
    # The first drape uses the full sweater block. Set the knit allowance
    # under the closed panels when re-fitting this drape for the dressed take.
    x,y,z = knit.v.T
    mask = ramp(.88,1.098,y)*ramp(1.46,1.336,y)*ramp(.249,.164,abs(x))
    first = knit.hoops[0]['start']
    mask[first:] *= .34
    z += (-.034-z)*.13*mask
    x[:first] *= 1-.0442*mask[:first]
    return knit


def closed(knit):
    # Temporary collision caps at cuffs and waist. The throat is continuous
    # with the knit, with a rounded jaw stop above the free denim neckline.
    edges = {(a,b) for a,b,c in knit.f for a,b in [(a,b),(b,c),(c,a)]}
    faces = []
    for i,row in enumerate(knit.rims):
        if i==1:
            continue
        for a,b in zip(row,np.roll(row,-1)):
            assert ((a,b) in edges) != ((b,a) in edges)
            faces.append([b,a,len(knit.v)+i] if (a,b) in edges else [a,b,len(knit.v)+i])
    last = knit.rims[1]
    mesh = Panel()
    for j in range(len(THROAT)):
        row = len(knit.v)+4+j*len(last)+np.arange(len(last))
        mesh.join(last,row)
        last = row
    faces.extend([[a,b,len(knit.v)+1] for a,b in zip(last,np.roll(last,-1))])
    return np.concatenate([knit.f,np.array(faces+mesh.f,dtype='i')])


THROAT = [(1.453,.062,-.107,.016), (1.463,.062,-.102,.023),
          (1.473,.065,-.099,.056), (1.483,.067,-.094,.081),
          (1.505,.076,-.10,.089), (1.546,.081,-.112,.094)]


def collision_pose(rig,knit,weights,t):
    pose = take(t)
    lift = ramp(-.34,-1.12,pose['ArmR'][0])
    pose['Head'][0] -= .074*lift
    m = rig.pose(pose)
    v = skin(knit.v,weights,m)
    centres = [v[row].mean(0) for row in knit.rims]
    neck = m[rig.id['Neck']]
    head = m[rig.id['Head']]
    shift = m[rig.id['Chest'],:3,:3] @ np.array([.010,.017,.012])*lift
    rows = []
    a = np.arange(len(knit.rims[1]))*(2*np.pi/len(knit.rims[1]))
    for i,(h,r,lo,hi) in enumerate(THROAT):
        pos = np.stack([r*np.sin(a),np.full(len(a),h),
                        .5*(lo+hi)+.5*(hi-lo)*np.cos(a)],1)
        mix = ramp(1.454,1.506,h+.022*np.maximum(0,np.cos(a)))[:,None]
        row = ((1-mix)*(pos@neck[:3,:3].T+neck[:3,3])
               + mix*(pos@head[:3,:3].T+head[:3,3]) + shift)
        if i==0:
            row = .63*row+.37*v[knit.rims[1]]
        rows.append(row)
    centres[1] = rows[-1].mean(0)
    return np.vstack([v,*centres,*rows])


def prepare():
    src, v, n, uv, f = base()
    rig = Miro(v)
    rig.hang(v,n)
    knit = shell(rig, False)
    jacket = shell(rig, True)
    return rig, knit, jacket


def encoded(result):
    # Ease out the last 0.42 s of settled cloth. Preserve small triangles by
    # quantizing displacement from the first pose, with 12.5 µm precision.
    q = result.copy()
    q[-10:] += ramp(0, 10, np.arange(10))[:,None,None]*(q[:1]-q[-10:])
    ref = q[0].astype('f')
    delta = np.rint((q-ref)*80000)
    assert np.abs(delta).max() < 32767
    return ref, delta.astype('<i2')


def run():
    from collisions import Contacts
    CACHE.mkdir(exist_ok=True)
    rig, knit, jacket = prepare()
    tester = Contacts()
    spec = profile('Miro / repaired denim',jacket,jacket.hoops, density=.38, nativeBend=.024, skinFriction=.39)
    print('Jacket', jacket.v.shape, jacket.f.shape, 'Knit', knit.v.shape, flush=True)
    print('Self intersections',*[tester.pairs(m.v,m.f,m.v,m.f,True).sum() for m in [knit,jacket]])
    hit=tester.pairs(jacket.v,jacket.f,jacket.v,jacket.f,True)
    if hit.any():
        pts=jacket.v[jacket.f[hit>0]].mean(1)
        print(np.round([pts.min(0),pts.max(0)],3),pts[::12].round(3))
    for gap in [.000001,.003,.006]:
        hit = tester.pairs(jacket.v,jacket.f,knit.v,knit.f,False,eps=gap)
        pts = jacket.v[jacket.f[hit>0]].mean(1)
        print('gap',gap,len(pts),np.round([pts.min(0),pts.max(0)],3) if len(pts) else '',flush=True)
    if '--solve' not in sys.argv:
        return
    weights = weights_for(rig,knit)
    sequence = []
    for j in range(FPS*DURATION):
        sequence.append(collision_pose(rig,knit,weights,j/FPS))
    bodies = np.array(sequence)
    faces = closed(knit)
    if '--verify' not in sys.argv and '--finish' not in sys.argv:
        raw = bake(jacket,bodies,faces,FPS,spec)
        np.save(CACHE/'initial.npy', raw)
    lining(knit)
    weights = weights_for(rig,knit)
    for j in range(FPS*DURATION):
        bodies[j] = collision_pose(rig,knit,weights,j/FPS)
    if '--verify' not in sys.argv:
        result = finish(jacket,bodies,faces,np.load(CACHE/'initial.npy'),spec)
        np.save(CACHE/'result.npy',result)
    else:
        result = np.load(CACHE/'result.npy')
    ref,q = encoded(result)
    print('loop gap max (mm)', np.linalg.norm(q[0]-q[-1],axis=1).max()/80, flush=True)
    print('range', np.min(q), np.max(q))
    result = (ref + q/80000).astype('f')
    report = verify(jacket,np.concatenate([bodies,bodies[:1]]),faces,np.concatenate([result,result[:1]]))
    print(report, flush=True)
    (CACHE/'verify.json').write_text(json.dumps(report,indent=2)+'\n')


if __name__ == '__main__':
    run()
