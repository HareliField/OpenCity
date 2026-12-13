"""Software review of the decoded, animated counter performance."""
import json
import subprocess
import sys

import numpy as np
from PIL import Image

from performance import ROOT, CACHE, OUT, GAME, FPS, Ivy, SECONDS
from cast import GLB, skin, normals
from studio import Studio
from fitting import legs


class View(Studio):
    def __init__(self,preview=False):
        super().__init__()
        g = GLB(OUT/'ivy.glb')
        self.mesh = {}
        for i,m in enumerate(g.data['meshes']):
            name = m['name']
            self.mesh[name] = g.mesh(i)
            self.add(g,name,i,self.mesh[name])
        def shape(key):
            vertex = g.data['accessors'][key]
            if 'sparse' not in vertex: return g.read(key)
            patch = vertex['sparse']
            q = np.zeros((vertex['count'],3),'f')
            ids = np.frombuffer(g.view(patch['indices']['bufferView']),'<u4')
            q[ids] = np.frombuffer(g.view(patch['values']['bufferView']),'<f4').reshape(-1,3)
            return q
        self.keys = [shape(q['POSITION']) for q in g.data['meshes'][0]['primitives'][0]['targets']]
        rest = self.mesh['Windbreaker']['POSITION']
        if preview:
            from performance import source
            r = Ivy()
            legs(r,source()[1])
            self.tracks = [dict(matrices=r.sample(i/FPS)[1:].transpose(0,2,1).ravel(),morphs=[0,0])
                           for i in range(FPS*SECONDS)]
            raw = (OUT/'nylon.bin').read_bytes()
            self.cloth = (rest+np.frombuffer(raw,'<i2',offset=4).reshape(len(self.tracks),-1,3)/160000).astype('f')
        else:
            self.tracks = json.loads((CACHE/'take.json').read_text())
            self.cloth = np.memmap(CACHE/'take.bin',dtype='f',mode='r',shape=(len(self.tracks),*rest.shape))

    def pose(self,i):
        sample = self.tracks[i]
        transforms = np.asarray(sample['matrices']).reshape(-1,4,4).transpose(0,2,1)
        out = {}
        for name,m in self.mesh.items():
            if name=='Windbreaker':
                v = self.cloth[i]
                out[name] = v,normals(v,m['tri'])
            else:
                v = m['POSITION']
                if name=='Ivy': v=v+sum(key*amount for key,amount in zip(self.keys,sample['morphs']))
                w = m['JOINTS_0'],m['WEIGHTS_0']
                out[name] = skin(v,w,transforms),skin(m['NORMAL'],w,transforms,direction=True)
        return out

    def stills(self):
        sheet = Image.new('RGB',(1810,900))
        for i,(frame,angle,width,origin) in enumerate([(0,0,420,0),(45,-90,510,420),(88,176,420,930),(113,35,460,1350)]):
            sheet.paste(self.render(self.pose(frame),angle,width,900,(0,.866,.107),1.845,aa=2),(origin,0))
        sheet.save(ROOT/'fit.jpg',quality=95)
        close = Image.new('RGB',(1560,680))
        close.paste(self.render(self.pose(0),0,520,680,(0,1.55,.016),.39,aa=2),(0,0))
        close.paste(self.render(self.pose(45),-24,520,680,(0,1.297,.18),.811,aa=2),(520,0))
        close.paste(self.render(self.pose(68),67,520,680,(0,1.264,.162),.80,aa=2),(1040,0))
        close.save(ROOT/'close.jpg',quality=96)
        p = self.pose(0)
        grip = Image.new('RGB',(1560,520))
        for j,(a,x,y) in enumerate([(0,-.15,1.068),(0,.159,1.11),(104,-.16,1.066)]):
            crop = {k:p[k] for k in ['Ivy','LandingLight','RoseTee','Windbreaker']}
            grip.paste(self.render(crop,a,520,520,(x,y,.403),.235,aa=2),(j*520,0))
        grip.save(ROOT/'hands.jpg',quality=95)


if __name__=='__main__':
    v = View('--preview' in sys.argv)
    v.stills()
