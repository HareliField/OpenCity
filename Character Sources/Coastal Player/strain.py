"""Measure actual exported strain, collar attachment and arm coverage in every pose."""
from package import HERE,ASSET,GLB
from record import decode
from cloth_fit import edges
from rig import Rig,unit
from tailoring import attachment
import numpy as np
import json,cv2,hashlib
asset=GLB(ASSET/'player.glb')
meta,tracks=decode(ASSET/'fabric.bin')
assert meta['sha256']==asset.sha
rig=Rig(asset.mesh(0)['POSITION'])
frames=json.loads((HERE/'clips.json').read_text())
clips=[(name,i,frame) for name,t in frames.items() for i,frame in enumerate(t['frames'])]

def measure(part,mesh):
    src=asset.mesh(mesh)
    f=src['tri']
    if part=='Lining':
        num=asset.data['nodes'][83]['extras']['zones'][0][2]//3
        f=f[:num]
    e=edges(f);v=src['POSITION']
    rest=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1)
    dist=[]
    peak=0;loc=None
    for i,p in enumerate(tracks[part]):
        q=p.astype(float)/meta['units']
        ratio=np.linalg.norm(q[e[:,0]]-q[e[:,1]],axis=1)/rest
        dist.append(ratio)
        if ratio.max()>peak:peak=float(ratio.max());loc=(i,int(ratio.argmax()))
    a=np.array(dist)
    i,j=loc
    result=dict(edges=len(e),samples=len(a),minRatio=float(a.min()),p99Ratio=float(np.percentile(a,99)),maxRatio=peak,peakFrame=i,peakEdge=e[j].tolist(),
        above1_5=int((a>1.5).sum()),above2=int((a>2).sum()),
        byClip={})
    for name,(start,count) in meta['clips'].items():
        vals=a[start:start+count]
        result['byClip'][name]=dict(peak=float(vals.max()),p99=float(np.percentile(vals,99)),above1_5=int((vals>1.5).sum()),above2=int((vals>2).sum()))
    if part=='Field':
        h=tracks['Field'][111].astype(float)/meta['units']
        result['frame111']=dict(peakRatio=float(a[111].max()),p99Ratio=float(np.percentile(a[111],99)),above1_5=int((a[111]>1.5).sum()),above2=int((a[111]>2).sum()),edge1393to1433mm=[float(np.linalg.norm(z[1393]-z[1433])*1000) for z in (v,h)])
    return result

def collar():
    tri,w,d=attachment()
    ids=[18*97+4,18*97+92]
    anchors=np.einsum('ij,kijx->kix',w[ids],tracks['Field'][:,tri[ids]].astype(float))
    actual=tracks['Collar'][:,ids]
    gaps=np.linalg.norm(anchors-actual,axis=2)*1000/meta['units']
    return dict(minMM=float(gaps.min()),maxMM=float(gaps.max()),frame111MM=gaps[111].tolist(),idle2MM=gaps[2].tolist(),indices=ids)

def coverage(part):
    data=asset.mesh(0)
    zones=asset.data['nodes'][82]['extras']['zones']
    active=31 if part=='Field' else 29
    visible=np.unique(np.concatenate([data['tri'].ravel()[j:j+k] for bits,j,k in zones if not bits&active]))
    result={}
    for side,start,shoulder in [(1,1357 if part=='Field' else 1326,37),(-1,2317 if part=='Field' else 1686,56)]:
        tip=start+(23 if part=='Field' else 8)*40
        sh,el,wr,end=rig.arms[side]
        base=el if part=='Field' else sh
        nextJoint=wr if part=='Field' else el
        axis=unit(nextJoint-base)
        v=data['POSITION'][visible]
        t=(v-base)@axis
        ids=visible[(t>.025)&(t<.265)&(v[:,0]*side>.168)&(np.linalg.norm(v-base-t[:,None]*axis,axis=1)<.082)]
        j=data['JOINTS_0'][ids]
        weights=data['WEIGHTS_0'][ids];points=data['POSITION'][ids]
        distances=[];overlaps=[];failures=[]
        for frame,(_,_,values) in enumerate(clips):
            b=np.array(values).reshape(-1,4,4).transpose(0,2,1)
            matrices=sum(b[j[:,h],:3]*weights[:,h,None,None] for h in range(4))
            skin=np.einsum('ijk,ik->ij',matrices[:,:,:3],points)+matrices[:,:,3]
            pivots=(b@rig.world[1:])[:,:3,3]
            a=shoulder if part=='Field' else shoulder-1
            origin=pivots[a]
            axis=unit(pivots[a+1]-origin)
            ring=tracks[part][frame,tip:tip+40].astype(float)/meta['units']
            center=ring.mean(0)
            first=unit(ring[0]-center-axis*((ring[0]-center)@axis))
            plane=np.column_stack((first,np.cross(axis,first)))
            poly=(ring-origin)@plane
            gap=cv2.pointPolygonTest(poly.astype('f'),(0,0),True)
            distance=float(gap*1000)
            overlap=float(((center-origin)@axis-np.percentile((skin-origin)@axis,5))*1000)
            if distance<=0 or overlap<=0:failures.append(frame)
            distances.append(distance);overlaps.append(overlap)
        result['left' if side>0 else 'right']=dict(minimumAxisGapMM=min(distances),minimumVisibleArmOverlapMM=min(overlaps),failures=failures)
    return result
report=dict(player=asset.sha,fabric=hashlib.sha256((ASSET/'fabric.bin').read_bytes()).hexdigest(),
    method='Ratio of deformed to rest length on every unique edge of each listed surface. Tip distance is an upper bound using corresponding jacket barycentric points. Coverage checks the arm axis within the projected opening and the 5th percentile visible skin longitudinal overlap. Positive is covered.',
    strain={k:measure(k,i) for k,i in [('Field',2),('Crew',1),('Collar',3),('Lining',1)]},collar=collar(),coverage={k:coverage(k) for k in ['Field','Crew']})
(HERE/'strain-check.json').write_text(json.dumps(report,indent=2)+'\n')
print(report['strain']['Field']['frame111']);print(report['collar']);print(report['coverage'])
