"""Test skinned runtime surfaces at wall-clock 60 Hz and around the wrap.
Stream from the shipped r128 boneTransform. Do not reconstruct the pose here.
"""
from pathlib import Path
import subprocess,sys,json,hashlib
from types import SimpleNamespace
import numpy as np
from audit import batch,pairs,Contacts
from package import HERE,ASSET,GLB
from cloth_fit import edges

def live(args):
    worker=subprocess.Popen(['node',str(HERE/'live.js'),*args],stdout=subprocess.PIPE)
    pipe=worker.stdout
    meta=json.loads(pipe.readline())
    assert meta['sha256']==hashlib.sha256((ASSET/'player.glb').read_bytes()).hexdigest()
    check=Contacts()
    surfaces=SimpleNamespace(parts={})
    for name,n,size in meta['layout']:
        surfaces.parts[name]={'f':np.frombuffer(pipe.read(size*4),'<i4').reshape(-1,3)}
    tested=[(a,b) for a,b in pairs if a in surfaces.parts and b in surfaces.parts]
    selected=[('Field','Body'),('Field','Field'),('Field','Crew'),('Crew','Body'),('Crew','Crew'),('Collar','Body'),('Collar','Collar'),('Collar','Field')]
    if '--focus' in args or '--seams' in args:tested=[ab for ab in selected if ab in tested]
    # Measure actual cage strain during acceleration and steering, including
    # sleeve-volume compensation applied between cached poses.
    fabric={}
    if '--drive' in args:
        source=GLB(ASSET/'player.glb')
        for name,part in [('Field',2),('Crew',1),('Collar',3)]:
            if name not in surfaces.parts:continue
            m=source.mesh(part)
            faces=m['tri']
            if name=='Crew' and 'Field' in surfaces.parts:
                faces=faces[:source.data['nodes'][83]['extras']['zones'][0][2]//3]
            rest=m['POSITION'][np.unique(faces)]
            e=edges(surfaces.parts[name]['f'])
            fabric[name]=(e,np.linalg.norm(rest[e[:,1]]-rest[e[:,0]],axis=1))
    report={};old=None;key=None;previous=None
    for frame in meta['records']:
        name=frame['name'];t=frame['t']
        if name!=key:
            if key:print(key,len(report[key]['issues']),'flagged pairs',flush=True)
            key=name;old=None
            report[key]=dict(samples=0,minimumMM=999.,maximumMM=-999.,flightSamples=0,issues=[],speed=[])
        posed={}
        for part,n,size in meta['layout']:
            data=pipe.read(n*12)
            assert len(data)==n*12
            pts=np.frombuffer(data,'<f4').reshape(n,3)
            assert np.isfinite(pts).all()
            posed[part]=(pts,None)
        row=report[name]
        row['samples']+=1
        for label,(e,length) in fabric.items():
            v=posed[label][0]
            ratios=np.linalg.norm(v[e[:,1]]-v[e[:,0]],axis=1)/length
            data=row.setdefault('fabric',{}).setdefault(label,dict(minRatio=1.,maxRatio=1.,maxAt=0.,over1_5=0,p99Peak=0.))
            data['minRatio']=min(data['minRatio'],float(ratios.min()))
            data['p99Peak']=max(data['p99Peak'],float(np.percentile(ratios,99)))
            if ratios.max()>data['maxRatio']:
                data['maxRatio']=float(ratios.max());data['maxAt']=t
            data['over1_5']+=int(np.sum(ratios>1.5))
        low=float(posed['Sole'][0][:,1].min()*1000)
        row['minimumMM']=min(row['minimumMM'],low)
        row['maximumMM']=max(row['maximumMM'],low)
        row['flightSamples']+=int(low>2)
        data=batch(check,surfaces,old or posed,posed,tested)
        for pair,(hits,unresolved,chord) in data.items():
            if hits or unresolved:
                row['issues'].append(dict(time=t,pair=pair,contacts=hits,swept=unresolved,chordMM=chord))
        if old is not None and t-previous>1e-7:
            v=max(float(np.linalg.norm(posed[k][0]-old[k][0],axis=1).max()) for k in posed)/(t-previous)
            row['speed'].append(v)
        previous=t;old=posed
    assert worker.wait()==0
    for key,row in report.items():
        speed=row.pop('speed')
        if speed:row.update(peakVertexMPS=max(speed),medianPeakVertexMPS=float(np.median(speed)))
        print(key,row['samples'],row['minimumMM'],row['maximumMM'],len(row['issues']),flush=True)
    result=dict(player=meta['sha256'],fabric=hashlib.sha256((ASSET/'fabric.bin').read_bytes()).hexdigest(),pairs=tested,records=report)
    key='live-shirt' if '--shirt' in args else 'live-jacket'
    destination=HERE/(key+('-city' if '--city' in args else '-drive' if '--drive' in args else '')+'-check.json')
    if '--focus' in args or '--seams' in args:destination=Path(sys.argv[-1])
    destination.write_text(json.dumps(result,indent=2)+'\n')
    if any(row['issues'] for row in report.values()):
        raise AssertionError('Unresolved interval or sample in '+str(destination))
if __name__=='__main__':live(sys.argv[1:])
