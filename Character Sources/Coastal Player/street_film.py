"""Continuous 60 Hz side-by-side test through the actual advance controller."""
from review import *
from contextlib import ExitStack
from PIL import ImageFont
import imageio_ffmpeg

def font(size,bold=False):
    directory=Path('/System/Library/Fonts/Supplemental')
    face=directory/('Arial Bold.ttf' if bold else 'Arial.ttf')
    return ImageFont.truetype(str(face),size) if face.is_file() else ImageFont.load_default(size=size)

def open_stream(resources,flags,mask):
    worker=resources.enter_context(subprocess.Popen(['node',str(HERE/'live.js'),'--drive','--city',*flags],stdout=subprocess.PIPE))
    pipe=worker.stdout
    meta=json.loads(pipe.readline())
    r=Review(mask)
    r.silhouettes=[]
    for name,count,size in meta['layout']:
        f=np.frombuffer(pipe.read(size*4),'<i4').reshape(-1,3)
        assert np.array_equal(f,r.parts[name]['f'])
    return worker,pipe,meta,r

def film():
    title=font(24,True);regular=font(19);small=font(16)
    width,height=1536,928;panel=width//2
    with ExitStack() as resources:
        streams=[open_stream(resources,[],31),open_stream(resources,['--shirt'],29)]
        cases=streams[0][2]['records']
        assert streams[1][2]['records']==cases
        writer=imageio_ffmpeg.write_frames(str(HERE/'street-60hz.mp4'),(width,height),fps=60,quality=7,codec='libx264',output_params=['-threads','2','-movflags','+faststart'])
        writer.send(None)
        clips=[]
        details=[28,81,126,152,185,241,304,377]
        macro=Image.new('RGB',(1800,416*len(details)))
        try:
            for i,motion in enumerate(cases):
                x,z=motion['x'],motion['z']
                speed=motion['speed']
                command=motion['command']
                state='STOP' if not command else 'REVERSE' if command<0 else 'WALK' if command<2 else 'RUN'
                if not clips or clips[-1]['command']!=state:clips.append(dict(command=state,first=i))
                canvas=Image.new('RGB',(width,height),(28,40,43))
                d=ImageDraw.Draw(canvas)
                d.text((28,16),'COASTAL PLAYER',font=title,fill=(241,243,234))
                d.text((28,48),'60 Hz   /   World-space foot contact   /   50 cm paving grid',font=regular,fill=(187,204,198))
                d.text((width-30,17),'INPUT   '+state+'    •    '+f'{speed:+.2f} m/s',font=title,fill=(245,218,161),anchor='ra')
                d.text((width-30,49),'Heading  '+f"{math.degrees(motion['yaw']):+.1f}°       {motion['t']:04.2f} s",font=regular,fill=(222,230,221),anchor='ra')
                camera=(x,.906,z)
                for side,(_,pipe,layout,r) in enumerate(streams):
                    pose={}
                    for name,count,size in layout['layout']:
                        points=np.frombuffer(pipe.read(count*12),'<f4').reshape(count,3)
                        pose[name]=(points,normals(points,r.parts[name]['f']))
                    # Same fixed viewing direction, metres-per-pixel and clock for both outfits.
                    frame=r.render(pose,-51,panel,784,span=2.245,center=camera,aa=1,world=True)
                    canvas.paste(frame,(side*panel,84))
                    if i in details:
                        row=details.index(i)
                        # Retain the moving world transforms and the current
                        # elbow on both sides of the same timestamp.
                        upper=pose['Field' if side==0 else 'Crew'][0]
                        cuff=1357+22*40 if side==0 else 1326+8*40
                        pivot=upper[cuff:cuff+40].mean(0)
                        arm=r.render(pose,-12,450,416,center=pivot,span=.52,aa=2)
                        v=pose['Body'][0]
                        top=v[v[:,1]>v[:,1].max()-.27].mean(0)
                        top[1]-=.124
                        neck=r.render(pose,-14,450,416,center=top,span=.462,aa=2)
                        macro.paste(arm,(side*900,row*416))
                        macro.paste(neck,(side*900+450,row*416))
                    h=[max(0,float(f[:,1].min())*1000) for f in np.split(pose['Sole'][0],2)]
                    caption='Field jacket' if not side else 'Crew shirt'
                    d.text((26+side*panel,887),caption,font=regular,fill=(235,239,237))
                    d.text(((side+1)*panel-25,889),f'Left   {h[0]:5.1f} mm       Right   {h[1]:5.1f} mm',font=small,fill=(191,213,213),anchor='ra')
                d.line((panel,84,panel,height),fill=(110,126,121),width=1)
                d.rectangle((0,height-3,round(width*(i+1)/len(cases)),height),fill=(249,194,93))
                writer.send(canvas.tobytes())
        finally:writer.close()
        report=dict(samples=len(cases),fps=60,geometry=streams[0][2]['sha256'],commandChanges=clips)
        for name,(worker,pipe,meta,r) in zip(('jacket','shirt'),streams):
            assert worker.wait()==0
            report[name]=dict(largestDetached=max(s['largestSeparate'] for s in r.silhouettes),
                 flagged=[i for i,s in enumerate(r.silhouettes) if s['largestSeparate']>100])
    macro.save(HERE/'street-detail.jpg',quality=93)
    cap=cv2.VideoCapture(str(HERE/'street-60hz.mp4'))
    assert int(cap.get(cv2.CAP_PROP_FRAME_COUNT))==len(cases) and int(cap.get(cv2.CAP_PROP_FPS))==60
    sheet=Image.new('RGB',(1536,1550))
    indices=[5,25,72,119,126,153,182,217,236,285,307,344,374,398,419]
    for i in range(len(cases)):
        ok,im=cap.read()
        assert ok and im.shape==(height,width,3)
        if i in indices:
            j=indices.index(i)
            sheet.paste(Image.fromarray(cv2.resize(im,(512,310),interpolation=cv2.INTER_AREA)[:,:,::-1]),(512*(j%3),310*(j//3)))
    cap.release()
    sheet.save(HERE/'street-60hz-check.jpg',quality=95)
    (HERE/'street-film-check.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report)
if __name__=='__main__':film()
