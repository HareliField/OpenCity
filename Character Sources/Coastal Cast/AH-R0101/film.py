"""Daylight studio view and slow detail of the uncut performance."""
import hashlib
import json
import imageio_ffmpeg as ffmpeg
import numpy as np
from PIL import Image
from viewing import Session
from bench import ROOT, FPS, sys

MOVIE=ROOT/'ten-fingers.mp4'


def render():
    viewer=Session()
    stream=ffmpeg.write_frames(str(MOVIE),(1280,720),fps=FPS,codec='libx264',quality=7,
                               output_params=['-threads','1','-movflags','+faststart'])
    stream.send(None)
    try:
        for take in ['take','take-visitor']:
            slow=take=='take-visitor'
            viewer.load(take)
            for idx in range(18,127) if slow else range(216):
                pose=viewer.pose(idx)
                image=Image.new('RGB',(1280,720))
                if slow:
                    cameras=[(-75,(-.197,1.104,.224),.702),(-47,(-.103,1.411,.074),.735)]
                else:
                    cameras=[(-42,(-.068,1.201,.082),1.096),(-90,(-.070,1.192,.083),1.098)]
                for j,(angle,center,span) in enumerate(cameras):
                    image.paste(viewer.render(pose,angle,640,720,center,span,aa=1),(640*j,0))
                for _ in range(2 if slow else 1):stream.send(image.tobytes())
    finally:stream.close()


def inspect():
    reader=ffmpeg.read_frames(str(MOVIE),input_params=['-threads','1'])
    meta=next(reader)
    assert meta['fps']==24 and tuple(meta['size'])==(1280,720)
    picks=[0,35,52,72,93,110,156,254,291,377]
    blink=[65,66,67,68,70,258,260,262,264,267]
    grid=Image.new('RGB',(1280,1800))
    detail=Image.new('RGB',(1250,456))
    previous=None
    peak=0.
    for i,frame in enumerate(reader):
        pic=np.frombuffer(frame,'uint8').reshape(720,1280,3)
        if i in picks:
            k=picks.index(i)
            grid.paste(Image.fromarray(pic).resize((640,360),Image.Resampling.LANCZOS),(640*(k%2),360*(k//2)))
        if i in blink:
            k=blink.index(i)
            x=302 if k<5 else 961
            y=160 if k<5 else 247
            detail.paste(Image.fromarray(pic).crop((x-122,y-113,x+122,y+113)),(k%5*250,k//5*228))
        sample=pic[::4,::4].astype('f')
        if previous is not None and i!=216:peak=max(peak,float(abs(previous-sample).mean()))
        previous=sample
    assert i+1==434
    grid.save(ROOT/'motion.jpg',quality=97)
    detail.save(ROOT/'blink.jpg',quality=97)
    report=dict(film=MOVIE.name,sha256=hashlib.sha256(MOVIE.read_bytes()).hexdigest(),
                frames=i+1,fps=FPS,halfSpeedStart=216,selected=picks,blink=blink,peakMeanChange=peak)
    (ROOT/'film-check.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report)


if __name__=='__main__':
    if '--check' not in sys.argv:render()
    inspect()
