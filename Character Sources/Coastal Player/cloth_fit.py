"""Offline post-skin strain correction using the native Fabric Lab equations."""
from review import HERE,GLB,ASSET,Review,C,pointer
from collisions import Contacts
from pathlib import Path
import json, numpy as np, tempfile,subprocess

def edges(f):
    points=f[:,[0,1,1,2,2,0]].reshape(-1,2)
    return np.ascontiguousarray(np.unique(np.sort(points,axis=1),axis=0),'i')
def ratios(rest,q,e):
    return np.linalg.norm(q[:,e[:,1]]-q[:,e[:,0]],axis=-1)/np.linalg.norm(rest[e[:,1]]-rest[e[:,0]],axis=-1)
def solver():
    with tempfile.TemporaryDirectory() as tmp:
        lib=Path(tmp)/'fit.dylib'
        subprocess.run(['clang++','-std=c++20','-O3','-ffast-math','-dynamiclib',str(HERE/'cloth_fit.cpp'),'-o',str(lib)],check=True)
        fn=C.CDLL(str(lib)).fit
        fn.restype=None
        return fn
def solve(fn,rest,f,q,iterations=144,strength=.012,cap=1.045,targets=None,pull=None,body=None,skin=None):
    v=np.ascontiguousarray(rest,'d')
    f=np.ascontiguousarray(f,'i')
    e=edges(f)
    x=np.array(q,dtype='d',order='C',copy=True)
    targets=np.ascontiguousarray(q if targets is None else targets,'d')
    pull=np.zeros(len(v)) if pull is None else np.ascontiguousarray(pull,'d')
    assert targets.shape==x.shape and pull.shape==(len(v),)
    fn(len(v),pointer(v),len(f),pointer(f),len(e),pointer(e),len(x),pointer(x),pointer(targets),pointer(pull),len(body[0]),pointer(body),len(skin),pointer(skin),iterations,C.c_double(strength),C.c_double(cap))
    return x


def targets_for(mesh,seq):
    v,j,w=mesh['POSITION'],mesh['JOINTS_0'],mesh['WEIGHTS_0']
    out=[]
    for frame in seq:
        mat=np.array(frame).reshape(-1,4,4).transpose(0,2,1)
        blend=sum(mat[j[:,i],:3]*w[:,i,None,None] for i in range(4))
        out.append(np.einsum('ijk,ik->ij',blend[:,:,:3],v)+blend[:,:,3])
    return np.array(out)

def refine(cache,only=None):
    import json
    from rig import ramp
    seq=[frame for name,take in json.loads((HERE/'clips.json').read_text()).items() for frame in take['frames']]
    src=GLB(ASSET/'player.glb')
    fn=solver()
    for name,i in [('tee-sim',1),('sim',2)]:
        if only and name!=only:continue
        m=src.mesh(i);rest,f=m['POSITION'],m['tri'];e=edges(f)
        x=np.load(cache/(name+'.npy'))
        targets=targets_for(m,seq)
        X,Y,Z=rest.T
        chest=np.array(seq).reshape(-1,81,4,4).transpose(0,1,3,2)[:,4,:3]
        upper=np.einsum('hjk,ik->hij',chest[:,:,:3],rest)+chest[:,None,:,3]
        influence=ramp(1.35,1.482,Y)*ramp(.194,.117,abs(X))
        influence[(1357 if i==2 else 1326):]=0
        facing=ramp(.179,.025,abs(X))*ramp(.015,.084,Z)
        neck=ramp(1.37,1.525,Y)*ramp(.187,.10,abs(X))
        base=ramp(1.182,.934,Y)*ramp(.26,.22,abs(X))
        pull=.295*neck+.135*facing+.1*base
        targets+=.64*(upper-targets)*influence[None,:,None]
        targets[:,:,2]-=.013*neck*ramp(-.075,-.134,Z)
        if i==2:targets[:,:,2]+=.009*facing
        # The narrower jersey has less room than the coat. Keep its actual
        # bicep and shoulder contacts, and tailor only its waist region.
        if i==1:
            pull=.12*base
            influence*=0
        else:
            targets[:,:,1]+=neck*ramp(-.03,-.10,Z)*.012
            targets[:,:,2]-=.004*neck*ramp(-.03,-.10,Z)
            targets[:,:,2]+=.012*base*ramp(.024,.135,Z)
        x=x+(targets-x)*influence[None,:,None]
        pull[(1357 if i==2 else 1326):]=0
        # Feed visible distal arm and wrist triangles into the finishing
        # projection. These are the actual high-resolution rendering vertices.
        body=src.mesh(0)
        cutoff=31 if i==2 else 29
        active=np.concatenate([body['tri'].ravel()[j:j+k] for bits,j,k in src.data['nodes'][82]['extras']['zones'] if not bits&cutoff]).reshape(-1,3)
        pts=body['POSITION']
        use=(pts[:,1]>.868)&(pts[:,1]<1.18)&(abs(pts[:,0])>.304)
        active=active[use[active].any(1)]
        ids,inv=np.unique(active,return_inverse=True)
        surf={key:body[key][ids] for key in ('POSITION','JOINTS_0','WEIGHTS_0')}
        skin=inv.reshape(-1,3).astype('i')
        framesB=np.ascontiguousarray(targets_for(surf,seq),'d')
        result=solve(fn,rest,f,x,192,.007,1.042,targets,pull,framesB,skin)
        if i==1:
            blend=ramp(.956,1.319,Y)
            result+=(x-result)*(.93*blend[None,:,None])
        del framesB
        r=ratios(rest,result,e)
        print(name,'max',np.max(r),'P99',np.percentile(r,99),'over 150',(r>1.5).sum(),flush=True)
        np.save(cache/('corrected-'+name+'.npy'),result)
if __name__=='__main__':
    import sys
    refine(Path(sys.argv[1]),*sys.argv[2:])
