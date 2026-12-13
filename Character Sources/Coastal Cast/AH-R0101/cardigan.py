"""Suki's open elbow-length rib knit. Full undersleeve for the collision form only."""
import json
from types import SimpleNamespace
import sys
import numpy as np

from bench import CACHE, FPS, SECONDS, AXES, SIDES, Suki, ramp, skin
import cutting
from denim import THROAT, closed
from fabric import profile, bake, finish, verify, adapter, native
from collisions import Contacts

SLEEVE = 16
UNITS = 160000


def shorten(sheet, weights, count):
    # The original block is welded at the armholes. Retain only the contiguous
    # sleeve rows up to the turned cuff and leave its opening unsealed.
    v,f = sheet.v,sheet.f
    start = sheet.hoops[0]['start']
    keep = np.ones(len(v),bool)
    for i,hoop in enumerate(sheet.hoops):
        k = hoop['start']
        keep[k+32*count:k+32*hoop['rows']] = False
        hoop.update(rows=count,start=start+32*count*i)
        sheet.rims[2+i] = hoop['start']+(count-1)*32+np.arange(32)
    for attr in ('v','c','uv'):
        setattr(sheet,attr,getattr(sheet,attr)[keep])
    sheet.f = (np.cumsum(keep)-1)[f[keep[f].all(1)]].astype('i')
    return tuple(a[keep] for a in weights)


def pattern(rig,outer):
    form = SimpleNamespace(id=rig.id,nodes=rig.nodes,arms={k:v/AXES for k,v in rig.arms.items()})
    sheet,weights = cutting.bind(form,outer)
    sheet.v *= AXES
    # Fit the individual bust, stomach and hip depth observed on this model.
    x,y,z = sheet.v.T
    front = ramp(-.046,.12,z)
    torso = ramp(.23,.135,abs(x))*ramp(1.386,1.25,y)
    width = ramp(1.34,1.12,y)*ramp(.85,.982,y)
    edge = sheet.hoops[0]['start']
    x[:edge] *= (1+.084*width)[:edge]
    z[:edge] += (torso*(.023*front-.009*(1-front)))[:edge]
    if outer:
        # The cardigan falls below the pockets. Two narrow facing ribs turn
        # towards the brushed shell, with no zip fastening or windbreaker band.
        for row,ids in sheet.grid.items():
            group = sheet.v[ids]
            low = ramp(12,2,row)
            theta = np.linspace(0,2*np.pi,len(ids))
            group[:,1] -= low*(.012+.005*np.cos(theta*2+.83))
            group[:,0] *= 1+.032*low
            group[:,2] += (.022*low-.053*ramp(8,3,row))*np.cos(theta)
            group[:,2] += .003*np.cos(theta*9+row*.33)*low
            group[[0,-1],2] += .0045
            sheet.v[ids] = group
        weights = shorten(sheet,weights,SLEEVE)
        for item in sheet.hoops:
            ids = item['start']+np.arange(32*SLEEVE).reshape(-1,32)
            for j in range(8,SLEEVE):
                v = sheet.v[ids[j]]
                radius = np.interp(j,[8,9,10,11,12,13,14,15],[.979,1.003,.981,1.037,1.012,.965,.948,.823])
                sheet.v[ids[j]] += (v-v.mean(0))*(radius-1)
    return sheet,weights


def collision(rig,tee,w):
    # The cast's six closed throat rings follow Suki's shorter neck and low bun.
    all_bodies=[]
    phi=np.arange(40)*2*np.pi/40
    for j in range(FPS*SECONDS):
        transforms=rig.sample(j/FPS)
        pts=skin(tee.v,w,transforms)
        cap=[pts[rim].mean(0) for rim in tee.rims]
        throat=[]
        for i,(h,r,lo,hi) in enumerate(THROAT):
            p=np.stack([r*np.sin(phi),np.full_like(phi,h),(hi+lo)/2+(hi-lo)*.5*np.cos(phi)],1)*AXES
            head=ramp(1.45,1.513,h+.017*np.maximum(0,np.cos(phi)))[:,None]
            def offset(key):
                m=transforms[rig.id[key]]
                return p@m[:3,:3].T+m[:3,3]
            q=offset('Neck')*(1-head)+offset('Head')*head
            if not i: q+=.30*(pts[tee.rims[1]]-q)
            throat.append(q)
        cap[1]=throat[-1].mean(0)
        all_bodies.append(np.vstack([pts,*cap,*throat]))
    return np.array(all_bodies),closed(tee)


def encode(track):
    rest=track[0].astype('f')
    delta=np.rint((track-rest)*UNITS)
    assert np.max(abs(delta))<32767
    return rest,delta.astype('<i2')


def run():
    CACHE.mkdir(exist_ok=True)
    rig=Suki()
    coat,_=pattern(rig,True)
    shirt,w=pattern(rig,False)
    body,faces=collision(rig,shirt,w)
    checker=Contacts()
    adapter['check_body'](body[0],faces)
    for idx in [0,24,42,55,78,96,113]:
        pairs=checker.pairs(body[idx],faces,body[idx],faces,True)
        print('Body',idx,pairs.sum(),body[idx][faces[pairs>0]].mean((0,1)).round(3) if pairs.any() else '')
    for q,f in [(coat.v,coat.f),(body[0],faces)]:
        for gap in [1.e-6,.002]:
            hit=checker.pairs(coat.v,coat.f,q,f,q is coat.v,eps=gap)
            print('Coat',q is coat.v,gap,hit.sum())
            if hit.any():
                pts=coat.v[coat.f[hit>0]].mean(1)
                print(np.where(hit)[0][[0,-1]],np.round([pts.min(0),pts.max(0)],3))
    spec=profile('Suki / aubergine rib',coat,coat.hoops,density=.295,nativeBend=.015,skinFriction=.42)
    if '--solve' not in sys.argv:return
    if '--finish' not in sys.argv and '--verify' not in sys.argv:
        raw=bake(coat,body,faces,FPS,spec)
        np.save(CACHE/'loose.npy',raw)
    if '--verify' not in sys.argv:
        drape=finish(coat,body,faces,np.load(CACHE/'loose.npy'),spec)
        drape[-13:]+=ramp(0,12,np.arange(13))[:,None,None]*(drape[0]-drape[-13:])
        drape[-15:]=finish(coat,body[-15:],faces,drape[-15:],spec)
        np.save(CACHE/'drape.npy',drape)
    first,q=encode(np.load(CACHE/'drape.npy'))
    shown=(first+q/UNITS).astype('f')
    result=verify(coat,np.concatenate([body,body[:1]]),faces,np.concatenate([shown,shown[:1]]))
    print(result)
    (CACHE/'verification.json').write_text(json.dumps(result,indent=2)+'\n')


if __name__=='__main__':
    from unittest.mock import patch
    compile_native = native['compile_lib']
    def on_one_thread(tmp,name,defines=()):
        switches = ['-include',str(CACHE.parent/'serial.hpp')] if name in ('project','broaden') else []
        return compile_native(tmp,name,[*defines,*switches])
    with patch.dict(native,compile_lib=on_one_thread), patch.dict(native['simulate'].__globals__,compile_lib=on_one_thread):
        run()
