"""Coastal Player source pipeline. Run with python3 -B build.py."""
from package import HERE,STUDY,GAME,ASSET,GLB,Export
import json,hashlib,subprocess,sys
import numpy as np
from PIL import Image
from rig import Rig,unit
from tailoring import fabric,collar
from patterns import trousers,top,shoes

def zones(f,v,r):
    """Sort indices into outfit occlusion groups. No underlying surface is deleted."""
    point=v[f].mean(1)
    x,y,z=point.T
    flags=np.zeros(len(f),'i')
    sleeve=np.zeros(len(f),bool)
    cuff=np.zeros(len(f),bool)
    for s,(sh,el,wr,tip) in r.arms.items():
        # Extend the entire upper-arm section 92 mm past the sleeve seam.
        along=(point-sh)@unit(el-sh)
        radial=np.linalg.norm(point-sh-np.outer(along,unit(el-sh)),axis=1)
        sleeve|=(along>.131)&(radial<.100)&(x*s>.149)&(y>.69)
        sleeve|=(x*s>.278)&(y>.69)
        cuff|=((point-wr)@unit(wr-el)>-.125)&(x*s>.254)&(y>.69)
    body=(y<1.502)&(y>.959)&~sleeve
    body|=(y<1.533)&(z<0)&(abs(x)>.046)&~sleeve
    flags[body]|=1
    flags[(y<1.488)&(y>.928)&~cuff&((abs(x)>.092)|(z<.01))]|=2
    flags[(y<1.009)&(y>.154)&(abs(x)<.29)]|=4
    flags[y<.227]|=8
    flags[y<.119]|=16
    records=[];parts=[];start=0
    for bits in np.unique(flags):
        part=f[flags==bits]
        records.append([int(bits),start,part.size]);start+=part.size
        parts.append(part)
    return np.concatenate(parts),records

def twill():
    i,j=np.indices((512,512))
    grain=np.random.default_rng(36).normal(0,7,i.shape)
    field=235+grain+8*np.sin((i+j)*np.pi*.5)+5*np.sin(i*np.pi*.5)
    return Image.fromarray(np.clip(field,0,255).astype('uint8'))

def main():
    # The classic game runtime cannot import a script above the served root.
    # Keep the source performance helper in its native master directory.
    target=GAME/'js/residents/player-wardrobe.js'
    runtime=target.read_text()
    start=runtime.index('  // BEGIN performance.js')+len('  // BEGIN performance.js\n')
    end=runtime.index('  // END performance.js')
    compiled=runtime[:start]+(HERE/'performance.js').read_text()+runtime[end:]
    if compiled!=runtime:target.write_text(compiled)
    source=GLB(HERE/'source.glb')
    v,n,u,f=source.body()
    rig=Rig(v)
    out=Export(rig)
    cropped,z=zones(f,v,rig)
    out.mesh('Body',v,cropped,rig.weights(v),out.skin(source),u,n,extra=dict(coastal=True,zones=z,bare=np.flatnonzero(v[:,1]<.033)[::8].tolist()))
    tex=out.tex(twill())
    def garment(name,cut,region,layer,rgb,rough=.85,extra=None):
        if name in ('Crew','Field','Twill'):
            material=out.material(name,[255,255,255],rough,out.tex(fabric(cut,name)))
        else:
            material=out.material(name,rgb,rough,tex)
        out.mesh(name,cut.v,cut.f,rig.weights(cut.v,region,cut.hoops),material,cut.uv,color=cut.c,
            extra=dict(coastal=True,layer=layer,**(extra or {})))
    tee=top(v,rig,False)
    if '--fitted' in sys.argv:
        tee.v=np.load(sys.argv[sys.argv.index('--fitted')+1]+'/jersey.npy')
    jacket=top(v,rig,True)
    pants=trousers(v,rig)
    # Preserve covered geometry for layer changes, but skip concealed surfaces at draw time.
    # Keep a continuous central band spanning the opening. No stair-stepped
    # triangle truncation at the two edges of the placket.
    coords=np.indices((31,48))
    keep=np.ones((31,48),bool)
    keep[15:24,8:17]=False;keep[15:24,32:41]=False
    columns=np.full(len(tee.v),24)
    columns[:1326]=coords[1][keep]
    exposed=(np.minimum(columns,48-columns)[tee.f]<=5).all(1)
    tee.f=np.concatenate([tee.f[exposed],tee.f[~exposed]])
    visible=int(exposed.sum()*3)
    garment('Crew',tee,'top','shirt',[226,220,201],extra=dict(zones=[[0,0,visible],[2,visible,tee.f.size-visible]]))
    garment('Field',jacket,'top','jacket',[57,83,88],extra=dict(hoops=jacket.hoops,hem=[49,10]))
    garment('Collar',collar(jacket),'top','jacket',[67,90,95])
    belt=pants.v[pants.f].mean(1)[:,1]>.943
    pants.f=np.concatenate([pants.f[~belt],pants.f[belt]])
    lower=int((~belt).sum()*3)
    garment('Twill',pants,'pants','pants',[68,72,79],extra=dict(zones=[[0,0,lower],[1,lower,pants.f.size-lower]]))
    upper,sole,socks,lace,eye=shoes(v,rig)
    garment('Socks',socks,'socks','socks',[119,123,123],extra=dict(stockings=np.flatnonzero(socks.v[:,1]<.032).tolist()))
    garment('Sole',sole,'shoes','shoes',[221,214,193],extra=dict(sole=np.flatnonzero(sole.v[:,1]<.01).tolist()))
    garment('Leather',upper,'shoes','shoes',[102,71,57],.57)
    garment('Laces',lace,'shoes','shoes',[138,108,87])
    garment('Eyelets',eye,'shoes','shoes',[164,138,108],.36)
    dest=ASSET/'player.glb'
    out.save(dest)
    print('Source',source.sha,'runtime',dest.stat().st_size,flush=True)
    subprocess.run(['node',str(GAME/'tests/player-wardrobe-test.js'),dest.as_uri(),str(HERE/'clips.json')],check=True)

if __name__=='__main__':main()
