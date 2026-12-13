"""Finish the native sleeve rolls, nape, and jersey fronts in material space."""
from pathlib import Path
from package import ASSET,HERE,GLB
from record import yoke
from rig import ramp
from cloth_fit import edges,targets_for
import json,numpy as np

def smooth(p,f,w,times):
    e=edges(f)
    a,b=np.vstack([e,e[:,::-1]]).T
    count=np.maximum(1,np.bincount(a))[:,None]
    for _ in range(times):
        mean=np.stack([np.bincount(a,weights=p[b,i]) for i in range(3)],1)/count
        p+=(mean-p)*w[:,None]
    return p

def conform(q,weight,release,cuff=False):
    from review import C,pointer,tempfile,subprocess
    constraints=GLB(ASSET/'player.glb').mesh(0)
    f=constraints['tri']
    relevant=(constraints['POSITION'][:,1]>1.385)&(constraints['POSITION'][:,1]<1.605)
    if cuff:
        relevant=(constraints['POSITION'][:,1]<1.084)&(np.abs(constraints['POSITION'][:,0])>.34)
    f=f[relevant[f].any(1)]
    ids,indices=np.unique(f,return_inverse=True)
    indices=indices.reshape(-1,3).astype('i')
    mesh={key:constraints[key][ids] for key in ('POSITION','WEIGHTS_0','JOINTS_0')}
    take=[sample for clip in json.load(open(HERE/'clips.json')).values() for sample in clip['frames']]
    with tempfile.TemporaryDirectory() as folder:
        lib=Path(folder)/'projection.dylib'
        subprocess.run(['clang++','-std=c++20','-O3','-dynamiclib',str(HERE/'drape_contact.cpp'),'-o',str(lib)],check=True)
        fn=C.CDLL(str(lib)).project_neck;fn.restype=None
        for i,frame in enumerate(q):
            body=np.ascontiguousarray(targets_for(mesh,take[i:i+1])[0],'d')
            fn(len(frame),pointer(frame),len(body),pointer(body),len(indices),pointer(indices),pointer(weight),pointer(release))

def finish_tee(mesh,poses):
    # Reduce annular wrinkles using vertical material neighbours, retaining
    # asymmetric folds. Do not smooth across the underarm seam.
    q=poses.copy()
    X,Y,Z=mesh['POSITION'].T
    grid=yoke(48)
    rows=grid[:15].reshape(-1)
    torso=q[:,rows].reshape(len(q),15,48,3)
    for _ in range(4):
        torso[:,1:-1]=.54*torso[:,1:-1]+.23*(torso[:,2:]+torso[:,:-2])
    q[:,rows]=torso.reshape(len(q),-1,3)
    # A short ribbed crew neck should lie over the shoulder. Limit the
    # roll below the jaw, preserving a small outward fold and hem.
    nape=ramp(1.48,1.565,Y)*ramp(-.02,-.085,Z)
    q[:,:,1]-=.008*nape[None]
    mask=np.zeros(len(X))
    mask[:1326]=.33*ramp(1.05,1.47,Y[:1326])
    for p in q:smooth(p,mesh['tri'],mask,3)
    strength=np.zeros(len(X));strength[:1326]=ramp(1.385,1.438,Y[:1326])
    conform(q,strength,nape.astype('d')*.83)
    return q

def finish_coat(mesh,poses):
    q=poses.copy()
    for start in (1357,2317):
        sleeve=q[:,start:start+24*40].reshape(len(q),24,40,3)
        centers=sleeve.mean(2)
        tangent=centers[:,23]-centers[:,18]
        tangent/=np.linalg.norm(tangent,axis=1)[:,None]
        # Cut the cuff a little longer over the wrist and let it roll toward
        # the sleeve's own axis at the end instead of kicking up at an edge.
        along=ramp(15,23,np.arange(24))
        offset=centers[:,23,None]+.007*tangent[:,None]-sleeve[:,23]
        component=(offset*tangent[:,None]).sum(2)
        hem=.007+.18*(component-.007)
        sleeve+=along[None,:,None,None]*hem[:,None,:,None]*tangent[:,None,None,:]
    # Broaden tight elbow hinges, without flattening longitudinal seams.
    row=np.tile(np.repeat(np.arange(24),40),2)
    amount=np.zeros(len(mesh['POSITION']))
    amount[1357:]=.37*ramp(20,17,row)*ramp(5,10,row)
    for p in q:smooth(p,mesh['tri'],amount,3)
    wrist=np.zeros(len(amount))
    wrist[1357:]=ramp(15,19,row)
    conform(q,wrist,np.zeros(len(amount)),True)
    return q

if __name__=='__main__':
    import sys
    cache=Path(sys.argv[1])
    g=GLB(ASSET/'player.glb')
    for i,key,fn in [(1,'tee-sim',finish_tee),(2,'sim',finish_coat)]:
        if len(sys.argv)>2 and sys.argv[2]!=key:continue
        poses=np.load(cache/('corrected-'+key+'.npy'))
        np.save(cache/('tailored-'+key+'.npy'),fn(g.mesh(i),poses))
