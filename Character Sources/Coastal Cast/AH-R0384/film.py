"""Counter check. Two simultaneous angles, followed by a half-speed interruption."""
import hashlib
import json
import sys

import imageio_ffmpeg as ffmpeg
import numpy as np
from PIL import Image

from review_ivy import View
from performance import ROOT, CACHE, FPS, TABLE

MOVIE = ROOT/'landing-light.mp4'


def counter(view):
    # Only the relevant slice of the real till's oak-top dimensions. Leave the
    # rest of the shop to the in-game check. The calibrated rear edge is +.260.
    v = np.array([[-.69,TABLE,.26],[.69,TABLE,.26],[.69,TABLE,1.172],[-.69,TABLE,1.172]])
    points = np.vstack([v,v-[0,.066,0]])
    t = np.array([[0,1,2],[0,2,3],[3,2,6],[3,6,7],[0,4,5],[0,5,1],
                  [1,5,6],[1,6,2],[0,3,7],[0,7,4]],dtype='i')
    wood = np.array([[[176,127,88],[180,135,91]],[[171,127,88],[175,131,93]]],dtype='uint8')
    view.parts['Counter'] = dict(tex=wood,f=t,u=np.ascontiguousarray(points[:,[0,2]]*[5,127],'f'),
                                rgb=np.asarray([[1,1,1]]*4+[[.67,.65,.64]]*4,'f'))
    return points,np.array([[0,.79,.21]]*8)


def render():
    view = View()
    top = counter(view)
    stream = ffmpeg.write_frames(str(MOVIE),(1280,720),fps=FPS,codec='libx264',quality=7,
                                 output_params=['-threads','1','-movflags','+faststart'])
    stream.send(None)
    try:
        for slow in [False,True]:
            if slow:
                view.tracks = json.loads((CACHE/'take-interrupt.json').read_text())
                view.cloth = np.memmap(CACHE/'take-interrupt.bin',mode='r',dtype='f',shape=view.cloth.shape)
            for idx in (range(28,134) if slow else range(216)):
                pose = view.pose(idx)
                pose['Counter'] = top
                out = Image.new('RGB',(1280,720))
                for j,angle in enumerate((-38,117) if slow else (8,-83)):
                    if slow:
                        centre,span = (0,1.302,.18),.963
                    else:
                        centre,span = (0,1.227,.11),1.184
                    image = view.render(pose,angle,640,720,centre,span,aa=1)
                    out.paste(image,(640*j,0))
                for _ in range(2 if slow else 1):
                    stream.send(out.tobytes())
    finally:
        stream.close()


def check():
    decoder = ffmpeg.read_frames(str(MOVIE),input_params=['-threads','1'])
    meta = next(decoder)
    assert meta['fps']==24 and tuple(meta['size'])==(1280,720)
    grid = Image.new('RGB',(1280,5*360))
    review = [0,23,42,86,112,147,182,229,312,401]
    lids = [67,68,70,71,73,294,296,300,302,305]
    blink = Image.new('RGB',(1350,530))
    last = None
    peak=0
    for i,raw in enumerate(decoder):
        image = np.frombuffer(raw,'uint8').reshape(720,1280,3)
        if i in lids:
            n = lids.index(i)
            x = 305 if n<5 else 255
            blink.paste(Image.fromarray(image).crop((x-133,44,x+133,305)),(270*(n%5),265*(n//5)))
        if i in review:
            n = review.index(i)
            grid.paste(Image.fromarray(image).resize((640,360),Image.Resampling.LANCZOS),(n%2*640,n//2*360))
        sample = image[::4,::4].astype('f')
        if last is not None and i!=216:
            peak=max(peak,float(np.mean(abs(last-sample))))
        last=sample
    assert i+1==428
    grid.save(ROOT/'motion.jpg',quality=95)
    blink.save(ROOT/'blink.jpg',quality=98)
    info = dict(file=MOVIE.name,sha256=hashlib.sha256(MOVIE.read_bytes()).hexdigest(),
                fps=FPS,frames=i+1,halfSpeedFrom=216,framesShown=review,blinkFrames=lids,peakSampledMeanChange=peak)
    (ROOT/'film-check.json').write_text(json.dumps(info,indent=2)+'\n')
    print(info)


if __name__=='__main__':
    if '--check' not in sys.argv:render()
    check()
