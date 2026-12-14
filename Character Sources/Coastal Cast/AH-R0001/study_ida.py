"""Sample the delivered GLB and delta track in actor space."""
import hashlib
import struct

from movement import *
from studio import Studio


class Study:
    def __init__(self,inner=False):
        self.rig=Ida()
        self.g=GLB(CACHE/'inner.glb' if inner else OUT/'ida.glb')
        self.mesh={}
        self.track={}
        self.meta=next(node['extras'] for node in self.g.data['nodes'] if node['name']==('Basket' if inner else 'Windbreaker'))
        self.order=self.meta['order']
        self.frames=np.array(self.meta['frames']).reshape(-1,len(self.order),3)
        self.basket=np.array(self.meta['basket'])
        self.pelvis=np.array(self.meta['pelvis'])
        for k,m in enumerate(self.g.data['meshes']):
            a=self.g.mesh(k)
            self.mesh[m['name']]=a
        if not inner:
            packet=(OUT/'jacket.bin').read_bytes()
            assert packet[:4]==hashlib.sha256(packet[4:]).digest()[:4]
            assert self.meta['tag']==struct.unpack_from('<I',packet)[0]
            self.track['Windbreaker']=np.frombuffer(packet,'<i2',offset=4).reshape(FPS*SECONDS,-1,3)
        mesh=next(m for m in self.g.data['meshes'] if m['name']=='Grips')
        self.foam=self.g.read(mesh['primitives'][0]['targets'][0]['POSITION'])
        self.morph=[]
        for attr in self.g.data['meshes'][0]['primitives'][0]['targets']:
            rec=self.g.data['accessors'][attr['POSITION']]['sparse']
            idx=np.frombuffer(self.g.view(rec['indices']['bufferView']),'<u4')
            pos=np.frombuffer(self.g.view(rec['values']['bufferView']),'<f4').reshape(-1,3)
            self.morph.append((idx,pos))

    def matrices(self,t):
        i=int(t*FPS)%len(self.frames)
        j=(i+1)%len(self.frames)
        u=t*FPS%1
        angles=(1-u)*self.frames[i]+u*self.frames[j]
        m=self.rig.shifted(dict(zip(self.order,angles)),(1-u)*self.pelvis[i]+u*self.pelvis[j])
        m[self.rig.id['Basket'],:3,3]+=(1-u)*self.basket[i]+u*self.basket[j]
        return m

    def amount(self,t,name):
        i=int(t*FPS)%len(self.frames)
        j=(i+1)%len(self.frames)
        u=t*FPS%1
        return (1-u)*self.meta[name][i]+u*self.meta[name][j]

    def keys(self,t,attention=0.,gaze=0.):
        blink=1-ramp(.011,.102,min(abs(t-.55),abs(t-3.09),abs(t-5.63)))
        smile=.51*band(t,2.03,2.91,3.92,4.71)
        scan=(.28+.44*band(t,.09,.87,5.55,6.71))*(1-smile)*(1-blink)
        glance=.56*band(t,1.99,2.66,3.51,4.2)*(1-blink)
        return [blink,smile+.19*attention,scan*(1-attention),
                glance*(1-attention)+(1-blink)*gaze*attention,self.amount(t,'pressure')]

    def sample(self,t,names=None,render=False,cue=(0.,0.)):
        m=self.matrices(t)
        pose={}
        for name in self.mesh if names is None else names:
            a=self.mesh[name]
            v=a['POSITION']
            weights=a['JOINTS_0']+1,a['WEIGHTS_0']
            if name in self.track:
                i=int(t*FPS)%len(self.frames)
                j=(i+1)%len(self.frames)
                u=t*FPS%1
                d=self.track[name]
                p=(v+((1-u)*d[i]+u*d[j])/self.meta['units']).astype('f')
                if render:n=normals(p,a['tri'])
            else:
                if name=='Grips':v=v+self.amount(t,'squeeze')*self.foam
                if name=='Ida':
                    v=v.copy()
                    for amt,(idx,deltas) in zip(self.keys(t,*cue),self.morph):
                        v[idx]+=amt*deltas
                p=skin(v,weights,m)
                if render:n=skin(a['NORMAL'],weights,m,direction=True)
            pose[name]=(p,n) if render else p
        return pose

    def studio(self):
        renderer=Studio()
        for k,name in enumerate(self.mesh):renderer.add(self.g,name,k,self.mesh[name])
        return renderer


if __name__=='__main__':
    from PIL import Image
    show=Study('--inner' in sys.argv)
    scene=show.studio()
    for name,angles,t,c,w,h,span in [
        ('fit',[0,94,180],2.69,(0,.842,.16),515,810,1.789),
        ('hands',[0,90,-90],1.5,(.31,.86,.404),415,394,.281),
        ('face',[0,60,-145],0,(0,1.518,0),365,423,.417),
    ]:
        board=Image.new('RGB',(len(angles)*w,h))
        p=show.sample(t,render=True)
        for i,angle in enumerate(angles):
            board.paste(scene.render(p,angle,w,h,c,span),(i*w,0))
        dest=CACHE if '--inner' in sys.argv else ROOT
        board.save(dest/(name+'.jpg'),quality=95)
