"""Film the exported actor on a CPU, using the same actor-space cloth buffers as the workshop."""
from review import *
import imageio_ffmpeg as ffmpeg
def movie(name,fps):
    stream=ffmpeg.write_frames(str(HERE/name),(1280,800),fps=fps,quality=7,codec='libx264',output_params=['-threads','2','-movflags','+faststart'])
    stream.send(None)
    return stream

def caption(image,text):
    d=ImageDraw.Draw(image)
    d.text((24,21),text,fill=(39,49,52),font_size=18)
    return image

def movement():
    r=Review()
    stream=movie('movement.mp4',24)
    timeline=[]
    frame=0
    try:
        for name,motion in r.motions.items():
            count=len(motion['frames'])
            timeline.append(dict(clip=name,first=frame,last=frame+count-1,samples=count))
            print(name,count,flush=True)
            for i in range(count):
                p=r.pose(name,i)
                image=Image.new('RGB',(1280,800))
                # Two fixed, uncut angles make changes at the edit points visible.
                for k,angle in enumerate([0,106]):
                    rendered=r.render(p,angle,640,800,span=2.19,aa=1,center=(0,.913,0))
                    image.paste(rendered,(640*k,0))
                caption(image,'COASTAL PLAYER   /   '+name.upper().replace('_',' ').replace('-TO-',' TO '))
                stream.send(image.tobytes())
                frame+=1
    finally:stream.close()
    (HERE/'movement-timeline.json').write_text(json.dumps(timeline,indent=2)+'\n')

def grid_movie():
    r=Review()
    stream=movie('stride.mp4',24)
    try:
        for name in ('walk','run'):
            motion=r.motions[name]
            for i in range(len(motion['frames'])):
                p=r.pose(name,i)
                lows=[float(np.min(v[:,1])) for v in np.split(p['Sole'][0],2)]
                support=' + '.join(side for side,h in zip(['LEFT','RIGHT'],lows) if h<.002) or 'FLIGHT'
                dist=i*motion['speed']/motion['fps']
                image=r.render(p,-90,1280,800,span=2.21,aa=1,grid=dist)
                caption(image,name.upper()+'    /    '+support+'    /    %.2f m/s    /    25 cm grid'%(motion['speed']))
                ImageDraw.Draw(image).text((25,50),'L  %5.1f mm       R  %5.1f mm'%(1000*lows[0],1000*lows[1]),font_size=17,fill=(43,55,58))
                for _ in range(4): stream.send(image.tobytes())
    finally:stream.close()

def drape():
    """Compare the same take with and without the coat at every sample."""
    dressed=Review()
    shirt=Review(29)
    shirt.silhouettes=[]
    dressed.silhouettes=[]
    stream=movie('fabric.mp4',24)
    try:
        for name,clip in dressed.motions.items():
            for i in range(len(clip['frames'])):
                image=Image.new('RGB',(1280,800))
                for j,r in enumerate((dressed,shirt)):
                    pose=r.pose(name,i)
                    angle=16 if name not in ['headshake','sneak_pose'] else -19
                    image.paste(r.render(pose,angle,640,800,span=1.72,center=(0,1.19,0),aa=1),(640*j,0))
                caption(image,'FABRIC LAB    /    '+name.upper().replace('_',' ').replace('-TO-',' TO '))
                stream.send(image.tobytes())
    finally:stream.close()
    data={}
    for tag,r in [('jacket',dressed),('shirt',shirt)]:
        data[tag]=dict(samples=len(r.silhouettes),largestDetachedRegion=max(a['largestSeparate'] for a in r.silhouettes),flagged=[i for i,a in enumerate(r.silhouettes) if a['largestSeparate']>=100])
    (HERE/'silhouette-check.json').write_text(json.dumps(data,indent=2)+'\n')

if __name__=='__main__':
    movement()
    grid_movie()
    drape()
