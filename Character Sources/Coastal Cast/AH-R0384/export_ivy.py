"""One streaming artifact for Ivy. The jacket cache is separate for direct audit."""
import hashlib
import json
import struct
import sys

import numpy as np
from PIL import Image

from performance import Ivy, ROOT, OUT, CACHE, FPS, SECONDS, source, SIDES
from cast import Export, rigid, ramp
from cutting import bind, encode, PRECISION
from fitting import legs, stance, surface, face_keys
from material import nylon, Trim, tile, weave
from patterns import shoes, trousers
import sleeve
from colour import shade


def operator(photo,rig,model,src):
    tee,w = bind(rig,False)
    fabric = tile(photo[261:369,235:271],384,384)
    jersey = model.material('Rose slub cotton',(255,244,240),.95,model.tex(weave(fabric,2.67,.044)))
    uv = tee.uv*np.array([1,.06])
    model.mesh('RoseTee',tee.v,tee.f,w,jersey,uv)
    # Indigo twill, with rear pocket stitching and faint wear at the knee.
    jeans = trousers(src[1],rig)
    x,y,z = jeans.v.T
    cuff = ramp(.318,.16,y)
    # Longer legs with a gentle break over the shoe, less slack at the heel.
    y -= .016*cuff
    y += .011*cuff*ramp(-.04,.023,z)
    x += .005*np.sign(x)*np.sin(9*y)*cuff
    x += (x-np.sign(x)*.125)*.145*cuff
    z += (z+.058)*.088*cuff
    z += .004*np.sin(y*68+1.3)*cuff
    above = ramp(.77,.92,y)
    x *= 1-.352*ramp(.61,.937,y)**1.25
    x *= 1+.016*np.exp(-((y-.713)/.058)**2)
    x *= 1-.076*np.exp(-((y-.787)/.048)**2)
    z += (-.030-z)*(.405*above+.164*ramp(.706,.783,y)*(1-above))
    y -= .093*above
    # Round the high lateral seam where both leg tubes meet the waistband.
    outer = (abs(x)>.146)&(y>.63)&(y<.825)
    x[outer] -= np.sign(x[outer])*.005*ramp(.145,.179,abs(x[outer]))*ramp(.63,.69,y[outer])*ramp(.795,.736,y[outer])
    denim = tile(photo[520:617,196:238],640,1024)
    yy = np.linspace(475,870,512)
    for i in range(2):
        for j in range(2):
            mid = [[208,317],[766,658]][i][j]
            width = np.interp(yy,[475,548,666,770,868],[44,42,36,28,25])
            u = np.linspace(-1,1,314)
            a = mid + width[:,None]*u[None]*(1 if i==0 else -1)
            a += np.interp(yy,[475,650,870],[0,5,12])[:,None]*(1 if i==0 else -1)*(1 if j else -1)
            b = np.broadcast_to(yy[:,None],a.shape)
            from material import remap
            denim[512*i:512*(i+1),320*j+3:320*j+317] = remap(photo,a,b)
    bad = denim[:,:,0].astype('i')>denim[:,:,2].astype('i')+5
    denim[bad] = tile(photo[521:580,192:229],640,1024)[bad]
    mat = model.material('Washed denim',(232,237,248),.9,model.tex(weave(denim,2.48,.07)))
    mid = np.sign(x)*np.interp(y,[.1,.46,.82],[.124,.103,.089])
    u = np.where(x>0,.75,.25)+np.clip((x-mid)*2.54,-.236,.236)
    v = np.clip((.871-y)/.782,.013,.975)*.5
    centre = jeans.v[jeans.f].mean(1)
    back = centre[:,2]<np.interp(centre[:,1],[.1,.33,.51,.8],[-.052,-.061,-.037,-.021])
    duplicate,inv = np.unique(jeans.f[back],return_inverse=True)
    faces = jeans.f.copy()
    faces[back] = inv.reshape(-1,3)+len(x)
    ids = np.r_[np.arange(len(x)),duplicate]
    tex = np.stack([u[ids],v[ids]],1)
    tex[len(x):,1]+=.5
    model.mesh('Jeans',stance(jeans.v[ids]),faces,rigid(len(ids),rig.id['Pelvis']),mat,tex,color=jeans.c[ids])
    # The two lasts follow the measured length and toe direction of the scan.
    leather,rubber,socks,lace,eyelets = shoes(src[1],rig)
    worn = model.tex(weave(tile(photo[888:907,184:213],256,192),2.71,.045))
    suede = model.material('Charcoal suede',(213,215,216),.81,worn)
    sole = model.material('Crepe rubber',(44,41,36),.86)
    stock = model.material('Slate rib',(56,56,62),.98)
    braid = model.material('Black cotton',(63,55,51),.79)
    brass = model.material('Blackened bronze',(106,92,69),.51,metal=.43)
    for item,name,material in [(leather,'Shoes',suede),(rubber,'Soles',sole),(socks,'Socks',stock),
                               (lace,'Laces',braid),(eyelets,'Eyelets',brass)]:
        # Lightly asymmetric ankle centres and a rounded toe spring.
        for s in [-1,1]:
            select = item.v[:,0]*s>0
            foot = item.v[select]
            centre = rig.legs[s][2]
            foot[:,0] += (centre[0]-foot[:,0])*.084
            foot[:,2] += (centre[2]+.052-foot[:,2])*.056
            toe = ramp(.070,.153,foot[:,2])
            foot[:,1] -= np.minimum(foot[:,1]*.235,.0065)
            foot[:,1] += .006*toe+.003*ramp(-.086,-.125,foot[:,2])
            if item is leather:
                item.c[select] *= (1+.19*toe)[:,None]
            item.v[select] = foot
        joints,mass = rigid(len(item.v),rig.id['AnkleL'])
        joints[item.v[:,0]<0] = rig.id['AnkleR']
        model.mesh(name,stance(item.v),item.f,(joints,mass),material,item.uv,color=item.c)


def weatherproof(photo,rig,model):
    jacket,_ = bind(rig,True)
    samples,faces,uv = Trim(jacket,np.load(CACHE/'fitted.npy')).output()
    rest,q = encode(samples)
    payload = q.tobytes()
    revision = int.from_bytes(hashlib.sha256(payload).digest()[:4],'little')
    (OUT/'nylon.bin').write_bytes(struct.pack('<I',revision)+payload)
    bones = list(rig.controls(0)[0])
    track = []
    for i in range(FPS*SECONDS):
        pose,delta = rig.controls(i/FPS)
        track.append(np.round(np.array([delta,*[pose[k] for k in bones]]).ravel(),7).tolist())
    control = dict(track=track,bones=bones,revision=revision,hz=FPS,units=PRECISION)
    mat = model.material('Pieced nylon',(255,248,245),.72,model.tex(nylon(photo)))
    model.mesh('Windbreaker',rest,faces,rigid(len(rest),rig.id['Root']),mat,uv,extra=control)


def build():
    OUT.mkdir(exist_ok=True,parents=True)
    source_data = source()
    receipt = json.loads((ROOT/'generation.json').read_text())
    assert receipt['sha256']==source_data[0].sha
    assert receipt['viewSHA256']==[hashlib.sha256((ROOT/'References'/p).read_bytes()).hexdigest()
                                  for p in ['front.png','back.png']]
    rig = Ivy()
    legs(rig,source_data[1])
    model = Export(rig)
    model.data['asset'] = dict(version='2.0',generator='Commonstreet / Coastal Cast / Ivy Knight')
    if '--cached' in sys.argv:
        data = np.load(CACHE/'surface.npz')
        p,f,j,a,uv,n = [data[k] for k in ('v','f','j','w','uv','n')]
    else:
        p,f,(j,a),uv,n = surface(rig,source_data)
        np.savez(CACHE/'surface.npz',v=p,f=f,j=j,w=a,uv=uv,n=n)
    model.mesh('Ivy',p,f,(j,a),shade(model,source_data[0],p,f,uv),uv,n)
    face_keys(model,p)
    from finish import tube
    from cast import Panel
    locks = Panel()
    rng = np.random.default_rng(384)
    # Add fine, irregular tapered ends to the existing scanned waves. Both
    # ends sit close to hair; vary the lengths and fall at the two temples.
    t = np.linspace(0,1,22)
    for s in (-1,1):
        for i in range(5):
            phase = (i+rng.random())/5
            start = np.array([s*.067,1.598+.026*phase,-.073+.117*phase])
            dx = s*(.021+.011*rng.random())*np.sin((2.38+.46*rng.random())*t)+.002*np.sin(11*t)
            dy = -(.063+.026*rng.random())*t + .007*np.sin(5*t)
            dz = .008*np.sin(9*t+phase*3)
            tube(locks,start+np.stack([dx,dy,dz],1),rng.uniform(.00034,.00055),rng.uniform(.7,1.26),3)
    locks.finish()
    brown = model.material('Loose waves',(75,53,39),.82)
    model.mesh('Wisps',locks.v,locks.f,rigid(len(locks.v),rig.id['Waves']),brown,locks.uv,color=locks.c)
    photo = np.asarray(Image.open(ROOT/'References/outfit.png').convert('RGB'))
    operator(photo,rig,model,source_data)
    sleeve.build(model,rig)
    weatherproof(photo,rig,model)
    model.save(OUT/'ivy.glb')
    counts = {m['name']:model.data['accessors'][m['primitives'][0]['indices']]['count']//3
              for m in model.data['meshes']}
    print(counts,sum(counts.values()))


if __name__=='__main__': build()
