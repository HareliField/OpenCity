"""Review decoded delivery, driven by the shipped Three.js take and live sight cue."""
import io
import json
import subprocess
import sys

import numpy as np
from PIL import Image

from actor import ROOT, OUT, GAME, FPS
from denim import CACHE
from cast import GLB, normals, skin
from studio import Studio


def capture():
    subprocess.run(['node',str(GAME/'tests/miro-test.js'),'--record',str(CACHE/'poses.json')],check=True)


class View(Studio):
    def __init__(self, clip='poses.json'):
        super().__init__()
        glb = GLB(OUT/'miro.glb')
        self.tracks = json.loads((CACHE/clip).read_text())
        self.meshes = {}
        for i, mesh in enumerate(glb.data['meshes']):
            name = mesh['name']
            part = glb.mesh(i)
            self.add(glb,name,i,part)
            self.meshes[name] = part
        self.face = [glb.read(q['POSITION']) for q in glb.data['meshes'][0]['primitives'][0]['targets']]
        self.jacket = np.memmap(CACHE/(clip+'.bin'), dtype='<f4', mode='r',
                                shape=(len(self.tracks),len(self.meshes['Denim']['POSITION']),3))

    def pose(self, i):
        tracking = self.tracks[i]
        m = np.array(tracking['matrices']).reshape(-1,4,4).transpose(0,2,1)
        scene = {}
        for name,p in self.meshes.items():
            v = p['POSITION']
            n = p['NORMAL']
            if name=='Denim':
                scene[name] = (self.jacket[i], normals(self.jacket[i],p['tri']))
            else:
                if name=='Miro':
                    v = v+sum(d*a for d,a in zip(self.face,tracking['morphs']))
                weights = p['JOINTS_0'],p['WEIGHTS_0']
                if np.all(weights[0][:,0]==weights[0][0,0]) and np.all(weights[1][:,0]==1):
                    a = m[weights[0][0,0]]
                    scene[name] = (v@a[:3,:3].T+a[:3,3],n@a[:3,:3].T)
                else:
                    scene[name] = (skin(v,weights,m),skin(n,weights,m,direction=True))
        return scene

    def stills(self):
        line = Image.new('RGB',(1900,900))
        for k,(i,angle) in enumerate([(0,0),(76,81),(21,180),(170,-25)]):
            p = self.pose(i)
            w = 640 if k==1 else 420
            cx = -.144 if k==1 else 0
            line.paste(self.render(p,angle,w,900,(0,.86,-cx),1.86,aa=2),([0,420,1060,1480][k],0))
        line.save(ROOT/'fit.jpg',quality=96)
        detail = Image.new('RGB',(1400,700))
        for k,(i,angle,center,span) in enumerate([(0,0,(0,1.546,0),.46),(67,12,(0,1.23,0),.68)]):
            detail.paste(self.render(self.pose(i),angle,700,700,center,span,aa=2),(k*700,0))
        detail.save(ROOT/'details.jpg',quality=96)
        self.hands()

    def hands(self):
        inset = Image.new('RGB',(1470,490))
        for j,angle in enumerate([68,-95,11]):
            p = self.pose(77)
            img = self.render(p, angle,490,490,(-.189,1.253,.473),.29,aa=2)
            inset.paste(img,(490*j,0))
        inset.save(ROOT/'hands.jpg',quality=96)

    def film(self):
        import imageio_ffmpeg as ffmpeg
        stream = ffmpeg.write_frames(str(ROOT/'stock-check.mp4'),(1248,768),fps=FPS,quality=8,
                     codec='libx264', output_params=['-threads','1','-movflags','+faststart'])
        stream.send(None)
        for n,i in enumerate([*range(216),*range(10,123),*range(153,194)]):
            normal = n<216
            p = self.pose(i)
            frame = Image.new('RGB',(1248,768))
            if normal:
                for j,a in enumerate((0,81)):
                    frame.paste(self.render(p,a,624,768,(0,.86,.12 if j else 0),1.86,aa=1),(624*j,0))
            else:
                for j,a in enumerate((-31,143)):
                    frame.paste(self.render(p,a,624,768,(-.06,1.21,.13),1.23,aa=1),(624*j,0))
            for _ in range(1 if normal else 2):
                stream.send(frame.tobytes())
        stream.close()
        print('Silhouette largest detached pixel patch',max(s['largestSeparate'] for s in self.silhouettes))


if __name__ == '__main__':
    if '--keep' not in sys.argv: capture()
    view = View()
    view.stills()
    if '--film' in sys.argv: view.film()
