"""Re-open locally trapped folds. Contacts are detected before deformation.
Material-space support fades across neighbouring vertices and times.
"""
from cloth_fit import edges,targets_for
from collisions import Contacts
from record import decode,encode,local_limit,attached_positions,attachment
from package import ASSET,HERE,GLB
import numpy as np,json,sys
from pathlib import Path

def envelope(mask,faces,rings=3,fade=.65):
    e=edges(faces)
    a,b=np.vstack([e,e[:,::-1]]).T
    region=mask.copy()
    for i in np.flatnonzero(mask.any(1)):
        for j in range(rings):
            np.maximum.at(region[i],a,region[i,b]*fade)
    for shift,mult in [(1,.54),(2,.14)]:
        region[shift:]=np.maximum(region[shift:],region[:-shift]*mult)
        region[:-shift]=np.maximum(region[:-shift],region[shift:]*mult)
    return region

def folded(c,q,f):
    mask=np.zeros(q.shape[:2])
    for i,p in enumerate(q):
        pairs=c.pairs(p,f,p,f,True)
        mask[i,f[pairs>0]]=1
        if not i:continue
        unresolved=c.sweep(q[i-1],p,f,q[i-1],p,f,True)
        if unresolved[1] and not pairs.any():
            for t in [.125,.25,.375,.5,.625,.75,.875]:
                x=q[i-1]*(1-t)+p*t
                hits=c.pairs(x,f,x,f,True)
                if hits.any():
                    mask[i-1:i+1,f[hits>0]]=1
    region=envelope(mask,f)
    e=edges(f)
    a,b=np.vstack([e,e[:,::-1]]).T
    count=np.bincount(a)[:,None]
    for i in np.flatnonzero(region.any(1)):
        p=q[i]
        for j in range(2):
            mean=np.stack([np.bincount(a,weights=p[b,k]) for k in range(3)],1)/count
            p+=.66*region[i,:,None]*(mean-p)

def separate(c,outer,f,other,g,target,f2,sign,mm):
    mask=np.zeros(target.shape[:2])
    for i,(p,q) in enumerate(zip(outer,other)):
        hits=c.pairs(p,f,q,g)
        mask[i,f[hits>0]]=1
    region=envelope(mask,f2,5,.78)
    target[:,:,2]+=sign*(mm*.001)*region

def relax(src,dest):
    meta,tracks=decode(src)
    glb=GLB(ASSET/'player.glb')
    assert meta['sha256']==glb.sha
    frames=[f for t in json.loads((HERE/'clips.json').read_text()).values() for f in t['frames']]
    data={k:a.astype(float)/meta['units'] for k,a in tracks.items()}
    q=data['Field'];s=data['Lining'];tee=glb.mesh(1);coat=glb.mesh(2)
    f=coat['tri']
    def cut(i):
        return glb.mesh(i)['tri'][:glb.data['nodes'][82+i]['extras']['zones'][0][2]//3]
    check=Contacts()
    folded(check,q,f)
    pants=targets_for(glb.mesh(4),frames)
    # On a raised thigh the outer surface normal is nearly vertical. Lift
    # the complete affected hem quadrant rather than pushing it forwards.
    from rig import ramp
    X,Y,Z=coat['POSITION'].T
    for side in (-1,1):
        mask=np.array([np.any((check.pairs(p,f,trouser,cut(4))>0)&(X[f].mean(1)*side>0)) for p,trouser in zip(q,pants)],float)
        influence=ramp(1.064,.913,Y)*ramp(.027,.083,Z)*ramp(-.07,.043,side*X)
        influence[1357:]=0
        for j in [1,2]:
            mask[j:]=np.maximum(mask[j:],mask[:-j]*(.56 if j==1 else .17))
            mask[:-j]=np.maximum(mask[:-j],mask[j:]*(.56 if j==1 else .17))
        q[:,:,1]+=.018*mask[:,None]*influence
    separate(check,s,cut(1),q,f,s,cut(1),-1,11)
    data['Field']=local_limit(q,coat['POSITION'],f,1.197,18)
    data['Lining']=local_limit(s,tee['POSITION'],cut(1),1.205,19)
    basis=attachment()
    collar=np.array([attached_positions(x,f,basis) for x in data['Field']])
    trim=glb.mesh(3)
    data['Collar']=local_limit(collar,trim['POSITION'],trim['tri'],1.20,10)
    encode(data,dest,glb)
if __name__=='__main__':relax(Path(sys.argv[1]),ASSET/'fabric.bin')
