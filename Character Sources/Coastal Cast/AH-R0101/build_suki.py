"""Assemble Suki's own shoulder pose, ten samples and cardigan in one game pair."""
import hashlib
import json
import struct
import sys
from PIL import Image

from bench import *
from anatomy import fit, legs
from fitting import face_keys
from cast import Export
from colour import source_map
from cardigan import pattern, encode, UNITS
from wardrobe import Plum, wardrobe, rib
import fan


def skin_material(model,g,p,f,uv):
    # Re-register expression landmarks against the exact matched portrait.
    # Rasterise only the frontal face into the original scan's UV intervals.
    material=g.data['materials'][0]
    original=np.array(source_map(g,material['pbrMetallicRoughness']['baseColorTexture']))
    untouched=original.copy()
    px=uv*np.array(original.shape[:2][::-1])-.5
    front=np.asarray(Image.open(ROOT/'References/front.png').convert('RGB'))
    selected=(p[:,1]>1.384)&(p[:,1]<1.607)&(abs(p[:,0])<.084)&(p[:,2]>.008)
    marks=[1.391,1.419,1.458,1.486,1.531,1.566,1.605]
    photo=[277,246,211,184,145,112,79]
    for face in f[selected[f].any(1)]:
        a,b,c=px[face]
        triangle=px[face]
        start=np.maximum(np.floor(triangle.min(0)-1).astype(int),0)
        end=np.minimum(np.ceil(triangle.max(0)+1).astype(int),original.shape[:2][::-1])
        u,v=b-a,c-a
        det=u[0]*v[1]-v[0]*u[1]
        if abs(det)<1.e-7:continue
        j,i=np.ogrid[start[1]:end[1],start[0]:end[0]]
        alpha=((i-a[0])*v[1]-(j-a[1])*v[0])/det
        beta=((j-a[1])*u[0]-(i-a[0])*u[1])/det
        yy,xx=np.where((alpha>-.115)&(beta>-.115)&(alpha+beta<1.115))
        if not len(yy):continue
        m,l,k=p[face]
        x,y,z=(m+alpha[yy,xx,None]*(l-m)+beta[yy,xx,None]*(k-m)).T
        fx=511.5+944*x
        fy=np.interp(y,marks,photo)
        i=fx.astype('i')
        j=fy.astype('i')
        du=(fx-i)[:,None]
        dv=(fy-j)[:,None]
        color=((1-dv)*((1-du)*front[j,i]+du*front[j,i+1])+
               dv*((1-du)*front[j+1,i]+du*front[j+1,i+1]))
        light=np.array([195,145,118])
        weight=ramp(.007,.044,z)*ramp(.081,.057,abs(x))*ramp(1.410,1.448,y)*ramp(1.606,1.576,y)
        mirror=front[j,np.clip(1023-i,0,1023)]
        soft=ramp(.077,.034,abs(x))*ramp(1.427,1.447,y)*ramp(1.537,1.503,y)
        color+=(mirror-color)*(.29*soft[:,None])
        color+=(light-color)*(.084+.30*ramp(190,227,color.mean(1))[:,None])
        row=yy+start[1]
        col=xx+start[0]
        original[row,col]=np.clip((1-weight[:,None])*untouched[row,col]+color*weight[:,None],0,255)
    mat=dict(name='Suki / salon light',pbrMetallicRoughness=dict(
        baseColorTexture=model.tex(Image.fromarray(original)),metallicFactor=0,roughnessFactor=.75))
    if 'normalTexture' in material:
        mat['normalTexture']=dict(**model.tex(source_map(g,material['normalTexture']),1024),scale=.42)
    model.data['materials'].append(mat)
    return len(model.data['materials'])-1


def face(model,p):
    # The shared four sparse controls use a local 1.573 m eye centre and
    # 1.503 m mouth centre. Rebase them on Suki's measured 1.531/1.458 m.
    calibrated=p.copy()
    calibrated[:,1]+=np.interp(p[:,1],[1.458,1.531],[.045,.042])
    calibrated[:,0]*=1.067
    face_keys(model,calibrated)


def earrings(model,rig):
    item=fan.Part(np.zeros(3))
    item.bone=rig.id['Head']
    a=np.arange(10)*np.pi/5
    for s,label in SIDES:
        item.centre=np.array([s*.074,1.498,-.015])
        fan.flat_shape(item,.0037*np.cos(a),.0037*np.sin(a),0,
                       [(-.002,.6,.69),(.0008,1,1),(.0027,.72,1.18),(.0033,.27,1.34)])
    item.output(model,'Studs',model.material('Warm brass',(218,166,97),.37,metal=.47))


def build():
    src=source()
    receipt=json.loads((ROOT/'generation.json').read_text())
    assert receipt['sha256']==src[0].sha
    assert receipt['viewSHA256']==[hashlib.sha256((ROOT/'References'/f).read_bytes()).hexdigest()
                                   for f in ['front.png','back.png']]
    rig=Suki()
    legs(rig,src[1])
    p,f,w,uv,n=fit(rig,src)
    model=Export(rig)
    model.data['asset']=dict(version='2.0',generator='Commonstreet / Verve / Suki Mossman')
    model.mesh('Suki',p,f,w,skin_material(model,src[0],p,f,uv),uv,n)
    face(model,p)
    earrings(model,rig)
    photo=np.asarray(Image.open(ROOT/'References/outfit.png').convert('RGB'))
    wardrobe(model,rig,src,photo)
    fan.build(model,rig)
    jacket,_=pattern(rig,True)
    material=Plum(jacket,np.load(CACHE/'drape.npy'))
    positions,faces,uv=material.output()
    rest,q=encode(positions)
    blob=q.tobytes()
    tag=int.from_bytes(hashlib.sha256(blob).digest()[:4],'little')
    controls=list(rig.controls(0)[0])
    frames=[]
    for i in range(FPS*SECONDS):
        keys,offset=rig.controls(i/FPS)
        frames.append(np.round(np.array([offset,*[keys[k] for k in controls]]).ravel(),7).tolist())
    info=dict(order=controls,frames=frames,tag=tag,units=UNITS,fps=FPS,shades=SHADES,aisleYaw=AISLE_YAW)
    plum=model.material('Aubergine rib',(244,237,244),.93,model.tex(rib(photo)))
    model.mesh('Cardigan',rest,faces,rigid(len(rest),1),plum,uv,extra=info)
    OUT.mkdir(parents=True,exist_ok=True)
    model.save(OUT/'suki.glb')
    (OUT/'jacket.bin').write_bytes(struct.pack('<I',tag)+blob)
    print('joints',len(rig.nodes)-1,'triangles',sum(model.data['accessors'][m['primitives'][0]['indices']]['count']//3 for m in model.data['meshes']))


if __name__=='__main__': build()
