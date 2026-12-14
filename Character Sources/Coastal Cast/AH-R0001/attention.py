"""Replay an arrival at the counter, holding the same jaw and coat motion."""
import hashlib
import json
from PIL import Image,ImageDraw,ImageFont
import imageio_ffmpeg as ffmpeg

from study_ida import Study
from movement import *

MOVIE=ROOT/'visitor.mp4'
START,END=36,132
ENTER,LEAVE=53,86


def render():
    show=Study('--inner' in sys.argv)
    movie=CACHE/MOVIE.name if '--inner' in sys.argv else MOVIE
    camera=show.studio()
    stream=ffmpeg.write_frames(str(movie),(1024,512),fps=FPS,codec='libx264',quality=8,
                               output_params=['-threads','1','-movflags','+faststart'])
    font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',15)
    attention=gaze=0.
    stream.send(None)
    try:
        for i in range(START,END):
            t=i/FPS
            visible=ENTER<=i<LEAVE
            attention+=((load(t) if visible else 0)-attention)*-np.expm1(-7/FPS)
            gaze+=((-.60/.69 if visible else 0)-gaze)*-np.expm1(-22/FPS)
            frame=Image.new('RGB',(1024,512),(30,40,42))
            for j,state in enumerate([(0.,0.),(attention,gaze)]):
                pose=show.sample(t,render=True,cue=state)
                target=apply_transform(np.array([0,1.542,.012]),show.matrices(t)[show.rig.id['Head']])
                shot=camera.render(pose,4,511,512,target,.355,aa=1)
                frame.paste(shot,(513*j,0))
            d=ImageDraw.Draw(frame)
            for j,text in enumerate(['Uninterrupted','Arrival on the right' if visible else ('Attention returns' if i>=LEAVE else 'Before arrival')]):
                x=13+513*j
                d.rounded_rectangle([x,464,x+174,496],radius=5,fill=(29,39,39))
                d.text((x+8,471),text,font=font,fill=(246,245,230))
            stream.send(frame.tobytes())
    finally:stream.close()


def lid_check():
    from collisions import Contacts
    show=Study('--inner' in sys.argv)
    test=Contacts()
    mesh=show.mesh['Ida']
    v=mesh['POSITION']
    x,y,z=v.T
    mask=(z>.043)&(y>1.523)&(y<1.585)
    ids=np.flatnonzero(mask)
    _,which,back=np.unique(v[mask],axis=0,return_index=True,return_inverse=True)
    selected=ids[which]
    mapping=np.full(len(v),-1,'i')
    mapping[ids]=back.ravel()
    faces=mapping[mesh['tri']]
    faces=faces[(faces>=0).all(1)]
    shapes=[]
    for indices,values in show.morph[:4]:
        delta=np.zeros_like(v)
        delta[indices]=values
        shapes.append(delta[selected])
    count=0
    unresolved=0
    for visitor in (False,True):
        attention=gaze=0.
        for i in range(FPS*SECONDS+1):
            t=i/FPS
            visible=visitor and ENTER<=i<LEAVE
            attention+=((load(t) if visible else 0)-attention)*-np.expm1(-7/FPS)
            gaze+=((-.60/.69 if visible else 0)-gaze)*-np.expm1(-22/FPS)
            control=show.keys(t,attention,gaze)[:4]
            pose=v[selected]+np.einsum('i,ijk->jk',control,shapes)
            if i:
                result=test.sweep(prev,pose,faces,prev,pose,faces,True)
                unresolved+=int(result[1])
                count+=1
            prev=pose
    assert unresolved==0
    return dict(intervals=count,triangles=len(faces),unresolved=unresolved,glb=show.g.sha)


def check():
    root=CACHE if '--inner' in sys.argv else ROOT
    movie=root/MOVIE.name
    reader=ffmpeg.read_frames(str(movie),input_params=['-threads','1'])
    meta=next(reader)
    assert meta['fps']==FPS and tuple(meta['size'])==(1024,512)
    board=Image.new('RGB',(1230,5*154))
    picks=[42,53,58,69,73,74,75,82,92,121]
    for i,raw in enumerate(reader,START):
        if i in picks:
            p=Image.frombytes('RGB',(1024,512),raw)
            strip=Image.new('RGB',(936,234))
            for j in [0,1]:
                x=513*j+21
                strip.paste(p.crop((x,119,x+468,353)),(j*468,0))
            index=picks.index(i)
            board.paste(strip.resize((615,154),Image.Resampling.LANCZOS),((index%2)*615,index//2*154))
    assert i==END-1
    board.save(root/'blink.jpg',quality=96)
    report=dict(file=movie.name,sha256=hashlib.sha256(movie.read_bytes()).hexdigest(),
                fps=FPS,frames=i+1-START,entryFrame=ENTER-START,departureFrame=LEAVE-START,
                yawRad=-.60,phaseStart=START/FPS,picks=picks,lids=lid_check())
    (root/'attention.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report)


if __name__=='__main__':
    if '--check' not in sys.argv:render()
    check()
