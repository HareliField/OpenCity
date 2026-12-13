"""Close-ups at true fractional times. Endpoints on the join are represented separately in the numerical report."""
from review import *
panel=Image.new('RGB',(1680,5*335))
for n,flags in enumerate([[],['--shirt']]):
    r=Review(29 if n else 31)
    worker=subprocess.Popen(['node',str(HERE/'live.js'),'--detail',*flags],stdout=subprocess.PIPE)
    stream=worker.stdout
    meta=json.loads(stream.readline())
    for name,count,size in meta['layout']:
        assert np.array_equal(r.parts[name]['f'],np.frombuffer(stream.read(size*4),'<i4').reshape(-1,3))
    for row,entry in enumerate(meta['records']):
        p={}
        for name,count,size in meta['layout']:
            points=np.frombuffer(stream.read(count*12),'<f4').reshape(count,3)
            p[name]=(points,normals(points,r.parts[name]['f']))
        cuff='Crew' if n else 'Field'
        start=(1326+8*40) if n else (1357+23*40)
        center=p[cuff][0][start:start+40].mean(0)
        angle=10 if row!=4 else 114
        focus=r.render(p,angle,420,335,span=.249,center=center,aa=2)
        panel.paste(focus,(n*840,335*row))
        v=p['Body'][0]
        center=v[(v[:,1]>v[:,1].max()-.26)&(v[:,1]<v[:,1].max()-.23)].mean(0)
        center[1]-=.04
        focus=r.render(p,angle,420,335,span=.28,center=center,aa=2)
        panel.paste(focus,(n*840+420,335*row))
    assert worker.wait()==0
panel.save(HERE/'live-detail.jpg',quality=94)
