"""The same seven-second loop at normal and half speed with independent poses."""
import hashlib
import json

import imageio_ffmpeg as ffmpeg
from PIL import Image,ImageFont,ImageDraw

from study_ida import Study
from movement import *

MOVIE=ROOT/'wash-house.mp4'
LENGTH=SECONDS*FPS


def movie():
    study=Study()
    camera=study.studio()
    stream=ffmpeg.write_frames(str(MOVIE),(1280,720),fps=FPS,codec='libx264',quality=8,
                               output_params=['-threads','1','-movflags','+faststart'])
    font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',15)
    stream.send(None)
    try:
        for slow in (False,True):
            speed=.5 if slow else 1
            for i in range(round(LENGTH/speed)):
                t=i*speed/FPS
                pose=study.sample(t,render=True)
                frame=Image.new('RGB',(1280,720),(34,44,44))
                if slow:
                    # Broad three-quarter study of the loaded sleeves. Keep
                    # the other camera in a fixed frame for the finger closure.
                    views=[(642,18,.103,(0,1.156,.173),1.263),
                           (636,112,.089,(.310,.948,.300),.561)]
                else:
                    views=[(552,-31,.119,(0,.842,.177),1.85),
                           (726,18,.074,(0,1.164,.147),1.311)]
                offset=0
                for width,angle,pitch,focus,span in views:
                    R=rotation(x=pitch,y=np.radians(-angle))
                    crop={name:((p-focus)@R.T+focus,n@R.T) for name,(p,n) in pose.items()}
                    image=camera.render(crop,0,width,720,focus,span,aa=1)
                    frame.paste(image,(offset,0))
                    offset+=width+2
                d=ImageDraw.Draw(frame)
                d.rounded_rectangle((15,15,169,45),radius=5,fill=(34,46,45))
                d.text((25,21),'IDA MERCER    '+('0.5×' if slow else '1.0×'),font=font,fill=(244,243,225))
                stream.send(frame.tobytes())
                if i%48==0:print(speed,i,flush=True)
    finally:stream.close()


def inspect():
    decoder=ffmpeg.read_frames(str(MOVIE),input_params=['-threads','1'])
    meta=next(decoder)
    assert meta['fps']==FPS and tuple(meta['size'])==(1280,720)
    picks=[0,23,35,49,75,103,120,136,149,167,171,207,222,231,239,253,275,324,404,420,428,439,451,503]
    board=Image.new('RGB',(1280,360*12))
    previous=None
    peak=0.
    for i,raw in enumerate(decoder):
        p=np.frombuffer(raw,'uint8').reshape(720,1280,3)
        if i in picks:
            j=picks.index(i)
            frame=Image.fromarray(p).resize((640,360),Image.Resampling.LANCZOS)
            board.paste(frame,(640*(j%2),360*(j//2)))
        sample=p[::6,::6].astype('f')
        if previous is not None and i!=LENGTH:peak=max(peak,float(abs(sample-previous).mean()))
        previous=sample
    assert i+1==LENGTH*3
    board.save(ROOT/'motion.jpg',quality=94)
    report=dict(file=MOVIE.name,sha256=hashlib.sha256(MOVIE.read_bytes()).hexdigest(),
                fps=FPS,frames=i+1,halfSpeedStartsAt=LENGTH,picks=picks,peakMeanChange=peak)
    print(report)
    (ROOT/'film-check.json').write_text(json.dumps(report,indent=2)+'\n')


if __name__=='__main__':
    if '--check' not in sys.argv:movie()
    inspect()
