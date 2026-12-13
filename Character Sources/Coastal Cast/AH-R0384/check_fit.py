"""Check the actual delivered cache and the shopper interruptions from the VM."""
import hashlib
import json
import struct
import sys

import numpy as np

from performance import ROOT, OUT, CACHE, FPS, SECONDS, OFFER, SIDES, WIDTH, THICKNESS, TABLE, Ivy
from cast import GLB
from cutting import bind, bodies, closed
from swatches import jacket_uv
from fabric import verify, adapter
from review_ivy import View
from collisions import Contacts


def check_sheet():
    g = GLB(OUT/'ivy.glb')
    jacket = next(node for node in g.data['nodes'] if node['name']=='Windbreaker')
    ctl = jacket['extras']
    raw = (OUT/'nylon.bin').read_bytes()
    digest = hashlib.sha256(raw[4:]).digest()
    assert struct.unpack_from('<I',raw)[0] == int.from_bytes(digest[:4],'little') == ctl['revision']
    rig = Ivy()
    assert len(ctl['track'])==FPS*SECONDS
    for j,frame in enumerate(ctl['track']):
        pose,translation = rig.controls(j/FPS)
        expected = np.array([translation,*[pose[k] for k in ctl['bones']]]).ravel()
        assert np.allclose(frame,expected,atol=6.e-8)
    knitted,w = bind(rig,False)
    nylon,_ = bind(rig,True)
    inner = bodies(rig,knitted,w)
    tri = closed(knitted)
    adapter['check_body'](inner[0],tri)
    m = g.mesh(jacket['mesh'])
    steps = np.frombuffer(raw,'<i2',offset=4).reshape(len(ctl['track']),-1,3)
    q = (m['POSITION'][None]+steps/ctl['units']).astype('f')
    ids,faces,uv = jacket_uv(nylon)
    assert np.array_equal(ids[faces],nylon.f)
    assert np.array_equal(q[:,ids],q[:,:len(ids)])
    assert np.array_equal(faces,m['tri'][:len(faces)])
    assert np.max(abs(m['TEXCOORD_0'][:len(ids)]-uv*[1,1024/1152]))<1.e-6
    u,v,w = uv[faces].transpose(1,0,2)
    areas = (u[:,0]-v[:,0])*(w[:,1]-v[:,1])-(u[:,1]-v[:,1])*(w[:,0]-v[:,0])
    verified = verify(nylon,np.concatenate([inner,inner[:1]]),tri,
                      np.concatenate([q,q[:1]])[:,:len(nylon.v)])
    verified.update(glb=g.sha, cache=hashlib.sha256(raw).hexdigest(),
                    seamCopies=len(ids)-len(nylon.v), degenerateUV=int((abs(areas)<1.e-12).sum()),
                    firstLastMM=float(np.linalg.norm(q[0]-q[-1],axis=1).max()*1000))
    assert not verified['degenerateUV'] and verified['passed']
    (ROOT/'delivery.json').write_text(json.dumps(verified,indent=2)+'\n')
    print(verified,flush=True)


def intersections():
    view = View()
    contacts = Contacts()
    config = {
        'RoseTee':['Ivy','LandingLight'],
        'Windbreaker':['Ivy','RoseTee','LandingLight','Jeans'],
        'Jeans':['RoseTee','Shoes','Socks'],
        'LandingLight':['Ivy']
    }
    pairs = {a+' / '+b:(a,b) for a in config for b in config[a]}
    stats = {name:dict(poses=0,peak=0) for name in pairs}
    crossed = []
    samples = 0
    cuff = []
    shape,_ = bind(Ivy(),True)
    highest,lowest = np.full(3,-2.),np.full(3,2.)
    min_shelf = {}
    patches = {}
    for name in ['Ivy','Socks','Jeans','Shoes','LandingLight','RoseTee','Windbreaker']:
        p = view.mesh[name]['POSITION']
        f = view.parts[name]['f']
        if name=='Ivy':
            # The upper body is scanned at high density. Restrict the moving
            # test to head/hand triangles that might enter the coat's AABB.
            f = f[(p[f,1].min(1)<1.568)]
        patches[name]=f
    for nrecord in [0,1]:
        if nrecord:
            view.tracks = json.loads((CACHE/'take-interrupt.json').read_text())
            view.cloth = np.memmap(CACHE/'take-interrupt.bin',mode='r',dtype='f',shape=view.cloth.shape)
        for i in (range(35,125) if nrecord else range(len(view.tracks))):
            pose = view.pose(i)
            samples+=1
            for name,(a,b) in pairs.items():
                if a=='Jeans' and b in ['Shoes','Socks'] and samples>1:continue
                v,u = pose[a][0],pose[b][0]
                f,g = patches[a],patches[b]
                # Cull disjoint triangles using current pose extents. Always keep
                # both sides of the same pair for the final native test.
                g = g[np.all((u[g].max(1)>=v.min(0))&(u[g].min(1)<=v.max(0)),axis=1)]
                if not len(g):continue
                hit = contacts.pairs(v,f,u,np.ascontiguousarray(g,'i'))
                if hit.any():
                    stats[name]['poses']+=1
                    stats[name]['peak']=max(int(hit.sum()),stats[name]['peak'])
                    c = v[f[hit>0]].mean(1)
                    crossed.append([name,nrecord,i,*c.min(0),*c.max(0)])
            for name,(v,_) in pose.items():
                highest = np.maximum(highest,v.max(0))
                lowest = np.minimum(lowest,v.min(0))
                near = v[v[:,2]>.26]
                if len(near):
                    min_shelf[name] = min(min_shelf.get(name,2.),float(near[:,1].min()-TABLE))
            # Measure each actual cuff centre with respect to the record wrist.
            actor = np.asarray(view.tracks[i]['matrices']).reshape(-1,4,4).transpose(0,2,1)
            record = actor[1]
            from performance import wrist
            cuff.append([np.linalg.norm(pose['Windbreaker'][0][rim].mean(0)-
                         (record[:3,:3]@(OFFER+wrist(s))+record[:3,3]))
                         for (s,label),rim in zip(SIDES,shape.rims[2:])])
    counts={name:len(m['tri']) for name,m in view.mesh.items()}
    report = dict(samples=samples,meshTriangles=counts,triangles=sum(counts.values()),
                  runtimeBytes=sum((OUT/file).stat().st_size for file in ['ivy.glb','nylon.bin']),
                  bounds=np.round([lowest,highest],6).tolist(),contacts=stats,
                  cuffWristMM=np.percentile(np.array(cuff)*1000,[0,50,100],axis=0).round(2).tolist(),
                  minCounterClearanceMM={k:round(v*1000,4) for k,v in min_shelf.items()})
    (CACHE/'hits.json').write_text(json.dumps(crossed,default=float))
    (ROOT/'audit.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report)


if __name__=='__main__':
    if '--poses' not in sys.argv: check_sheet()
    if '--sheet' not in sys.argv: intersections()
