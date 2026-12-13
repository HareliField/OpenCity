"""Paired review of actual Three.js world vertices, including loop joins."""
from review import *
from film import movie,caption
from contextlib import ExitStack

def film():
    with ExitStack() as resources:
        streams=[]
        for flags,mask in [([],31),(['--shirt'],29)]:
            worker=resources.enter_context(subprocess.Popen(['node',str(HERE/'live.js'),'--loops',*flags],stdout=subprocess.PIPE))
            pipe=worker.stdout
            meta=json.loads(pipe.readline())
            r=Review(mask);r.silhouettes=[]
            for key,count,size in meta['layout']:
                assert len(r.parts[key]['v'])==count
                f=np.frombuffer(pipe.read(size*4),'<i4').reshape(-1,3)
                assert np.array_equal(f,r.parts[key]['f'])
            streams.append((worker,pipe,meta,r))
        output=movie('live-60hz.mp4',60)
        report={}
        try:
            for i,entry in enumerate(meta['records']):
                name,t=entry['name'],entry['t']
                angle=15+18*np.sin(2*np.pi*i/260)
                if name=='headshake':angle=165
                if name=='idle':angle=-23
                canvas=Image.new('RGB',(1280,800))
                for side,(_,pipe,layout,r) in enumerate(streams):
                    pose={}
                    for key,count,size in layout['layout']:
                        vertices=np.frombuffer(pipe.read(count*12),'<f4').reshape(-1,3)
                        pose[key]=(vertices,normals(vertices,r.parts[key]['f']))
                    image=r.render(pose,angle,640,800,span=1.735,center=(0,1.2,0),aa=1)
                    canvas.paste(image,(640*side,0))
                caption(canvas,'COASTAL PLAYER    /    60 Hz    /    '+name.upper()+'    /    PASS '+str(int(t/entry['duration'])+1))
                output.send(canvas.tobytes())
        finally:
            output.close()
        for side,(worker,pipe,_,r) in zip(['jacket','shirt'],streams):
            assert worker.wait()==0
            report[side]=dict(samples=len(r.silhouettes),largestDetachedRegion=max(a['largestSeparate'] for a in r.silhouettes),flagged=[i for i,a in enumerate(r.silhouettes) if a['largestSeparate']>=100])
        print(report)
        (HERE/'live-silhouette-check.json').write_text(json.dumps(report,indent=2)+'\n')
    cap=cv2.VideoCapture(str(HERE/'live-60hz.mp4'))
    assert cap.isOpened() and int(cap.get(cv2.CAP_PROP_FRAME_COUNT))==562 and int(cap.get(cv2.CAP_PROP_FPS))==60
    times=[0,57,58,59,115,116,117,118,159,160,161,202,237,399,462]
    sheet=Image.new('RGB',(1440,1500))
    for i in range(562):
        ok,frame=cap.read()
        assert ok and frame.shape==(800,1280,3)
        if i in times:
            j=times.index(i)
            sheet.paste(Image.fromarray(cv2.resize(frame,(480,300),interpolation=cv2.INTER_AREA)[:,:,::-1]),(480*(j%3),300*(j//3)))
    cap.release()
    sheet.save(HERE/'live-60hz-check.jpg',quality=94)

if __name__=='__main__':film()
