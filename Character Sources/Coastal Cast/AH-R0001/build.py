"""Create an isolated fitting package. No runtime path is modified."""
import hashlib
import json
import struct
from PIL import Image

from movement import *
from portrait import portrait
from workwear import dress
from laundry import export as laundry


def recipe(rig):
    order=list(rig.controls(0))
    frames=[]
    shifts=[]
    for i in range(FPS*SECONDS):
        t=i/FPS
        keys=rig.controls(t)
        frames.append(np.array([keys[k] for k in order]).ravel().round(7).tolist())
        shifts.append((basket(t)-ORIGIN).round(7).tolist())
    times=np.arange(FPS*SECONDS)/FPS
    return dict(order=order,hz=FPS,frames=frames,basket=shifts,
                pelvis=np.array([pelvis(t) for t in times]).round(7).tolist(),
                pressure=[round(float(pressure(t)),7) for t in times],
                squeeze=[round(float(squeeze(t)),7) for t in times])


def build():
    src=source()
    receipt=json.loads((ROOT/'generation.json').read_text())
    assert receipt['sha256']==src[0].sha
    assert receipt['viewSHA256']==[hashlib.sha256((ROOT/'References'/file).read_bytes()).hexdigest()
                                   for file in ['front.png','back.png']]
    rig=Ida()
    model=Export(rig)
    model.data['asset']=dict(version='2.0',generator='Commonstreet / Wash House / Ida Mercer')
    subject=portrait(model,rig,src)
    photo=np.asarray(Image.open(ROOT/'References/outfit.png').convert('RGB'))
    dress(model,rig,src,photo,subject)
    laundry(model,rig)
    details=recipe(rig)
    if '--inner' in sys.argv:
        model.data['nodes'][rig.id['Basket']]['extras']=details
        model.save(CACHE/'inner.glb')
    else:
        import windbreaker
        packet=windbreaker.export(model,rig,photo,details)
        tag=int.from_bytes(hashlib.sha256(packet).digest()[:4],'little')
        details['tag']=tag
        OUT.mkdir(exist_ok=True)
        model.save(OUT/'ida.glb')
        (OUT/'jacket.bin').write_bytes(struct.pack('<I',tag)+packet)
    print({m['name']:model.data['accessors'][m['primitives'][0]['indices']]['count']//3 for m in model.data['meshes']})


if __name__=='__main__':build()
