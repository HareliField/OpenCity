"""Use the exported Three.js matrices in the common software studio."""
import json
import numpy as np
from PIL import Image
from bench import *
from studio import Studio


class Session(Studio):
    def __init__(self):
        super().__init__()
        g=GLB(OUT/'suki.glb')
        self.mesh={}
        for i,obj in enumerate(g.data['meshes']):
            name=obj['name']
            self.mesh[name]=g.mesh(i)
            self.add(g,name,i,self.mesh[name])
        self.expressions=[]
        for target in g.data['meshes'][0]['primitives'][0]['targets']:
            sparse=g.data['accessors'][target['POSITION']]['sparse']
            ids=np.frombuffer(g.view(sparse['indices']['bufferView']),'<u4')
            delta=np.frombuffer(g.view(sparse['values']['bufferView']),'f').reshape(-1,3)
            self.expressions.append((ids,delta))
        self.load('take')

    def load(self,name):
        self.frames=json.loads((CACHE/(name+'.json')).read_text())
        self.knit=np.memmap(CACHE/(name+'.bin'),mode='r',dtype='f',
            shape=(len(self.frames),*self.mesh['Cardigan']['POSITION'].shape))

    def pose(self,i):
        frame=self.frames[i]
        m=np.asarray(frame['matrices']).reshape(-1,4,4).transpose(0,2,1)
        out={}
        for name,mesh in self.mesh.items():
            if name=='Cardigan':
                q=apply_transform(self.knit[i],m[0])
                out[name]=(q,normals(q,mesh['tri']))
                continue
            v=mesh['POSITION']
            if name=='Suki':
                v=v.copy()
                for (ids,delta),amount in zip(self.expressions,frame['morphs']):
                    v[ids]+=amount*delta
            j,w=mesh['JOINTS_0'],mesh['WEIGHTS_0']
            if np.all(w[:,0]==1):
                matrices=m[j[:,0],:3,:3]
                out[name]=(np.einsum('ijk,ik->ij',matrices,v)+m[j[:,0],:3,3],
                           np.einsum('ijk,ik->ij',matrices,mesh['NORMAL']))
            else:
                out[name]=(skin(v,(j,w),m),skin(mesh['NORMAL'],(j,w),m,direction=True))
        return out

    def stills(self):
        work=Image.new('RGB',(1760,860))
        for j,(i,a) in enumerate([(0,0),(52,75),(87,180),(123,38)]):
            work.paste(self.render(self.pose(i),a+np.degrees(AISLE_YAW),440,860,(-.054,.829,.059),1.791,aa=2),(j*440,0))
        work.save(ROOT/'fit.jpg',quality=96)
        zoom=Image.new('RGB',(1560,684))
        for j,(i,a,pt,span) in enumerate([(0,0,(0,1.504,0),.361),
                                        (56,4,(0,1.32,.18),.785),(105,-46,(0,1.326,.17),.833)]):
            zoom.paste(self.render(self.pose(i),a+np.degrees(AISLE_YAW),520,684,rotation(y=AISLE_YAW)@pt,span,aa=2),(j*520,0))
        zoom.save(ROOT/'face.jpg',quality=96)
        hands=Image.new('RGB',(1560,540))
        for j,(i,a,pt,span) in enumerate([(0,0,(0,1.106,.355),.351),
                                        (52,0,(-.01,1.159,.335),.407),(114,-47,(-.045,1.13,.345),.410)]):
            hands.paste(self.render(self.pose(i),a+np.degrees(AISLE_YAW),520,540,rotation(y=AISLE_YAW)@pt,span,aa=2),(j*520,0))
        hands.save(ROOT/'swatches.jpg',quality=96)


if __name__=='__main__':Session().stills()
