"""Final garment parts and individual details, all dimensions in metres."""
import numpy as np

from actor import SIDES
from cast import Panel, ramp, unit, rigid, rotation
from patterns import trousers, shoes
from swatches import cargo_atlas, knit_atlas, photograph, tile, weave


def stance(p):
    # Left foot forward, right heel turned out. Rotate around the ankle before
    # introducing the small knee offset, with no change to support height.
    v = np.array(p, copy=True)
    for s, label in SIDES:
        mask = v[:,0]*s>0
        q = v[mask]
        height = q[:,1]
        pivot = np.array([s*.115,0,-.066])
        yaw = rotation(y=.136 if s>0 else -.215)
        twist = ramp(.59,.165,height)
        q += (((q-pivot)@yaw.T+pivot)-q)*twist[:,None]
        q[:,2] += (.036 if s>0 else -.037)*ramp(.79,.34,height)+.026*np.exp(-((height-.488)/.143)**2)
        q[:,0] += (.018 if s>0 else -.009)*ramp(.7,.21,height)
        v[mask] = q
    return v


def stance_rig(rig):
    for _, label in SIDES:
        for part in ['Knee','Ankle','Toe']:
            i = rig.id[part+label]
            rig.points[i] = stance(rig.points[i:i+1])[0]
            rig.nodes[i]['translation'] = (rig.points[i]-rig.points[rig.parent[i]]).tolist()
    rig.bind()


def parts(rig, model, source, knit, weights):
    grain = model.tex(knit_atlas())
    wool = model.material('Marled wool',(255,245,242),.96,grain)
    uv = knit.uv.copy()
    uv[:, 1] *= .047
    model.mesh('Wool',knit.v,knit.f,weights,wool,uv,color=knit.c)
    # Bias-cut shirttail protrudes below the ribbing of the inner layer.
    flannel = Panel()
    a = np.arange(44)*np.pi/22
    for i, h in enumerate([.797,.802,.843,.861,.881]):
        wave = .011*np.cos(a*3) + .009*np.cos(a*5)
        points = np.stack([(.181+.002*np.cos(i))*np.sin(a), h+wave*.57, -.032+.128*np.cos(a)],axis=1)
        row = flannel.row(points, i*.15, .73 if i==0 else 1)
        if i: flannel.join(last,row)
        last = row
    flannel.finish()
    checks = tile(photograph()[822:837,434:484],256,128)
    mat = model.material('Worn plaid',(231,225,220),.92,model.tex(weave(checks,2.2)))
    model.mesh('Shirttail',flannel.v,flannel.f,rigid(len(flannel.v),rig.id['Pelvis']),
               mat,flannel.uv*[3,1], color=flannel.c)
    # The block's knee sits 11 mm above Miro's. Retain fitted cross-sections,
    # then lower the crotch bridge, slim the waist and add a rolled cuff.
    twill = trousers(source, rig)
    x,y,z = twill.v.T
    x *= 1-.164*ramp(.628,.855,y)
    z += -.013*ramp(.67,.855,y)+(-.017-z)*.099*ramp(.664,.852,y)
    y -= .032*ramp(.621,.815,y)
    inset = ramp(.825,.941,y)
    x *= 1-.123*inset
    z += (-.031-z)*.245*inset
    cuff = ramp(.169,.151,y)
    for s,label in SIDES:
        mask = x*s>0
        anchor = rig.legs[s][2]
        x[mask] += (x[mask]-anchor[0])*.16*cuff[mask]
        z[mask] += (z[mask]-anchor[2])*.08*cuff[mask]
    # A cargo pocket on the left thigh. The turned edge and flap overlap.
    patch = Panel()
    for lo,hi,depth in [(.50,.689,.010),(.644,.702,.017)]:
        for j,h in enumerate(np.linspace(lo,hi,8)):
            heights = twill.v[(x>0)&(abs(y-h)<.025)]
            cx,_,cz = (heights.max(0)+heights.min(0))/2
            rx,_,rz = (heights.max(0)-heights.min(0))/2
            u = np.linspace(0,1,12)
            a = .54+1.49*u
            q = depth*(.12+.88*np.sin(np.pi*u)**.38*np.sin(np.pi*j/7)**.3)
            row = patch.row(np.stack([cx+(rx+q)*np.sin(a), h-.006*np.sin(np.pi*u), cz+(rz+q)*np.cos(a)],1),
                            h, .57 if j==0 or j==7 else 1)
            if j: patch.join(last,row,False)
            last = row
    patch.finish()
    # Shared original twill stock with the photographed hand repair mapped to
    # the right knee. No faces from the casting photo appear on this texture.
    def map_twill(points):
        x,y,z=points.T
        mid = np.sign(x)*np.interp(y,[.12,.4,.53,.82],[.115,.11,.094,.097])
        h = np.clip((.86-y)/.735,0,1)
        return np.stack([np.where(x>0,.75,.25)+np.clip((x-mid)*1.68,-.211,.211),h*.497],1)
    cotton = model.material('Olive duck',(255,255,247),.91,model.tex(cargo_atlas()))
    # Duplicate the seam corners to give the rear panels independent UVs.
    centre = twill.v[twill.f].mean(1)
    rear = centre[:,2] < np.interp(centre[:,1],[.12,.39,.54,.79],[-.066,-.074,-.036,-.023])
    faces = twill.f.copy()
    extra,inv = np.unique(faces[rear],return_inverse=True)
    faces[rear] = inv.reshape(-1,3)+len(y)
    ids = np.r_[np.arange(len(y)),extra]
    uv = map_twill(twill.v[ids])
    uv[len(y):,1] += .5
    model.mesh('Cargo',stance(twill.v[ids]),faces,rigid(len(ids),rig.id['Pelvis']),cotton,uv,color=twill.c[ids])
    model.mesh('Pocket',stance(patch.v),patch.f,rigid(len(patch.v),rig.id['HipL']),cotton,map_twill(patch.v),color=patch.c)
    # The shared boot block is built on Miro's own toe angles and foot lengths.
    leather, sole, sock, laces, eyelets = shoes(source, rig)
    hide = tile(photograph()[1463:1493,361:413],256,128)
    calf = model.material('Scuffed leather',(247,233,215),.64,model.tex(weave(hide,2.8)))
    rubber = model.material('Oiled rubber',(50,42,36),.82)
    braid = model.material('Flat cotton braid',(133,102,76),.9)
    brass = model.material('Antique brass',(192,142,88),.46,metal=.48)
    for name,panel,mat in [('Boots',leather,calf),('Soles',sole,rubber),('Socks',sock,wool),
                           ('Laces',laces,braid),('Eyelets',eyelets,brass)]:
        joints,amounts = rigid(len(panel.v),rig.id['AnkleL'])
        joints[panel.v[:,0]<0] = rig.id['AnkleR']
        model.mesh(name,stance(panel.v),panel.f,(joints,amounts),mat,panel.uv,color=panel.c)
    token(rig, model, brass)


def tube(panel, points, radius, shade, sides=5):
    a = np.arange(sides)*2*np.pi/sides
    last = None
    prev = np.array([0.,1,0])
    for i,(pt,step) in enumerate(zip(points,np.gradient(points,axis=0))):
        direction = unit(step)
        if abs(direction@prev)>.98: prev=np.array([1.,0,0])
        u = unit(np.cross(direction,prev))
        prev = unit(np.cross(u,direction))
        thickness = radius*(1-.94*ramp(.55,1,i/(len(points)-1))) if sides==3 else radius
        row = panel.row(pt+np.outer(thickness*np.cos(a),prev)+np.outer(thickness*np.sin(a),u),i,shade)
        if last: panel.join(last,row)
        last = row


def token(rig, model, mat):
    out = Panel()
    a = np.arange(24)*np.pi/12
    for i,(z,r,c) in enumerate([(.008,.001,.64),(.008,.014,.76),(.009,.015,1.38),(.011,.015,1),
                                 (.012,.014,1.3),(.0115,.012,.73),(.0115,.004,.83),(.012,.003,.54)]):
        row = out.row(np.stack([r*np.cos(a), -.076+r*np.sin(a),np.full_like(a,z+.013)],1),z,c)
        if i: out.join(last,row)
        last = row
    t = np.linspace(0,1,18)
    for s in (-1,1):
        tube(out,np.stack([s*(.002+.003*np.sin(np.pi*t)), -.063*t, .001+.022*t],1),.0017,.74)
    out.finish()
    model.mesh('Token',out.v,out.f,rigid(len(out.v),rig.id['Zip']),mat,out.uv,color=out.c)


def curls(rig, model):
    rng = np.random.default_rng(46)
    out = Panel()
    # Broken outlines on the puff, including two tapered wisps by each ear.
    for j in range(8):
        a = rng.uniform(-np.pi,np.pi)
        u = np.array([np.sin(a),0,np.cos(a)])
        v = np.array([np.cos(a),0,-np.sin(a)])
        t = np.linspace(0,1,36)
        angle = t*rng.uniform(8,19)+a
        radius = .005+rng.uniform(0,.007)
        length = rng.uniform(.015,.031)
        start = np.array([0,1.676,-.022])+.053*u
        points = (start+np.outer(length*t+radius*np.sin(angle),u)+np.outer(radius*np.cos(angle),v)
                  +np.outer((.034+rng.uniform(-.008,.008))*np.sin(2.9*t)-.016*t,[0,1,0]))
        tube(out,points,rng.uniform(.00039,.00049),rng.uniform(.9,1.55),3)
    for s,label in SIDES:
        for j in range(2):
            t = np.linspace(0,1,64)
            a = t*(18+s+j)+j+np.sin(t*9)
            points = np.stack([s*(.064+.019*t+.0037*np.sin(a)),1.621-(.097+.017*j)*t,
                               .003+.008*np.cos(a)+.023*j+ .006*t],1)
            tube(out,points,.00041,.94,3)
    out.finish()
    hair = model.material('Chestnut tendrils',(81,52,36),.77)
    model.mesh('Curls',out.v,out.f,rigid(len(out.v),rig.id['Puff']),hair,out.uv,color=out.c)
