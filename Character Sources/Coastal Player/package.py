"""Build a standalone skinned GLB, preserving the source's per-corner UVs."""
from pathlib import Path
import json,struct,hashlib,io
import numpy as np
from PIL import Image

HERE=Path(__file__).resolve().parent
GAME=HERE.parents[1]/'commonstreet'
ASSET=GAME/'assets/residents/coastal-player'
STUDY=HERE.parent/'Character Build Test'
DT={5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4'}
SIZE={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}

def rotation(q):
    x,y,z,w=q
    return np.eye(3)+2*np.array([[-y*y-z*z,x*y-w*z,x*z+w*y],
        [x*y+w*z,-x*x-z*z,y*z-x*w],[x*z-w*y,y*z+x*w,-x*x-y*y]])

def transform(node):
    if 'matrix' in node: return np.array(node['matrix']).reshape(4,4).T
    M=np.eye(4)
    M[:3,:3]=rotation(node.get('rotation',[0,0,0,1]))*node.get('scale',[1,1,1])
    M[:3,3]=node.get('translation',[0,0,0])
    return M

class GLB:
    def __init__(self,path):
        b=path.read_bytes()
        tag,v,total,n,t=struct.unpack_from('<4s4I',b)
        assert tag==b'glTF' and v==2 and total==len(b)
        self.data=json.loads(b[20:20+n])
        self.buf=memoryview(b)[28+n:]
        self.sha=hashlib.sha256(b).hexdigest()
    def view(self,index):
        a=self.data['bufferViews'][index]
        off=a.get('byteOffset',0)
        return self.buf[off:off+a['byteLength']]
    def read(self,index):
        a=self.data['accessors'][index]
        count=SIZE[a['type']]
        view=self.data['bufferViews'][a['bufferView']]
        dt=np.dtype(DT[a['componentType']])
        st=view.get('byteStride',count*dt.itemsize)
        return np.ndarray((a['count'],count),dt,self.view(a['bufferView']),a.get('byteOffset',0),strides=(st,dt.itemsize))
    def mesh(self,index=0):
        p=self.data['meshes'][index]['primitives'][0]
        a={k:self.read(i) for k,i in p['attributes'].items()}
        a['tri']=self.read(p['indices']).astype('i').reshape(-1,3)
        return a
    def body(self,flip=False):
        assert len(self.data['meshes'])==1 and len(self.data['meshes'][0]['primitives'])==1
        m=self.mesh()
        def visit(i,mat):
            n=self.data['nodes'][i];M=mat@transform(n)
            if 'mesh' in n:
                m['POSITION']=m['POSITION']@M[:3,:3].T+M[:3,3]
                m['NORMAL']=m['NORMAL']@np.linalg.inv(M[:3,:3])
            for j in n.get('children',[]):visit(j,M)
        for i in self.data['scenes'][0]['nodes']:visit(i,np.eye(4))
        v=m['POSITION'];n=m['NORMAL']
        v*=1.8/np.ptp(v[:,1]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1.e-9)
        v[:,1]+=.024-v[:,1].min()
        # Feet on a 24 mm outsole. Center the body, allowing for outstretched fingers.
        core=v[(v[:,1]>1.05)&(v[:,1]<1.24)&(abs(v[:,0])<.24)]
        v[:,[0,2]]-=((core.max(0)+core.min(0))/2)[[0,2]]
        if flip:v[:,[0,2]]*=-1;n[:,[0,2]]*=-1
        return v,n,m['TEXCOORD_0'],m['tri']

def normals(v,f):
    a,b,c=v[f].transpose(1,0,2)
    fn=np.cross(b-a,c-a)
    out=np.zeros_like(v)
    for j in range(3):np.add.at(out,f[:,j],fn)
    return out/np.maximum(1.e-12,np.linalg.norm(out,axis=1,keepdims=True))

class Export:
    def __init__(self,rig):
        self.buf=bytearray()
        self.data=d=dict(asset={'version':'2.0','generator':'Coastal Player','copyright':'Bip01 hierarchy (c) 2020 Microsoft, MIT. See commonstreet/models/ROCKETBOX-LICENSE.md.'},scene=0,scenes=[{'nodes':[0]}],nodes=rig.nodes,skins=[],meshes=[],bufferViews=[],accessors=[],textures=[],images=[],materials=[])
        inv=self.attr(np.linalg.inv(rig.world[1:]).transpose(0,2,1).reshape(-1,16))
        d['skins']=[dict(joints=list(range(1,len(rig.nodes))),skeleton=1,inverseBindMatrices=inv)]
        self.nodes=rig.nodes.copy()
        d['nodes']=self.nodes
    def view(self,buf):
        self.buf.extend(bytes(-len(self.buf)%4))
        v=dict(buffer=0,byteOffset=len(self.buf),byteLength=len(buf))
        self.buf.extend(buf)
        self.data['bufferViews'].append(v)
        return len(self.data['bufferViews'])-1
    def attr(self,a,dt=5126):
        a=np.asarray(a,dtype=DT[dt])
        if a.ndim==1:a=a[:,None]
        t=next(k for k,v in SIZE.items() if v==a.shape[1])
        rec=dict(bufferView=self.view(a.tobytes()),componentType=dt,count=len(a),type=t)
        if t=='VEC3':rec.update(min=a.min(0).tolist(),max=a.max(0).tolist())
        self.data['accessors'].append(rec)
        return len(self.data['accessors'])-1
    def tex(self,image,size=2048):
        image.thumbnail((size,size),Image.Resampling.LANCZOS)
        buf=io.BytesIO();image.convert('RGB').save(buf,format='JPEG',quality=94,subsampling=0)
        n=len(self.data['images'])
        self.data['images'].append(dict(bufferView=self.view(buf.getvalue()),mimeType='image/jpeg'))
        self.data['textures'].append(dict(source=n))
        return {'index':n}
    def skin(self,source):
        p=source.data['meshes'][0]['primitives'][0]
        mat=source.data['materials'][p['material']]
        def image(a):
            rec=source.data['images'][source.data['textures'][a['index']]['source']]
            return Image.open(io.BytesIO(source.view(rec['bufferView'])))
        pbr=mat['pbrMetallicRoughness']
        out=dict(name='Skin',pbrMetallicRoughness=dict(baseColorTexture=self.tex(image(pbr['baseColorTexture'])),metallicFactor=0,roughnessFactor=.72))
        if 'normalTexture' in mat:out['normalTexture']=dict(**self.tex(image(mat['normalTexture']),1024),scale=.65)
        self.data['materials'].append(out)
        return len(self.data['materials'])-1
    def material(self,name,rgb,rough=.83,tex=None,metal=0):
        pbr=dict(baseColorFactor=[*((np.array(rgb)/255)**2.2).tolist(),1],metallicFactor=metal,roughnessFactor=rough)
        if tex is not None:pbr['baseColorTexture']=tex
        self.data['materials'].append(dict(name=name,pbrMetallicRoughness=pbr,doubleSided=True))
        return len(self.data['materials'])-1
    def mesh(self,name,v,f,w,material,uv=None,n=None,color=None,extra=None):
        i=len(self.data['meshes'])
        j,a=w
        attrs=dict(POSITION=self.attr(v),NORMAL=self.attr(n if n is not None else normals(v,f)),JOINTS_0=self.attr(j-1,5121),WEIGHTS_0=self.attr(a))
        if uv is not None:attrs['TEXCOORD_0']=self.attr(uv)
        if color is not None:attrs['COLOR_0']=self.attr(color)
        prim=dict(attributes=attrs,indices=self.attr(f.ravel(),5123 if len(v)<65536 else 5125),material=material)
        self.data['meshes'].append(dict(name=name,primitives=[prim]))
        self.data['scenes'][0]['nodes'].append(len(self.nodes))
        self.nodes.append(dict(name=name,mesh=i,skin=0,extras=extra or {}))
    def save(self,path):
        self.buf.extend(bytes(-len(self.buf)%4))
        self.data['buffers']=[dict(byteLength=len(self.buf))]
        js=json.dumps(self.data,separators=(',',':'),allow_nan=False).encode()
        js+=b' '*(-len(js)%4)
        with path.open('wb') as out:
            out.write(struct.pack('<4sIII4s',b'glTF',2,len(js)+len(self.buf)+28,len(js),b'JSON'))
            out.write(js);out.write(struct.pack('<I4s',len(self.buf),b'BIN\0'));out.write(self.buf)
