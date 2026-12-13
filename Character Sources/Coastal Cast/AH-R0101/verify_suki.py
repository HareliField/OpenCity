"""Audit the delivered cache, fan contact, crossed layers and the workstation."""
import hashlib
import json
import struct

from bench import *
from cardigan import pattern, collision
from fabric import adapter, verify
from swatches import jacket_uv
from viewing import Session
from collisions import Contacts


def check_cache():
    glb=GLB(OUT/'suki.glb')
    node=next(n for n in glb.data['nodes'] if n['name']=='Cardigan')
    ctl=node['extras']
    data=(OUT/'jacket.bin').read_bytes()
    assert struct.unpack_from('<I',data)[0]==ctl['tag']==int.from_bytes(hashlib.sha256(data[4:]).digest()[:4],'little')
    rig=Suki()
    for i,track in enumerate(ctl['frames']):
        pose,offset=rig.controls(i/ctl['fps'])
        assert np.allclose(track,np.array([offset,*[pose[key] for key in ctl['order']]]).ravel(),atol=6.e-8)
    mesh=glb.mesh(node['mesh'])
    base=mesh['POSITION']
    q=np.frombuffer(data,'<i2',offset=4).reshape(-1,*base.shape)
    actual=(base[None]+q/ctl['units']).astype('f')
    sheet,_=pattern(rig,True)
    shirt,w=pattern(rig,False)
    points,tri=collision(rig,shirt,w)
    adapter['check_body'](points[0],tri)
    ids,faces,uv=jacket_uv(sheet)
    assert np.array_equal(ids[faces],sheet.f)
    assert np.array_equal(faces,mesh['tri'][:len(faces)])
    assert np.array_equal(actual[:,ids],actual[:,:len(ids)])
    assert np.allclose(uv*[1,1024/1152],mesh['TEXCOORD_0'][:len(ids)])
    a,b,c=uv[faces].transpose(1,0,2)
    area=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0])
    summary=verify(sheet,np.concatenate([points,points[:1]]),tri,np.concatenate([actual,actual[:1]])[:,:len(sheet.v)])
    summary.update(degenerateUV=int((np.abs(area)<1.e-12).sum()),seamCopies=len(ids)-len(sheet.v),
                   loopStepMM=float(np.linalg.norm(actual[0]-actual[-1],axis=1).max()*1000),
                   glb=glb.sha,cache=hashlib.sha256(data).hexdigest())
    (ROOT/'delivery.json').write_text(json.dumps(summary,indent=2)+'\n')
    print(summary,flush=True)
    assert summary['passed'] and not summary['degenerateUV']


def motion():
    checker=Contacts()
    viewer=Session()
    anatomy=Suki()
    cloth,_=pattern(anatomy,True)
    reach=[];axis_hits=[];cover=[]
    pairs=[('Shell','Suki'),('Cardigan','Suki'),('Cardigan','Shell'),
           ('Cardigan','PressedTwill'),('Shell','PressedTwill'),('Suki','Samples'),
           ('Suki','Lacquer'),('Suki','Eyelet'),('Lacquer','Lacquer'),
           ('Samples','Cardigan'),('Lacquer','Cardigan'),('Eyelet','Cardigan'),
           ('PressedTwill','Trainers'),('PressedTwill','Socks')]
    faces={name:part['f'] for name,part in viewer.parts.items()}
    stats={a+' / '+b:{'samples':0,'posesHit':0,'maxPairs':0} for a,b in pairs}
    skin=viewer.mesh['Suki']['POSITION']
    hands=faces['Suki'][(skin[faces['Suki'],1].max(1)<1.31)]
    # Both grips are separate from the face and the under-sleeve.
    left=hands[skin[hands,0].mean(1)>-.038]
    right=hands[skin[hands,0].mean(1)<-.038]
    limb=[np.unique(left),np.unique(right)]
    turquoise=faces['Lacquer'][faces['Lacquer'].max(1)<96]
    stats['left grip under 1mm']=0
    stats['right finger under 1mm']=0
    checks=0
    lo=np.full(3,5.)
    hi=np.full(3,-5.)
    contacts=[]
    nearest=np.inf
    for label in ['take','take-visitor']:
        viewer.load(label)
        for i in range(len(viewer.frames)) if label=='take' else range(35,123):
            pose=viewer.pose(i)
            checks+=1
            matrices=np.array(viewer.frames[i]['matrices']).reshape(-1,4,4).transpose(0,2,1)
            for limb_index,(side,limb_name) in enumerate(SIDES):
                # Intersect the elbow-to-wrist ray with the moving opening.
                # Project the hoop onto a normal plane and count its winding.
                matrix=matrices[anatomy.id['Elbow'+limb_name]-1]
                el,wr=[apply_transform(p,matrix) for p in anatomy.arms[side][1:3]]
                axis=unit(wr-el)
                ring=pose['Cardigan'][0][cloth.rims[limb_index+2]]
                along=(ring-el)@axis
                axial=along.mean()
                ray=ring-el-np.outer(along,axis)
                next_ray=np.roll(ray,-1,axis=0)
                angle=np.arctan2(np.cross(ray,next_ray)@axis,(ray*next_ray).sum(1)).sum()
                axis_hits.append(bool(0<axial<np.linalg.norm(wr-el) and abs(angle)>np.pi))
                reach.append(axial)
                inserted=((pose['Suki'][0][limb[limb_index]]-el)@axis).min()
                cover.append(axial-inserted)
            bounds={}
            for name,(v,n) in pose.items():
                bounds[name]=v.min(0),v.max(0)
                lo=np.minimum(lo,bounds[name][0]);hi=np.maximum(hi,bounds[name][1])
            # The entire actor is behind the nearest edge of the counter.
            # The shelf and rear wall are both beyond that edge.
            nearest=min(nearest,.464-max(bb[1][2] for bb in bounds.values()))
            for a,b in pairs:
                if checks>1 and b in ('Socks','Trainers'):continue
                key=a+' / '+b
                stats[key]['samples']+=1
                xmin,xmax=bounds[a]
                ymin,ymax=bounds[b]
                if np.any(xmax<ymin) or np.any(ymax<xmin):continue
                va=pose[a][0];vb=pose[b][0]
                f,g=faces[a],faces[b]
                if b=='Suki':
                    g=g[vb[g,1].min(1)<xmax[1]]
                if a=='Suki':f=hands
                if not len(g): continue
                hit=checker.pairs(va,f,vb,g,a==b)
                if hit.any():
                    stats[key]['posesHit']+=1
                    stats[key]['maxPairs']=max(stats[key]['maxPairs'],int(hit.sum()))
                    p=va[f[hit>0]].mean(1)
                    contacts.append([label,i,key,*np.round(p.min(0),4),*np.round(p.max(0),4)])
            v=pose['Suki'][0]
            h=checker.pairs(v,left,pose['Samples'][0],faces['Samples'],eps=.001)
            stats['left grip under 1mm']+=int(h.any())
            h=checker.pairs(v,right,pose['Lacquer'][0],turquoise,eps=.001)
            stats['right finger under 1mm']+=int(h.any())
    counts={key:len(tri) for key,tri in faces.items()}
    result=dict(bounds=np.round([lo,hi],6).tolist(),counterZClearanceMM=round(nearest*1000,3),
                meshes=counts,triangles=sum(counts.values()),poses=checks,
                runtimeBytes=sum((OUT/f).stat().st_size for f in ['suki.glb','jacket.bin']),checks=stats,
                cuffAxisHits=sum(axis_hits),cuffChecks=len(axis_hits),
                sleeveBelowElbowMM=np.round(np.percentile(reach,[0,50,100])*1000,2).tolist(),
                smallestSkinInsetMM=round(min(cover)*1000,2))
    (CACHE/'contacts.json').write_text(json.dumps(contacts,default=float))
    (ROOT/'audit.json').write_text(json.dumps(result,indent=2)+'\n')
    print(result,flush=True)


if __name__=='__main__':
    if '--poses' not in sys.argv:check_cache()
    if '--cache' not in sys.argv:motion()
