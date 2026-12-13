"""Fit the actual scan, rest landmarks and both grips to the back of the record."""
import numpy as np
from performance import WIDTH, THICKNESS, SIDES, OFFER, DIGITS, wrist
from cast import center, compact, normals, ramp
from reduce import trim


def stance(v):
    q = v.copy()
    x,y,z = q.T
    z += np.where(x>0,-.026,.030)*ramp(.76,.21,y)
    x += .009*ramp(.811,.52,y)*ramp(.081,.18,y)
    return q


def legs(rig,v):
    rig.points = list(rig.points)
    for s,label in SIDES:
        side = v[(s*v[:,0]>.004)&(s*v[:,0]<.247)]
        def at(height): return center(side[abs(side[:,1]-height)<.011])
        points = np.array([[s*.093,.884,-.035],at(.504),at(.118),at(.056)])
        foot = side[side[:,1]<.061]
        points[2,2] = foot[:,2].min()+.056
        points[3] = center(foot[foot[:,2]>.066])
        rig.legs[s] = points
        for name,p in zip(['Hip','Knee','Ankle','Toe'],stance(points)):
            rig.bone(name+label,('Pelvis' if name=='Hip' else {'Knee':'Hip','Ankle':'Knee','Toe':'Ankle'}[name]+label),p)
    rig.bind()


def grip(p,s,rig):
    # In the source the palm is turned toward the thigh. In the counter frame
    # the same thumb passes behind the sleeve while four finger pads wrap the edge.
    x,y,z = p.T
    x = x*s
    u = .898-y
    v = z+.003
    rest = .354+.367*u-.011*ramp(.121,.168,u)
    depth = (x-rest)*.86
    thumb = ramp(.378,.351,x)*ramp(-.005,.019,v)*ramp(.031,.074,u)
    angle = np.clip((u-.091)/.034,0,1.82)
    tail = np.maximum(0,u-.091-.034*1.82)
    radius = .034+depth
    side = .194+np.cos(angle)*radius-.034-np.sin(angle)*tail
    forward = -.103+np.minimum(u,.091)+radius*np.sin(angle)+tail*np.cos(angle)
    # The thumb opposes the other four fingers. Fit the opposing pads to the
    # raised board, including the 2.5 mm half-thickness.
    side += (.161+.72*(x-.351)-side)*thumb
    forward += (-.029+.490*(u-.068)-forward)*thumb
    # Route the web of the thumb around the edge before either broad pad
    # reaches the printed faces. Keep each connected fold on its natural side.
    web = ramp(.036,.009,abs(forward))
    side += np.maximum(0,.170-side)*web*ramp(.96,.33,thumb)*ramp(.128,.082,u)
    side += np.maximum(0,.164-side)*ramp(.011,.004,abs(forward))*ramp(.96,.70,thumb)*ramp(.132,.096,u)
    inside = ramp(.170,.159,side)
    front = ramp(.116,.163,u)*ramp(.40,.02,thumb)
    forward -= .008*front
    lead = (u>.098)&(thumb<.51)
    sign = np.where(lead,1.,-1.)
    forward += inside*sign*np.maximum(0,.00278-sign*forward)
    side += np.maximum(0,.166-side)*ramp(.11,.088,u)*ramp(.99,.45,thumb)
    # Keep the wrist inside the elastic sleeve, following the radius bone.
    entry = ramp(.076,.010,u)
    side = .194+(side-.194)*(1-.37*entry)-.241*np.minimum(u,0)
    high = v*(.91-.37*entry)+.007*ramp(0,.089,u)
    high -= entry*np.minimum(u,0)*.1
    # The first and third pads lead by different amounts on each hand.
    tip = ramp(.096,.165,u)*ramp(.6,.1,thumb)
    side += tip*(.004*np.sin(v*110+.35*s)+.006*ramp(-.010,-.035,v))
    high += tip*(.0035*np.cos(66*v)+.002*s)
    hand = np.stack([s*side,high+wrist(s)[1],forward],1)+OFFER
    elbow,wr = rig.arms[s][1:3]
    fore = (wr-elbow)/np.linalg.norm(wr-elbow)
    centre = wr+np.outer(u,fore)
    radial = hand-centre
    radial -= np.outer(radial@fore,fore)
    factor = np.minimum(1,.0265/np.maximum(1.e-8,np.linalg.norm(radial,axis=1)))
    fitted = centre+factor[:,None]*radial
    return hand+ramp(.051,.011,u)[:,None]*(fitted-hand)


def digit_weights(rig,points,s,label):
    ids = [rig.id[name+label+str(k)] for name in DIGITS for k in [1,2,3]]
    delta = points[:,None]-rig.points[ids]
    response = np.exp(-.5*np.sum((delta/[.013,.010,.010])**2,axis=2))
    active = ramp(.330,.391,points[:,2])
    w = np.zeros((len(points),len(rig.nodes)))
    palm = ramp(.305,.361,points[:,2])
    w[:,rig.id['Hand'+label]] = (1-active)*palm
    w[:,rig.id['Elbow'+label]] = (1-active)*(1-palm)
    w[:,ids] = active[:,None]*response/response.sum(1,keepdims=True)
    return compact(w)


def surface(rig,src):
    g,v,n,uv,tri = src
    x,y,z=v.T
    hands = (abs(x)>.30)&(y<.936)
    head = y>1.368
    active = hands|head
    faces = tri[active[tri].all(1)]
    ids,inv = np.unique(faces,return_inverse=True)
    p = v[ids].copy()
    x,y,z = p.T
    # Preserve the original eyes, cheekbones and smile creases. Reduce interior
    # edges on the dense back and crown; no reprojection or face resampling.
    hair = ((y>1.61)|((z<.021)&(y>1.432))|((abs(x)>.085)&(y>1.473)))
    f = trim(p,inv.reshape(-1,3),uv[ids],hair,.0061,rounds=22)
    keep,inv = np.unique(f,return_inverse=True)
    p = p[keep]
    ids = ids[keep]
    x,y,z=p.T
    f = inv.reshape(-1,3).astype('i')
    high = ramp(1.12,1.20,y)
    y += high*.029
    neck = ramp(1.465,1.41,y)*high
    radius = np.maximum(.0001,np.hypot(x,z+.045))
    amount = np.maximum(0,1-.049/radius)*ramp(1.475,1.448,y)*high
    x *= 1-amount
    z += (-.045-z)*amount
    # Pull only the nape of the hair up under the rear hood, preserving its
    # short uneven surface at the temples.
    nape = ramp(-.065,-.109,z)*ramp(1.557,1.457,y)
    y += .035*nape
    tips = ramp(.087,.122,abs(x))*ramp(1.426,1.488,y)*ramp(1.679,1.607,y)
    x *= 1-.083*tips
    y -= .010*tips
    # Soften the hard bridge and angular wing inherited from the scan.
    nose = ramp(.032,.009,abs(x))*ramp(.041,.013,abs(y-1.531))*ramp(.061,.089,z)
    z -= .0083*nose
    y += .0021*nose
    x *= 1-.043*nose
    arm = np.flatnonzero(y<1.)
    w = np.zeros((len(p),len(rig.nodes)))
    chin = ramp(1.455,1.505,y+.041*ramp(.001,.043,z))
    throat = ramp(1.393,1.457,y)
    waves = ramp(1.60,1.684,y)*ramp(.098,.041,z)
    w[:,rig.id['Chest']] = (1-throat)*(1-chin)
    w[:,rig.id['Neck']] = throat*(1-chin)
    w[:,rig.id['Head']] = chin-waves
    w[:,rig.id['Waves']] = waves
    j,a = compact(w)
    for s,label in SIDES:
        selected = arm[x[arm]*s>0]
        p[selected] = grip(p[selected],s,rig)
        j[selected],a[selected] = digit_weights(rig,p[selected],s,label)
    # Smooth the fingertip facets over welded scan seams. Constrain the
    # opposing pads to the original side of the printed sleeve at every step.
    welded,inv = np.unique(p.round(7),axis=0,return_inverse=True)
    inv = inv.reshape(-1)
    faces = inv[f]
    wx,wy,wz = welded.T
    moving = np.flatnonzero((wz>.344)&(wy<1.25))
    edges = faces[:,[0,1,1,2,2,0]].reshape(-1,2)
    edges = edges[wz[edges[:,0]]>.341]
    valence = np.maximum(np.bincount(edges[:,0],minlength=len(welded)),1)
    for _ in range(3):
        smooth = np.zeros_like(welded)
        np.add.at(smooth,edges[:,0],welded[edges[:,1]])
        q = welded[moving]
        original = q.copy()
        q += .24*(smooth[moving]/valence[moving,None]-q)
        near = (abs(q[:,0])<.1625)
        q[near,2] = OFFER[2]+np.sign(original[near,2]-OFFER[2])*np.maximum(.00278,abs(q[near,2]-OFFER[2]))
        welded[moving] = q
    p[arm] = welded[inv[arm]]
    fitted = normals(welded,faces)[inv]
    norm = n[ids].copy()
    norm[arm] = fitted[arm]
    norm += .72*nose[:,None]*(fitted-norm)
    return p,f,(j,a),uv[ids],norm


def face_keys(model,v):
    # Coordinate landmarks are shared with colour.shade's front registration.
    # Each iris centres on 1.573 m. The mouth corners are on 1.503 m.
    face = model.data['meshes'][0]
    x,y,z = v.T
    radial = abs(abs(x)-.032)
    front = ramp(.040,.052,z)
    eyes = ramp(.020,.011,radial)*ramp(.016,.009,abs(y-1.573))*front
    blink,smile,read,glance = [np.zeros_like(v) for _ in range(4)]
    blink[:,1] = (.0011*(radial/.018)**2 + 1.572-y)*eyes*.893
    blink[:,2] = .00063*eyes
    lip = ramp(.023,.005,abs(y-1.503))*ramp(.031,.007,abs(abs(x)-.028))*ramp(.043,.065,z)
    smile[:,1] = .0035*lip + .0019*ramp(.026,.008,abs(y-1.594))*ramp(.021,.004,radial)*front
    smile[:,0] = np.sign(x)*.0022*lip
    smile[:,2] = -.001*lip
    # Conjugate saccades precede the head turn. Partial lid closure while
    # looking down keeps the printed iris under the upper lid.
    read[:,1] = (-.0063-.29*(y-1.573))*eyes
    read[:,2] = -.00032*eyes
    glance[:,0] = .0036*eyes
    face.update(weights=[0]*4,extras=dict(targetNames=['Blink','Smile','Read','Glance']))
    # Most of the mesh is wavy hair and hands. Only store deltas for
    # vertices touched by the four facial expressions.
    def target(delta):
        indices = np.flatnonzero((delta!=0).any(1)).astype('<u4')
        values = delta[indices].astype('<f4')
        sparse = dict(count=len(indices),indices=dict(bufferView=model.view(indices.tobytes()),componentType=5125),
                      values=dict(bufferView=model.view(values.tobytes())))
        item = dict(type='VEC3',count=len(v),componentType=5126,sparse=sparse,
                    min=delta.min(0).tolist(),max=delta.max(0).tolist())
        model.data['accessors'].append(item)
        return dict(POSITION=len(model.data['accessors'])-1)
    face['primitives'][0]['targets'] = [target(q) for q in (blink,smile,read,glance)]
