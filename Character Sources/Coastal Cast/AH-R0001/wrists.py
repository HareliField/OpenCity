"""Join the short sleeve to Ida's original opened hand border."""
from movement import *


def seam(points,faces):
    """Trace oriented edges with a single incident surface triangle."""
    edge=faces[:,[0,1,1,2,2,0]].reshape(-1,2)
    links=set(map(tuple,edge))
    rim={x:y for x,y in links if (y,x) not in links}
    start=min(rim)
    loop=[start]
    for _ in range(len(rim)):
        a=rim[loop[-1]]
        if a==start:break
        loop.append(a)
    assert len(loop)==len(rim)
    return np.array(loop)


def join(model,rig,top,weights,arm,subject,source):
    from PIL import Image
    import io
    v,faces,jw,uv,scan_normals=subject
    chart=source.data['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
    image=source.data['images'][source.data['textures'][chart]['source']]
    colour=np.asarray(Image.open(io.BytesIO(source.view(image['bufferView']))).convert('RGB'))
    height,width=colour.shape[:2]
    # Keep the exact hand UV charts. Carry their edge tone and shading
    # normals onto the new forearm corners, across the UV boundary.
    def sample(indices):
        u,v=np.floor(uv[indices]*[width,height]).astype(int).T
        chart=colour[v%height,u%width].astype(float)
        return np.clip(chart,[139,81,61],[249,216,201])

    p,index,back=np.unique(v,axis=0,return_index=True,return_inverse=True)
    f=back.ravel()[faces]
    domain=arm[top.f].all(1)
    face=top.f[domain]
    for hoop in top.hoops:
        # Remove the last three construction rows. The real wrist occupies
        # this interval and every corner has a measured boundary weight.
        last=hoop['start']+18*32
        face=face[~((face>=last)&(face<last+3*32)).any(1)]
    ids,back=np.unique(face,return_inverse=True)
    faces=back.reshape(-1,3).tolist()
    points=top.v[ids].tolist()
    j,w=[x[ids].tolist() for x in weights]
    tone=np.broadcast_to([208.,155.,134.],(len(points),3)).copy().tolist()
    smooth=normals(top.v,top.f)[ids].tolist()

    for (s,label),hoop in zip(SIDES,top.hoops):
        chosen=(s*p[:,0]>0)&(p[:,1]<1.2)
        ends=seam(p,f[chosen[f].all(1)])
        # Following the hand's directed boundary makes the bridge share
        # every rim edge in the opposing direction.
        first=np.searchsorted(ids,hoop['start']+17*32+np.arange(32))
        desc=set(zip(first,np.roll(first,-1)))
        if not any((a,b) in desc for t in faces for a,b in zip(t,(t[1],t[2],t[0]))):
            first=first[::-1]
        first=first[::-1]
        tip=p[ends]
        a=top.v[ids[first]]
        k=np.argmin([np.mean(np.linalg.norm(a-tip[(n+np.round(np.arange(32)*len(tip)/32).astype(int))%len(tip)],axis=1)) for n in range(len(ends))])
        ends=np.roll(ends,-k+(2 if s<0 else 0))
        last=np.arange(len(ends))+len(points)
        points.extend(p[ends])
        j.extend(jw[0][index[ends]])
        w.extend(jw[1][index[ends]])
        skin_tone=sample(index[ends])
        tone.extend(skin_tone)
        smooth.extend(scan_normals[index[ends]])
        # A broad transition over the radial chart avoids dark tenting on
        # long triangles at the wrist while retaining scanner detail.
        mid=np.median(skin_tone,axis=0)
        for i,corner in enumerate(first):
            ring=int(ids[corner]-hoop['start'])%32
            match=skin_tone[round(i*len(ends)/32)%len(ends)]
            for step in range(12):
                k=np.searchsorted(ids,hoop['start']+(17-step)*32+ring)
                tone[k]=mid+.24*(match-mid)*ramp(4,0,step)

        n,m=0,0
        while n<len(first) or m<len(last):
            a,b=first[n%len(first)],last[m%len(last)]
            if (n+1)/len(first)<=(m+1)/len(last):
                faces.append([a,first[(n+1)%len(first)],b])
                n+=1
            else:
                faces.append([a,last[(m+1)%len(last)],b])
                m+=1
    # Soft microtexture comes from the interior of the matched forearm
    # photograph. Only the newly sewn rows need this additional UV set.
    photo=np.asarray(Image.open(ROOT/'References/front.png').convert('RGB'))
    h0,w0=photo.shape[:2]
    y0=np.arange(539,689)
    x0=np.rint(w0*(.752+.959*(y0/h0-.375))).astype(int)
    patch=photo[y0[:,None],x0[:,None]+np.arange(-11,12)].astype(float)
    texture=np.tile(np.vstack([np.hstack([patch,patch[:,::-1]]),
                               np.hstack([patch[::-1],patch[::-1,::-1]])]),(1,5,1))
    texture=214+1.42*(texture-texture.mean((0,1)))
    tex=model.tex(Image.fromarray(np.clip(texture,140,255).astype('uint8')))
    skin=model.material('Sun and soap',(255,255,255),.75,tex)
    # Use object-space position in the bind pose so the grain follows skin.

    v=np.asarray(points)
    # Use the bridge normal as a second estimate at the cut. A hand
    # normal alone is one-sided, especially near the web of the thumb.
    smooth=np.array(smooth)
    estimate=normals(v,np.asarray(faces))
    smooth+=.60*(estimate-smooth)
    edge=np.asarray(faces)[:,[0,1,1,2,2,0]].reshape(-1,2)
    count=np.bincount(edge[:,0])
    for _ in range(3):
        avg=np.zeros_like(smooth)
        np.add.at(avg,edge[:,0],smooth[edge[:,1]])
        smooth+=.48*(avg/count[:,None]-smooth)
    smooth/=np.maximum(np.linalg.norm(smooth,axis=1,keepdims=True),1.e-9)
    grain=np.random.default_rng(1).uniform(.962,1.04,(len(v),1))
    coords=np.stack([4.2*(abs(v[:,0])+.52*v[:,2]),4.7*(v[:,2]-v[:,1])],1)
    model.mesh('Forearms',v,np.array(faces,'i'),(np.array(j),np.array(w)),skin,
               uv=coords,n=smooth,color=(np.array(tone)/214.)**2.2*grain)


def weld_normals(model):
    """Give both sides of every cut the very same blended bind normal.

    Average the two surfaces at the shared boundary, including UV splits.
    Retain original triangles, UV islands, weights, positions and materials.
    """
    def field(name,key):
        mesh=next(row for row in model.data['meshes'] if row['name']==name)
        k=mesh['primitives'][0]['attributes'][key]
        a=model.data['accessors'][k]
        view=model.data['bufferViews'][a['bufferView']]
        return np.frombuffer(model.buf,'<f4',a['count']*3,view.get('byteOffset',0)).reshape(-1,3)
    av,bv=[field(name,'POSITION') for name in ('Ida','Forearms')]
    an,bn=[field(name,'NORMAL') for name in ('Ida','Forearms')]
    lookup={tuple(p):i for i,p in enumerate(bv)}
    rows=[(i,lookup[tuple(p)]) for i,p in enumerate(av) if p[1]<1.24 and tuple(p) in lookup]
    ia,ib=np.array(rows).T
    assert len(np.unique(ib))==88
    # Equal contributions per side, even at a UV split.
    hand=np.zeros_like(bn)
    np.add.at(hand,ib,an[ia])
    counts=np.bincount(ib,minlength=len(bv))
    ids=np.unique(ib)
    q=hand[ids]/counts[ids,None]+bn[ids]
    bn[ids]=q/np.linalg.norm(q,axis=1,keepdims=True)
    an[ia]=bn[ib]
