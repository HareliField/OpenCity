"""Bake the entire performance through the Field Jacket native solver on a proxy."""
from package import *
from review import C,pointer
import subprocess,sys,time,tempfile
from pathlib import Path
from cloth_fit import edges,ratios

def bake(cache,detail=7,iters=42):
    data=np.load(cache/'body-proxy.npz')
    bind,f,j,w=(data[key] for key in ['v','f','j','w'])
    g=GLB(ASSET/'player.glb')
    shirt='--shirt' in sys.argv
    jacket=g.mesh(1 if shirt else 2)
    if shirt:jacket['POSITION']=np.load(cache/'jersey.npy')
    rest=np.ascontiguousarray(jacket['POSITION'][:,[0,2,1]]*[1,-1,1]-[0,0,.91],'d')
    cf=np.ascontiguousarray(jacket['tri'],'i')
    f=np.ascontiguousarray(f,'i')
    phases=json.loads((HERE/'clips.json').read_text())
    body=[]
    for name,clip in phases.items():
        for raw in clip['frames']:
            m=np.array(raw).reshape(-1,4,4).transpose(0,2,1)
            matrix=sum(m[j[:,k],:3]*w[:,k,None,None] for k in range(4))
            body.append(np.einsum('ijk,ik->ij',matrix[:,:,:3],bind)+matrix[:,:,3])
    prep=.5-.5*np.cos(np.pi*np.arange(23)/23)
    intro=bind[None]+prep[:,None,None]*(body[0]-bind)[None]
    b=np.ascontiguousarray(np.concatenate((np.repeat(bind[None],12,axis=0),intro,np.stack(body)))[:,:,[0,2,1]]*[1,-1,1]-[0,0,.91],'d')
    opposites={}
    for a,h,c in cf:
        for x,y,z in [(a,h,c),(h,c,a),(c,a,h)]:
            opposites.setdefault(tuple(sorted((x,y))),[]).append(z)
    e=np.array(sorted(opposites),'i')
    bends=np.array([v for v in opposites.values() if len(v)==2],'i')
    rings=np.array([(start+k*40,40,int(1000*min(1,k/6))) for start in ((1326,1686) if shirt else (1357,2317)) for k in range(9 if shirt else 24)],'i')
    frames=len(b)
    out=np.empty((frames,len(rest),3),'d')
    with tempfile.TemporaryDirectory() as tmp:
        lib=Path(tmp)/'sim.dylib'
        flags=['-DFABRIC_GENERIC=1','-DFABRIC_PAIRS=0','-DFABRIC_MASS=.34','-DFABRIC_DRAG=1.14','-DFABRIC_BEND=.019','-DFABRIC_SKIN=.32','-DFABRIC_SELF=.36','-DFABRIC_TRANSPORT=19']
        if shirt:
            flags[2]='-DFABRIC_MASS=.19'
            flags[4]='-DFABRIC_BEND=.010'
        path=STUDY/'Field Jacket/solver/physics.cpp'
        # Compile an adaptive frame schedule in the temporary build directory.
        # The physical duration of each input frame stays fixed. The original
        # Lab library and checked-in solver source remain unchanged.
        if '--adaptive' in sys.argv:
            text=path.read_text()
            loop='for (int frame = 0; frame < frames; frame++) {'
            assert text.count(loop)==1
            text=text.replace(loop,"""
            const double frameTime=dt*sub;
            const int ordinary=sub;
            for(int frame=0;frame<frames;frame++){
                const int key=frame-35;
                sub=(key>=105 && key<128) ? 32 : ordinary;
                dt=frameTime/sub;
                dtScale=270.*dt*270.*dt;
            """)
            path=Path(tmp)/'adaptive.cpp'
            path.write_text(text)
        subprocess.run(['clang++' ,'-std=c++20','-O3','-ffast-math',*flags,'-dynamiclib',str(path),'-o',str(lib)],check=True)
        fn=C.CDLL(str(lib)).run
        fn.restype=None
        print('Solving',frames,detail,iters,time.ctime(),flush=True)
        fn(len(rest),pointer(rest),len(cf),pointer(cf),len(bind),pointer(b),len(f),pointer(f),len(e),pointer(e),len(bends),pointer(bends),frames,detail,iters,C.c_double(1/(24*detail)),pointer(out),len(rings),pointer(rings),C.c_void_p(),C.c_void_p(),C.c_void_p())
    q=np.ascontiguousarray(out[35:,:,[0,2,1]]*[1,1,-1]+[0,.91,0])
    assert np.isfinite(q).all()
    np.save(cache/('tee-sim.npy' if shirt else 'sim.npy'),q)
    print('Completed',time.ctime(),flush=True)
    for name,clip in phases.items():
        chunk=q[:len(clip['frames'])]
        q=q[len(chunk):]
        ratios0=ratios(jacket['POSITION'],chunk,e)
        print(name,np.percentile(ratios0,[0,95,99,100]))
if __name__=='__main__':bake(Path(sys.argv[1]),*map(int,[a for a in sys.argv[2:] if not a.startswith('--')]))
