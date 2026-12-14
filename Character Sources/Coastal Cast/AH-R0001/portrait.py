"""Preserve the source's visible surfaces, UV islands and PBR maps."""
import numpy as np
from movement import *



def frame(points,s):
    p=points*[s,1,1]-[.380,.903,-.012]
    angle=.302
    sn,cs=np.sin(angle),np.cos(angle)
    return np.stack([p[:,0]*sn-p[:,1]*cs,p[:,0]*cs+p[:,1]*sn,p[:,2]],1).T


def fit_hand(rig,p,s,label,faces):
    u,v,w=frame(p,s)
    wr=rig.arms[s][2]
    thumb=ramp(.029,.06,v)*ramp(.101,.062,u)
    # Follow the measured palm plane from the wrist through the splayed fingers.
    w=w-(-.005+.19*u)
    x=s*(-v*.889+.006+.014*thumb+.114*ramp(.091,.144,u)*v)
    y=-.031*ramp(-.018,.095,u)-.92*w-.009*thumb
    z=u+.006*ramp(.006,.064,u)
    local=np.stack([x,y,z],1)
    sh,el,wr,_=rig.arms[s]
    axis=unit(np.array([s*.025,-.144,1.]))
    width=unit(np.cross([0.,1.,0.],axis))
    up=np.cross(axis,width)
    stem=np.outer(u,axis)+np.outer(-s*(v-.19*u),width)+np.outer(-w,up)
    radial=stem-np.outer(u,axis)
    stem-=radial*(1-.022/np.maximum(.022,np.linalg.norm(radial,axis=1)))[:,None]
    q=wr+stem+ramp(-.003,.042,u)[:,None]*(local-stem)
    # Restrict influences by the actual web margins at the base of each digit.
    d=1+(v<.029).astype(int)+(v<.003)+(v<-.023)
    d[thumb>.48]=0
    mass=np.zeros((len(u),len(rig.nodes)))
    a=ramp(-.054,.030,u)
    mass[:,rig.id['Elbow'+label]]=1-a
    mass[:,rig.id['Hand'+label]]=a
    for i,digit in enumerate(DIGITS):
        base=rig.id['Hand'+label]
        for j,k in enumerate(KNUCKLES[i]):
            reach=.020 if j==0 else .016
            t=(d==i)*ramp(k-reach,k+reach,u)
            if i==0:t=ramp(k-reach,k+reach,u)*thumb
            nxt=rig.id[digit+label+str(j+1)]
            transfer=mass[:,base]*t
            mass[:,base]-=transfer
            mass[:,nxt]+=transfer
            base=nxt
    # Diffuse along welded edges only. The two sides of a web can be much
    # closer in Euclidean space than their distance along the palm.
    _,ids,back=np.unique(p,axis=0,return_index=True,return_inverse=True)
    back=back.ravel()
    active=np.flatnonzero(mass.max(0)>0)
    local=mass[ids][:,active]
    a,b=back[faces][:,[0,1,1,2,2,0]].reshape(-1,2).T
    count=np.bincount(a,minlength=len(ids))
    for _ in range(6):
        summed=np.zeros_like(local)
        np.add.at(summed,a,local[b])
        local+=.55*(summed/np.maximum(1,count[:,None])-local)
    mass[:,active]=local[back]
    return q,compact(mass)


def fit(rig,src):
    g,v,n,uv,f=src
    x,y,z=v.T
    hand=(abs(x)>.295)&(y<1.02)
    for s,label in SIDES:
        ids=np.flatnonzero(hand&(s*x>0))
        hand[ids]&=frame(v[ids],s)[0]>-.024
    keep=hand|(y>1.366)
    ids,back=np.unique(f[keep[f].all(1)],return_inverse=True)
    p=v[ids].copy()
    f=back.reshape(-1,3).astype('i')
    x,y,z=p.T
    # Ease only the insertion beneath the bound collar.
    radial=np.hypot(x,z+.046)
    throat=ramp(1.446,1.401,y+.021*(z+.046)/.061)*ramp(1.25,1.32,y)*ramp(.070,.019,z)
    fit=throat*(1-.046/np.maximum(.046,radial))
    x*=1-fit
    z+=(-.046-z)*fit
    jaw=ramp(1.423,1.472,y+.044*ramp(.010,.071,z))
    neck=ramp(1.378,1.434,y)
    mass=np.zeros((len(x),len(rig.nodes)))
    mass[:,rig.id['Chest']]=(1-jaw)*(1-neck)
    mass[:,rig.id['Neck']]=(1-jaw)*neck
    mass[:,rig.id['Head']]=jaw
    j,w=compact(mass)
    for s,label in SIDES:
        chosen=hand[ids]&(s*v[ids,0]>0)
        relabel=np.cumsum(chosen)-1
        faces=relabel[f[chosen[f].all(1)]]
        p[chosen],(j[chosen],w[chosen])=fit_hand(rig,v[ids[chosen]],s,label,faces)
    output=n[ids].copy()
    unique,loc=np.unique(p.round(7),axis=0,return_inverse=True)
    loc=loc.ravel()
    welded=normals(unique,loc[f])[loc]
    output[hand[ids]]=welded[hand[ids]]
    return p,f,(j,w),uv[ids],output


def character_detail(v,f,n):
    # Keep the original colour charts and soften the scan's rigid hair grooves.
    # The matching photo has darker upper lash lines, fine crow's feet and
    # stronger creases under the lower lid and beside the mouth.
    x,y,z=v.T
    front=ramp(.038,.069,z)
    u=abs(x)
    dx=u-.032
    line=1.558-.004*(dx/.018)**2
    arc=ramp(.019,.009,abs(dx))*front
    lid=np.exp(-((y-line)/.00145)**2)*arc
    bags=np.exp(-((y-1.542-.006*(dx/.025)**2)/.0021)**2)*ramp(.026,.012,abs(dx))
    cheek=np.exp(-((u-.023+.34*(y-1.518))/.0038)**2)*ramp(.030,.010,abs(y-1.504))
    corners=np.exp(-((u-.027)/.006)**2-((y-1.489)/.004)**2)
    freckles=np.sin(1401*x+7*np.sin(y*811))*np.sin(1041*y+282*z)
    tone=1-.44*lid-front*(.132*bags+.145*cheek+.25*corners)
    tone+=.064*freckles*ramp(1.439,1.483,y)*ramp(1.575,1.55,y)*front
    unique,ids,back=np.unique(v.round(7),axis=0,return_index=True,return_inverse=True)
    back=back.ravel()
    edges=back[f][:,[0,1,1,2,2,0]].reshape(-1,2)
    count=np.bincount(edges[:,0])
    mean=n[ids]
    for _ in range(5):
        delta=np.zeros_like(mean)
        np.add.at(delta,edges[:,0],mean[edges[:,1]])
        mean+=.63*(delta/np.maximum(count[:,None],1)-mean)
    hair=np.maximum(ramp(1.577,1.601,y),ramp(.005,-.102,z)*ramp(1.465,1.528,y))
    n=n+.56*hair[:,None]*(mean[back]-n)
    return np.repeat(tone[:,None],3,axis=1),n/np.maximum(1.e-12,np.linalg.norm(n,axis=1)[:,None])


def expression(model,v,f,w,rig):
    from contact import pads
    x,y,z=v.T
    radius=np.abs(abs(x)-.032)
    front=ramp(.045,.059,z)
    eyes=ramp(.019,.013,radius)*ramp(.016,.009,abs(y-1.555))*front
    blink,smile,read,glance=[np.zeros_like(v) for _ in range(4)]
    fold=.0021*(radius/.018)**2
    blink[:,1]=(1.552+fold-y)*eyes*.841
    # Follow the curved orbital front so the closing line remains readable
    # even when her head tips towards the basket.
    blink[:,2]=(.0011-.385*(y-1.555))*eyes
    lip=ramp(.022,.006,abs(y-1.489))*ramp(.031,.007,abs(abs(x)-.028))*front
    smile[:,1]=.0036*lip+.0017*ramp(.026,.008,abs(y-1.576))*ramp(.021,.004,radius)*front
    smile[:,0]=np.sign(x)*.0021*lip
    smile[:,2]=-.001*lip
    read[:,1]=(-.0054-.18*(y-1.555))*eyes
    glance[:,0]=.0035*eyes
    mesh=model.data['meshes'][0]
    keys=dict(Blink=blink,Smile=smile,Read=read,Glance=glance,Pressure=pads(rig,v,f,w))
    mesh.update(weights=[0]*len(keys),extras=dict(targetNames=list(keys)))
    targets=mesh['primitives'][0]['targets']=[]
    for delta in keys.values():
        ids=np.flatnonzero(np.any(delta!=0,axis=1)).astype('<u4')
        record=dict(count=len(ids),indices=dict(bufferView=model.view(ids.tobytes()),componentType=5125),
                    values=dict(bufferView=model.view(delta[ids].astype('<f4').tobytes())))
        targets.append(dict(POSITION=len(model.data['accessors'])))
        model.data['accessors'].append(dict(type='VEC3',count=len(v),componentType=5126,
            sparse=record,min=delta.min(0).tolist(),max=delta.max(0).tolist()))


def portrait(model,rig,src):
    g=src[0]
    v,f,w,uv,n=fit(rig,src)
    assert not model.data['meshes']
    for rec in g.data['images']:
        model.data['images'].append(dict(rec,bufferView=model.view(g.view(rec['bufferView']))))
    model.data['textures']=g.data['textures'].copy()
    if 'samplers' in g.data:model.data['samplers']=g.data['samplers'].copy()
    model.data['materials'].append(dict(g.data['materials'][0],name='Ida / fitting'))
    color,n=character_detail(v,f,n)
    model.mesh('Ida',v,f,w,0,uv,n,color=color)
    expression(model,v,f,w,rig)
    return v,f,w,uv,n
