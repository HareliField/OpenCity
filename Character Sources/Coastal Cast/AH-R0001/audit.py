"""Swept tests on delivered vertices, including the closing interval."""
import json
from movement import *
from study_ida import Study
from collisions import Contacts
from contact import grip_frame


def subset(f,v,w,lo,hi):
    # Conservative broad phase includes both ends of a linear interval.
    active=((np.maximum(v,w)>=lo)&(np.minimum(v,w)<=hi)).all(1)
    if active.all():return f
    outside=(np.maximum(v,w)<lo)|(np.minimum(v,w)>hi)
    if not outside.any():return f
    mask=active[f].any(1)
    others=f[~mask]
    mask[~mask]=(np.maximum(v,w)[others].max(1)>=lo).all(1)&(np.minimum(v,w)[others].min(1)<=hi).all(1)
    return f[mask]


def validate(study):
    # Match rig topology, local bind positions, source textures and weights
    # before permitting the regenerated FK evaluator to inspect the package.
    for i,node in enumerate(study.rig.nodes):
        a=study.g.data['nodes'][i]
        assert node=={k:v for k,v in a.items() if k!='extras'}
    assert study.g.data['skins'][0]['joints']==list(range(1,len(study.rig.nodes)))
    inverse=study.g.read(study.g.data['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    assert np.allclose(inverse,study.rig.inverse[1:],rtol=0,atol=1.e-7)
    source_g=GLB(ROOT/'source.glb')
    for i,image in enumerate(source_g.data['images']):
        assert source_g.view(image['bufferView'])==study.g.view(study.g.data['images'][i]['bufferView'])
    err=0.
    for name,a in study.mesh.items():
        assert a['JOINTS_0'].max()+1<len(study.rig.nodes)
        assert a['WEIGHTS_0'].min()>=0
        assert all(np.isfinite(x).all() for x in a.values())
        err=max(err,float(abs(a['WEIGHTS_0'].sum(1)-1).max()))
    assert err<2.e-7
    return err


def audit(inner=False,hz=48,limit=None):
    study=Study(inner)
    error=validate(study)
    test=Contacts()
    pairs=[('Shirt','Ida'),('Shirt','Jeans'),('Jeans','Shoes'),('Jeans','Socks'),('Shoes','Socks'),
           ('Ida','Grips'),('Ida','Stays'),('Ida','WashBasket'),('Shirt','Stays'),('Shirt','Grips'),
           ('Shirt','WashBasket'),('Jeans','WashBasket'),('Shirt','Shirt'),('Jeans','Jeans')]
    pairs+=[('Forearms','Stays'),('Forearms','Grips'),('Forearms','WashBasket'),
            ('Jeans','Trolley'),('Jeans','Chrome'),('Shoes','Chrome'),('Soles','Chrome')]
    if not inner:pairs+=[('Windbreaker',name) for name in ('Ida','Shirt','Forearms','Jeans','WashBasket','Stays','Grips')]
    tri={name:a['tri'] for name,a in study.mesh.items()}
    count={a+'/'+b:dict(intervals=0,endPairs=0,unresolved=0,maxCrossMM=0) for a,b in pairs}
    # Weld the shared short-sleeve edges before testing adjacent material
    # regions. They intentionally share vertices along two 32-point rims.
    a,b=study.mesh['Shirt'],study.mesh['Forearms']
    rest=np.vstack([a['POSITION'],b['POSITION']])
    _,rows,assign=np.unique(rest,axis=0,return_index=True,return_inverse=True)
    assert len(rest)-len(rows)==64
    joined=assign.ravel()[np.vstack([tri['Shirt'],tri['Forearms']+len(a['POSITION'])])].astype('i')
    count['Joined crew and arms']=dict(intervals=0,endPairs=0,unresolved=0,maxCrossMM=0.)
    prev=study.sample(0)
    grip=[]
    floor=[]
    tray=[]
    examples=[]
    # Weld the scan's UV splits for finger self tests. The heel of each
    # hand enters the cuff; its matching wrist weights remain in the test.
    hand_ids=np.flatnonzero(study.mesh['Ida']['POSITION'][:,1]<1.24)
    rest=study.mesh['Ida']['POSITION'][hand_ids]
    _,which,back=np.unique(rest,axis=0,return_index=True,return_inverse=True)
    selected=hand_ids[which]
    mapping=np.full(len(prev['Ida']),-1,'i')
    mapping[hand_ids]=back.ravel()
    hand_faces=mapping[tri['Ida']]
    hand_faces=hand_faces[(hand_faces>=0).all(1)]
    hands=tri['Ida'][np.isin(tri['Ida'],hand_ids).all(1)]
    arm=study.mesh['Forearms']
    merged=np.vstack([rest[which],arm['POSITION']])
    _,wrist_ids,bridge=np.unique(merged,axis=0,return_index=True,return_inverse=True)
    assert len(merged)-len(wrist_ids)==88
    stitched=bridge.ravel()[np.vstack([hand_faces,arm['tri']+len(which)])].astype('i')
    count['Wrist seams and hands']=dict(intervals=0,endPairs=0,unresolved=0,maxCrossMM=0.)
    # Negative control moves the handle into the heel of each loaded palm.
    loaded=study.sample(2,['Ida','Grips'])
    bad=test.pairs(loaded['Ida'],hands,loaded['Grips']+[0,.013,0],tri['Grips'])
    assert bad.any()
    count['Hands/Hands']=dict(intervals=0,endPairs=0,unresolved=0,maxCrossMM=0)
    for i in range(1,(limit or SECONDS*hz)+1):
        t=i/hz
        pose=study.sample(t)
        low={k:np.minimum(v,prev[k]).min(0) for k,v in pose.items()}
        high={k:np.maximum(v,prev[k]).max(0) for k,v in pose.items()}
        for a,b in pairs:
            if i>1 and (a,b)==('Shoes','Socks'):continue
            result=count[a+'/'+b]
            result['intervals']+=1
            if np.any(low[a]>high[b]) or np.any(low[b]>high[a]):continue
            f,g=tri[a],tri[b]
            if a=='Ida':f=subset(f,prev[a],pose[a],low[b]-.0001,high[b]+.0001)
            if b=='Ida':g=subset(g,prev[b],pose[b],low[a]-.0001,high[a]+.0001)
            if not len(f) or not len(g):continue
            # The sweep is linear between each adjacent sample. A rotational
            # path between those samples is not covered by the certificate.
            out=test.sweep(prev[a],pose[a],f,prev[b],pose[b],g,a==b)
            if out[1]:
                result['endPairs']+=int(out[0])
                result['unresolved']+=int(out[1])
                result['maxCrossMM']=max(float(out[2]),result['maxCrossMM'])
                q=pose[a][f[int(out[3])]].mean(0)
                if len(examples)<32:
                    examples.append([t,a,b,*out[:3].tolist(),*q.round(4).tolist()])
                    print(examples[-1],flush=True)
        result=count['Joined crew and arms']
        p,q=[np.vstack([stage['Shirt'],stage['Forearms']])[rows] for stage in (prev,pose)]
        out=test.sweep(p,q,joined,p,q,joined,True)
        result['intervals']+=1
        result['endPairs']+=int(out[0])
        result['unresolved']+=int(out[1])
        result['maxCrossMM']=max(float(out[2]),result['maxCrossMM'])
        result=count['Wrist seams and hands']
        p,q=[np.vstack([stage['Ida'][selected],stage['Forearms']])[wrist_ids] for stage in (prev,pose)]
        out=test.sweep(p,q,stitched,p,q,stitched,True)
        result['intervals']+=1
        result['endPairs']+=int(out[0])
        result['unresolved']+=int(out[1])
        result['maxCrossMM']=max(float(out[2]),result['maxCrossMM'])
        if out[1]:
            print('WRIST',t,out[:3],flush=True)
        # A self sweep covers the changing grasp up to and after the load.
        if t<=1.55 or t>=5.25:
            result=count['Hands/Hands']
            result['intervals']+=1
            old=prev['Ida'][selected]
            new=pose['Ida'][selected]
            out=test.sweep(old,new,hand_faces,old,new,hand_faces,True)
            result['endPairs']+=int(out[0])
            result['unresolved']+=int(out[1])
            result['maxCrossMM']=max(float(out[2]),result['maxCrossMM'])
        tray.append(float(pose['WashBasket'][:,1].min()-pose['Trolley'][:,1].max()))
        floor.append(float(min(pose[name][:,1].min() for name in ['Soles','Castors'])))
        if 1.48<=t<=5.26:
            p=grip_frame(study.rig,study.matrices(t),pose['Ida'][hand_ids])
            grip.append([np.linalg.norm(p[(p[:,0]*s>.216)&(p[:,0]*s<.377),1:],axis=1).min()-RADIUS for s,label in SIDES])
        if i%24==0:print('Swept',i,flush=True)
        prev=pose
    counts={key:len(f) for key,f in tri.items()}
    report=dict(glb=study.g.sha,rate=hz,intervals=limit or SECONDS*hz,joints=len(study.rig.nodes)-1,
                parts=counts,triangles=sum(counts.values()),maxWeightSumError=error,
                contacts=count,examples=examples,negativeControlPairs=int(bad.sum()),
                minFloorM=min(floor),gripMinVertexMM=np.round(np.array(grip).min(0)*1000,4).tolist() if grip else [],
                gripMaxVertexMM=np.round(np.array(grip).max(0)*1000,4).tolist() if grip else [])
    report['deckGapMM']=np.round(np.array([min(tray),max(tray)])*1000,5).tolist()
    report['passed']=all(k['unresolved']==0 for k in count.values()) and min(tray)>=-1e-6 and min(floor)>-1e-6 and (not grip or float(np.max(grip))<.0002)
    dest=CACHE if inner or limit else ROOT
    (dest/'audit.json').write_text(json.dumps(report,indent=2)+'\n')
    print(report)
    if not report['passed']:raise ValueError('Fitting requires review')


if __name__=='__main__':audit('--inner' in sys.argv,limit=8 if '--probe' in sys.argv else None)
