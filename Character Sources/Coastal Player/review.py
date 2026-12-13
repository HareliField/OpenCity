"""Software render sampled THREE bone matrices without a browser or GPU."""
from package import *
import ctypes as C
import tempfile,subprocess,math
from PIL import Image,ImageDraw
import cv2
cv2.setNumThreads(1)
def pointer(a):
    assert a.flags.c_contiguous
    return C.c_void_p(a.ctypes.data)

class Review:
    def __init__(self,active=31,all_surfaces=False,cache=True):
        self.fabric=None
        if cache:
            from record import decode
            self.fabric=decode(ASSET/'fabric.bin')
            self.jacket=bool(active&2)

        with tempfile.TemporaryDirectory() as tmp:
            lib=Path(tmp)/'draw.dylib'
            subprocess.run(['clang++','-std=c++17','-dynamiclib','-O3','-ffast-math',str(HERE/'review.cpp'),'-o',str(lib)],check=True)
            self.lib=C.CDLL(str(lib))
            self.draw=self.lib.draw
            self.lib.promenade.restype=None
            self.lib.sunshade.restype=None
            self.draw.restype=None
        g=GLB(ASSET/'player.glb')
        self.motions=json.loads((HERE/'clips.json').read_text())
        self.parts={}
        textures={}
        for node in g.data['nodes']:
            if 'mesh' not in node:continue
            e=node['extras']
            if 'layer' in e and not active&{'shirt':1,'jacket':2,'pants':4,'socks':8,'shoes':16}[e['layer']]:continue
            p=g.data['meshes'][node['mesh']]['primitives'][0]
            mat=g.data['materials'][p['material']]['pbrMetallicRoughness']
            m=g.mesh(node['mesh'])
            f=m['tri']
            if 'zones' in e and not all_surfaces:
                sections=[]
                for bits,j,k in e['zones']:
                    block=f.ravel()[j:j+k].reshape(-1,3)
                    if not active&bits:sections.append(block)
                    elif node['name']=='Body' and bits&1 and active&1 and not active&2:
                        centers=m['POSITION'][block].astype('d').mean(1)
                        sections.append(block[(centers[:,1]>1.45)&(abs(centers[:,0])<.145)])
                f=np.concatenate(sections)

            idx=mat['baseColorTexture']['index']
            if idx not in textures:
                index=g.data['textures'][idx]['source']
                textures[idx]=np.asarray(Image.open(io.BytesIO(g.view(g.data['images'][index]['bufferView']))).convert('RGB'))
            ids,inv=np.unique(f,return_inverse=True)
            rgb=np.ones((len(ids),3),'f')*np.array(mat.get('baseColorFactor',[1,1,1])[:3])
            if 'COLOR_0' in m:rgb*=m['COLOR_0'][ids]
            self.parts[node['name']]=dict(f=inv.astype('i').reshape(-1,3),v=m['POSITION'][ids],n=m['NORMAL'][ids],u=m['TEXCOORD_0'][ids],tex=textures[idx],rgb=rgb.astype('f')**(1/2.2),j=m['JOINTS_0'][ids],w=m['WEIGHTS_0'][ids],ids=ids)

    def pose(self,name=None,frame=0):
        if name is None:return {k:(m['v'],m['n']) for k,m in self.parts.items()}
        seq=self.motions[name]['frames']
        frame=min(frame,len(seq)-1) if name.endswith('_pose') else frame%len(seq)
        b=np.array(seq[frame],'f').reshape(-1,4,4).transpose(0,2,1)
        out={}
        for k,m in self.parts.items():
            if self.fabric is not None and k in ('Field','Crew','Collar'):
                meta,cache=self.fabric
                index=meta['clips'][name][0]+frame
                source='Lining' if k=='Crew' and self.jacket else k
                solved=cache[source][index,m['ids']].astype('f')/meta['units']
                out[k]=(solved,normals(solved,m['f']))
                continue
            M=sum(b[m['j'][:,i],:3]*m['w'][:,i,None,None] for i in range(4))
            v=m['v']
            if k=='Body' and self.motions[name].get('eyes'):
                closure=self.motions[name]['eyes'][frame]
                if closure>0:
                    v=v.copy()
                    x=np.abs(v[:,0])-.0315
                    y=v[:,1]
                    from rig import ramp
                    pull=ramp(.022,.012,abs(x))*ramp(.018,.008,abs(y-1.697))*(v[:,2]>.048)*closure
                    v[:,1]+=(1.695+.0017*(x/.018)**2-y)*pull
                    v[:,2]+=.0008*pull
            if k=='Field' and self.motions[name].get('hem'):
                v=v.copy()
                v[:490]=np.array(self.motions[name]['hem'][frame%len(seq)]).reshape(-1,3)
            out[k]=(np.einsum('ijk,ik->ij',M[:,:,:3],v)+M[:,:,3],np.einsum('ijk,ik->ij',M[:,:,:3],m['n']))
        return out

    def render(self,pose,angle=0,w=572,h=960,center=(0,.921,0),span=2.02,aa=2,grid=None,world=False):
        w*=aa;h*=aa
        scale=h/span
        bg=np.array([196,201,200])-(np.arange(h)[:,None]/h-.52)**2*64
        pixels=np.broadcast_to(bg[:,None],(h,w,3)).copy().astype('f')
        depth=np.full((h,w),-5.,'f')
        a=np.radians(angle)
        rot=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
        if grid is not None:
            # A fixed quarter-metre grid, orthographic view from the runner's
            # right. The camera follows constant Z speed without correcting slip.
            angleY=.13
            c,s=np.cos(angleY),np.sin(angleY)
            rot=rot@np.array([[1,0,0],[0,c,s],[0,-s,c]])
            y0=int(h/2+center[1]*scale*c)
            x=np.arange(w)/scale-w/(2*scale)+grid
            y=(np.arange(h)-y0)/(scale*s)
            line=np.clip(1.3-scale*abs((x+.125)%.25-.125),0,1)
            major=np.clip(1.4-scale*abs((x+.5)%1-.5),0,1)
            across=np.clip(1.3-scale*s*abs((y+.125)%.25-.125),0,1)
            gridlines=np.maximum(across[:,None],line[None,:])+major[None,:]*1.8
            pixels-=((gridlines*20+7)*np.clip(1.1-abs(y[:,None])/2.1,0,1))[:,:,None]
        if world:
            tilt=.234
            ca,sa=np.cos(tilt),np.sin(tilt)
            rot=rot@np.array([[1,0,0],[0,ca,sa],[0,-sa,ca]])
            params=[C.c_float(x) for x in (scale,*center,np.cos(a),np.sin(a),tilt)]
            self.lib.promenade(w,h,pointer(pixels),*params)
            shadow=np.zeros((h,w),'f')
            for key,(v,n) in pose.items():
                f=self.parts[key]['f']
                projected=v+np.outer(v[:,1],[.27,-1,-.38])
                xy=np.ascontiguousarray((projected-center)@rot[:,:2]*[scale,-scale]+[w/2,h/2],'f')
                self.lib.sunshade(w,h,pointer(shadow),len(f),pointer(f),pointer(xy))
            pixels*=1-.32*cv2.GaussianBlur(shadow,(15,15),2.4)[:,:,None]
        for k,(v,n) in pose.items():
            m=self.parts[k]; tex=m['tex']
            p=np.ascontiguousarray((v-center)@rot*[scale,-scale,1]+[w/2,h/2,0],'f')
            norm=np.ascontiguousarray(n@rot,'f')
            self.draw(w,h,pointer(pixels),pointer(depth),len(m['f']),pointer(m['f']),pointer(p),pointer(norm),pointer(m['u']),pointer(m['rgb']),tex.shape[1],tex.shape[0],pointer(tex))
        if getattr(self,'silhouettes',None) is not None:
            count,labels,stats,_=cv2.connectedComponentsWithStats((depth>-4).astype('uint8'),8)
            blobs=sorted(stats[1:,cv2.CC_STAT_AREA].tolist(),reverse=True)
            self.silhouettes.append(dict(mainPixels=blobs[0],detachedPixels=sum(blobs[1:]),largestSeparate=max(blobs[1:],default=0)))
        # Screen-space occlusion for seams, underarms, shoe laces and folds.
        for r in [.004,.015,.05]:
            side=2*int(scale*r)+1
            blur=cv2.boxFilter(depth,-1,(side,side))
            pixels*=1-np.clip((blur-depth)*(.12/r),0,.125)[:,:,None]*(depth>-4)[:,:,None]
        floor=int(h/2+center[1]*scale)
        if floor<=h and grid is None and not world:
            dx=np.arange(w)-w/2
            dy=np.arange(h)[:,None]-floor
            shadow=np.exp(-((dx/(scale*.32))**2+(dy/(scale*.023))**2))
            pixels*=1-.32*(shadow*(depth<-4))[:,:,None]
        small=cv2.resize(pixels,(w//aa,h//aa),interpolation=cv2.INTER_AREA)
        return Image.fromarray(np.clip(small,0,255).astype('uint8'))

if __name__=='__main__':
    r=Review()
    print({k:len(v['frames']) for k,v in r.motions.items()})
    out=Image.new('RGB',(2048,800))
    for j,(name,frame,angle) in enumerate([(None,0,0),('idle',0,0),('walk',5,170),('run',8,76)]):
        p=r.pose(name,frame);print(name,'sole',p['Sole'][0][:,1].min(),'head',p['Body'][0][:,1].max())
        out.paste(r.render(p,angle,512,800,span=2.12),(j*512,0))
    out.save(HERE/'fit.jpg',quality=95)
