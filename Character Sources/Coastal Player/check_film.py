"""Decode every film. Track 2-frame alternation and retain representative contact sheets."""
from pathlib import Path
from PIL import Image
import json
import cv2
import numpy as np
HERE=Path(__file__).resolve().parent
cut=json.loads((HERE/'movement-timeline.json').read_text())
clips={take['clip']:take for take in cut}
checks={}
for file,times,expected in [
    ('movement',[0,44,71,80,89,105,111,117,122,142,175,207,240,265,286,299,332,358],376),
    ('fabric',[0,29,78,90,108,111,115,119,140,234,296,371],376),
    ('stride',[0,28,36,48,88,108,112,124,140],164)]:
    movie=cv2.VideoCapture(str(HERE/(file+'.mp4')))
    assert movie.isOpened()
    frames=int(movie.get(cv2.CAP_PROP_FRAME_COUNT)); fps=movie.get(cv2.CAP_PROP_FPS)
    assert frames==expected
    out=Image.new('RGB',(3*480,300*((len(times)+2)//3)))
    prior=old=None
    short=[]
    motion=[]
    ratios=[]
    for i in range(frames):
        ok,im=movie.read()
        assert ok and im.shape==(800,1280,3)
        if i in times:
            j=times.index(i)
            out.paste(Image.fromarray(cv2.resize(im,(480,300),interpolation=cv2.INTER_AREA)[:,:,::-1]),(480*(j%3),300*(j//3)))
        if file=='movement':
            def changed(a,b):
                return int(np.count_nonzero((cv2.absdiff(a[60:],b[60:])>20).any(2)))
            if old is not None:
                one=changed(old,prior);two=changed(old,im)
                if one>4000 and two<.12*one:short.append([i-2,one,two])
                if i==266:ratios=[one,two]
                motion.append([i-2,one,two])
        old,prior=prior,im
    movie.release()
    checks[file]=dict(frames=frames,fps=fps,seconds=frames/fps)
    if file=='movement':
        checks[file].update(largeTwoFrameReversals=short,frame264vs265and266=ratios,heldPoseChanges={})
        for key in ['sneak_pose','sad_pose']:
            take=clips[key]
            subset=[a for i,a,b in motion if take['first']+22<=i<take['last']-1]
            checks[file]['heldPoseChanges'][key]=dict(maxPixels=max(subset),medianPixels=float(np.median(subset)))
        assert not short
    print(file,checks[file])
    out.save(HERE/(file+'-check.jpg'),quality=91)
(HERE/'film-check.json').write_text(json.dumps(checks,indent=2)+'\n')
