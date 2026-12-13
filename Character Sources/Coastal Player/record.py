"""Write the native fabric samples in actor coordinates, 1/16 mm units."""
from package import *
import sys
from tailoring import attachment,attached_positions

GARMENTS=('Field','Crew','Collar')
def encode(cloth,path,glb):
    seq=json.loads((HERE/'clips.json').read_text())
    result={'version':1,'units':16000,'assetBytes':(ASSET/'player.glb').stat().st_size,'sha256':glb.sha,'clips':{},'parts':{}}
    frame=0
    for name,m in seq.items():
        count=len(m['frames']);result['clips'][name]=[frame,count]
        frame+=count
    cursor=0
    buffers=[]
    for name,q in cloth.items():
        assert q.shape[0]==frame and np.isfinite(q).all()
        assert abs(q).max()<2.047
        result['parts'][name]=[cursor,q.shape[1]]
        data=np.rint(q*16000).astype('<i2')
        buffers.append(data.tobytes())
        cursor+=data.size
    meta=json.dumps(result,separators=(',',':')).encode()
    meta+=b' '*(-len(meta)%4)
    with path.open('wb') as out:
        out.write(struct.pack('<I',len(meta)));out.write(meta)
        for b in buffers:out.write(b)

def decode(path):
    with path.open('rb') as data:
        n=struct.unpack('<I',data.read(4))[0]
        meta=json.loads(data.read(n))
        buf=np.frombuffer(data.read(),'<i2')
    count=sum(clip[1] for clip in meta['clips'].values())
    parts={key:buf[start:start+3*count*size].reshape(count,size,3) for key,(start,size) in meta['parts'].items()}
    return meta,parts

def yoke(n):
    idx=np.full((31,n),-1,int)
    use=np.ones_like(idx,bool)
    use[15:24,8:17]=False;use[15:24,32:41]=False
    idx[use]=np.arange(use.sum())
    return idx

def local_limit(clip,rest,faces,cap,iterations):
    from cloth_fit import edges
    from review import C,pointer
    import tempfile,subprocess
    data=np.ascontiguousarray(clip,'d')
    rest=np.ascontiguousarray(rest,'d')
    e=edges(faces)
    with tempfile.TemporaryDirectory() as tmp:
        lib=Path(tmp)/'fit.dylib'
        subprocess.run(['clang++','-std=c++20','-O3','-ffast-math','-dynamiclib',str(HERE/'cloth_fit.cpp'),'-o',str(lib)],check=True)
        fn=C.CDLL(str(lib)).soften
        fn.restype=None
        fn(len(rest),pointer(data),len(e),pointer(e),pointer(rest),len(data),C.c_double(cap),iterations)
    return data

def assemble(cache,coatname='sim.npy',shirtname='tee-sim.npy',dest=ASSET/'fabric.bin'):
    glb=GLB(ASSET/'player.glb')
    f=glb.mesh(2)['tri']
    q=np.load(cache/coatname)
    p=np.load(cache/shirtname)
    q=local_limit(q,glb.mesh(2)['POSITION'],f,1.22,8)
    p=local_limit(p,glb.mesh(1)['POSITION'],glb.mesh(1)['tri'],1.17,16)
    basis=attachment()
    lapels=np.array([attached_positions(v,f,basis) for v in q])
    trim=glb.mesh(3)
    lapels=local_limit(lapels,trim['POSITION'],trim['tri'],1.20,10)
    lining=p.copy()
    # On the worn garment the under-shirt front is fitted to the torso.
    # Roll the side sections inward underneath the open plackets.
    from cloth_fit import targets_for
    from rig import ramp
    seq=[frame for t in json.loads((HERE/'clips.json').read_text()).values() for frame in t['frames']]
    shirt=glb.mesh(1)
    x,y,z=shirt['POSITION'].T
    targets=targets_for(shirt,seq)
    offset=.018*ramp(1.48,1.28,y)*ramp(.924,1.028,y)+.043*ramp(.018,.105,abs(x))*ramp(.928,1.012,y)
    targets[:,:,2]-=offset*ramp(-.015,.074,z)
    mask=yoke(48)[:,np.arange(-5,6)].ravel()
    lining[:,mask]=targets[:,mask]
    cut=glb.data['nodes'][83]['extras']['zones'][0][2]//3
    lining=local_limit(lining,shirt['POSITION'],shirt['tri'][:cut],1.21,24)
    encode(dict(Field=q,Crew=p,Collar=lapels,Lining=lining),dest,glb)

if __name__=='__main__':assemble(Path(sys.argv[1]),*sys.argv[2:])
