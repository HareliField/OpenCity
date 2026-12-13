"""Fit a gathered, open-front nylon windbreaker to a two-handed reach."""
from types import SimpleNamespace
import json
import sys

import numpy as np

from performance import Ivy, CACHE, FPS, SECONDS, SIDES, inspect, align
from cast import skin, unit, ramp, compact
from denim import shell, weights_for, closed, THROAT
from fabric import profile, bake, finish, verify, adapter

PRECISION = 160000


def open_edges(sheet):
    # Open the nine closed rows of the original work-coat block. Place the
    # second free edge before the sleeve runs, retaining welded armholes.
    offset = sheet.hoops[0]['start']
    rows = list(range(2,11))
    copy = [sheet.grid[row][0] for row in rows]
    n = len(rows)
    centre = sheet.v[sheet.f,0].mean(1)
    sheet.f[sheet.f>=offset] += n
    for i,k in enumerate(copy):
        sheet.f[(sheet.f==k)&(centre[:,None]<0)] = offset+i
        sheet.grid[rows[i]] = np.append(sheet.grid[rows[i]],offset+i)
    for key in ['v','c','uv']:
        q = getattr(sheet,key)
        setattr(sheet,key,np.vstack([q[:offset],q[copy],q[offset:]]))
    for item in sheet.hoops: item['start']+=n
    sheet.rims[0]=sheet.grid[2]
    for row in sheet.rims[2:]: row+=n


def virtual():
    arms = {}
    for s,label in SIDES:
        sh = np.array([s*.176,1.317,-.049])
        el = np.array([s*.246,1.067,-.053])
        wr = np.array([s*.267,.858,.015])
        arms[s] = np.array([sh,el,wr,wr+[0,-.16,0]])
    return SimpleNamespace(arms=arms)


def jacket_shape(sheet):
    open_edges(sheet)
    for j,ids in sheet.grid.items():
        q = sheet.v[ids]
        x,y,z = q.T
        opening = np.interp(j,[2,7,14,19,23,26],[.059,.052,.041,.055,.068,.063])
        for s,k in [(1,ids[:7]),(-1,ids[:-8:-1])]:
            old = sheet.v[k,0]*s
            factor = (opening-old[0])/max(.01,old[-1]-old[0])
            sheet.v[k,0] = s*(old + factor*(old[-1]-old))
        angle = np.linspace(0,2*np.pi,len(ids))
        hem = ramp(11,2,j)
        gather = ramp(7,2,j)
        sheet.v[ids,1] -= hem*(.063+.004*np.cos(4*angle+.9))
        sheet.v[ids,0] *= 1+.041*ramp(18,11,j)-.032*gather
        sheet.v[ids,2] += (.000+.003*np.sin(12*angle))*np.cos(angle)*hem
        if j in [2,3]:
            sheet.v[ids,0] *= .946
            sheet.v[ids,2] *= .928
        sheet.v[ids,2] += .005*ramp(.112,.047,abs(x))*ramp(0,.063,z)
    for hoop in sheet.hoops:
        ids = np.arange(hoop['count']*hoop['rows']).reshape(-1,32)+hoop['start']
        for j,row in enumerate(ids):
            centre = sheet.v[row].mean(0)
            phi = np.arange(32)*np.pi/16
            gathers = .062*np.cos(phi*7+.83*j)+.046*np.sin(phi*3-1.92*j)
            rise = np.interp(j,[0,7,12,16,18,19,20],[0,.04,.095,.15,.19,-.055,-.084])
            scale = 1+rise+gathers*ramp(8,15,j)*ramp(20,18,j)
            sheet.v[row] = centre+(sheet.v[row]-centre)*scale[:,None]
            sheet.v[row,1] -= .019*ramp(14,20,j)


def bind(rig, outer):
    # Use the shared body block as flat stock, then turn its cap and both
    # sleeve tubes about Ivy's actual, bent forearms. No scan or garment from
    # the earlier resident is loaded.
    block = virtual()
    sheet = shell(block,outer)
    if outer: jacket_shape(sheet)
    else:
        ids = np.arange(sheet.hoops[0]['start'])
        x,y,z = sheet.v[ids].T
        lower = ramp(1.14,.845,y)
        sheet.v[ids,0] *= 1-.088*lower
        sheet.v[ids,1] += .059*lower
        sheet.v[ids,2] *= 1-.125*lower
    weights = weights_for(SimpleNamespace(nodes=rig.nodes,id=rig.id,arms=block.arms),sheet)
    m = np.repeat(np.eye(4)[None],len(rig.nodes),axis=0)
    for s,label in SIDES:
        a,b,c,_ = block.arms[s]
        sh,el,wr,_ = rig.arms[s]
        for name, u,v,p,q in [('Arm',a,b,sh,el),('Elbow',b,c,el,wr)]:
            motion = m[rig.id[name+label]]
            motion[:3,:3] = align(v-u,q-p)
            motion[:3,3] = p-motion[:3,:3]@u
    sheet.v = skin(sheet.v,weights,m)
    x,y,z = sheet.v.T
    cap = ramp(1.10,1.204,y)*ramp(1.412,1.327,y)*ramp(.143,.188,abs(x))
    if outer:
        z += .009*cap*ramp(-.013,.051,z)
        x += .007*np.sign(x)*cap
        for (s,label),part in zip(SIDES,sheet.hoops):
            ids = part['start']+np.arange(672).reshape(21,32)
            for j,row in enumerate(ids):
                centre = sheet.v[row].mean(0)
                sheet.v[row] += (sheet.v[row]-centre)*(.104*ramp(15,20,j))
                sheet.v[row,0] += s*.006*ramp(15,20,j)
    else:
        ease = ramp(.261,.15,abs(x))*ramp(1.44,1.345,y)
        z += (-.032-z)*(.099+.046*ramp(1.175,1.0,y))*ease
        x *= 1-.041*ease
        for part in sheet.hoops:
            ids = part['start']+np.arange(672).reshape(21,32)
            for j,row in enumerate(ids):
                centre = sheet.v[row].mean(0)
                sheet.v[row] += (centre-sheet.v[row])*(.092*ramp(4,12,j))
    # Establish the elastic cuff opening perpendicular to each forearm.
    # Both the shirt's wrist and the gathered outer band use this same axis.
    for (s,label),part in zip(SIDES,sheet.hoops):
        ids = part['start']+np.arange(672).reshape(21,32)
        sh,el,wr,_ = rig.arms[s]
        axis = unit(wr-el)
        high = align(block.arms[s][2]-block.arms[s][1],axis) @ unit(np.array([s,.08,0]))
        high = unit(high-axis*(axis@high))
        front = np.cross(axis,high)*s
        a = -np.pi/4-np.arange(32)*np.pi/16
        for j,row in enumerate(ids):
            if j<13: continue
            distance = ((20-j)*(.022 if outer else .023) + (.015 if outer else .002))
            centre = wr - axis*distance
            width = np.interp(j,[13,16,18,19,20],[.065,.061,.058,.049,.048] if outer else [.041,.037,.034,.034,.034])
            grain = (.0033*np.cos(7*a+1.83*j)+.002*np.sin(4*a-j))*ramp(20,18,j) if outer else 0
            cuff = centre + np.outer((width+grain)*np.sin(a),high)+np.outer((width+grain)*np.cos(a),front)
            sheet.v[row] += ramp(12,17,j)*(cuff-sheet.v[row])
    return sheet,weights


def bodies(rig, tee, weights):
    frames = []
    for i in range(FPS*SECONDS):
        m = rig.sample(i/FPS)
        surface = skin(tee.v,weights,m)
        caps = [surface[row].mean(0) for row in tee.rims]
        a = np.arange(len(tee.rims[1]))*(2*np.pi/len(tee.rims[1]))
        rings = []
        for j,(h,r,lo,hi) in enumerate(THROAT):
            p = np.stack([r*np.sin(a),np.full(len(a),h),.5*(lo+hi)+.5*(hi-lo)*np.cos(a)],1)
            keep = ramp(1.455,1.512,h+.014*np.maximum(0,np.cos(a)))[:,None]
            def move(k):
                z = m[rig.id[k]]
                return p@z[:3,:3].T+z[:3,3]
            ring = move('Neck')*(1-keep)+move('Head')*keep
            if not j: ring = .63*ring+.37*surface[tee.rims[1]]
            rings.append(ring)
        caps[1] = rings[-1].mean(0)
        frames.append(np.vstack([surface,*caps,*rings]))
    return np.array(frames)


def encode(track):
    q = track.copy()

    start = q[0].astype('f')
    delta = np.rint((q-start)*PRECISION)
    assert np.max(abs(delta))<32767
    return start,delta.astype('<i2')


def run():
    from collisions import Contacts
    CACHE.mkdir(exist_ok=True)
    rig = Ivy()
    tee,w = bind(rig,False)
    outer,_ = bind(rig,True)
    body = bodies(rig,tee,w)
    tri = closed(tee)
    c = Contacts()
    adapter['check_body'](body[0],tri)
    for first,a,second,b,same in [(outer.v,outer.f,outer.v,outer.f,True),
        (outer.v,outer.f,body[0],tri,False),*[(q,tri,q,tri,True) for q in body[::36]]]:
        for gap in [.000001,.0015] if first is outer.v else [.000001]:
            hits=c.pairs(first,a,second,b,same,eps=gap)
            print('self' if same else 'liner',len(first),gap,hits.sum(),flush=True)
            if hits.any():
                pts=first[a[hits>0]].mean(1)
                print(np.where(hits)[0][[0,-1]],np.round([pts.min(0),pts.max(0)],3),flush=True)
    spec = profile('Ivy / washed nylon',outer,outer.hoops,density=.19,nativeBend=.014,skinFriction=.42)
    if '--solve' not in sys.argv: return
    if '--verify' not in sys.argv and '--finish' not in sys.argv:
        drape = bake(outer,body,tri,FPS,spec)
        np.save(CACHE/'loose.npy',drape)
    if '--verify' not in sys.argv:
        refined = finish(outer,body,tri,np.load(CACHE/'loose.npy'),spec)
        # Close the settled loop over the last 2/3 s at the counter. The
        # interpolated underarm crease also needs the native material limits.
        refined[-16:] += ramp(0,15,np.arange(16))[:,None,None]*(refined[:1]-refined[-16:])
        refined[-18:] = finish(outer,body[-18:],tri,refined[-18:],spec)
        np.save(CACHE/'fitted.npy',refined)
    rest,delta = encode(np.load(CACHE/'fitted.npy'))
    track = (rest+delta/PRECISION).astype('f')
    receipt = verify(outer,np.concatenate([body,body[:1]]),tri,np.concatenate([track,track[:1]]))
    print(receipt)
    (CACHE/'verify.json').write_text(json.dumps(receipt,indent=2)+'\n')


if __name__=='__main__': run()
