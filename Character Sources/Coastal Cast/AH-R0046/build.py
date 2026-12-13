"""Build only Miro's standing shift package, after the native solver run."""
import hashlib
import json
import struct

import numpy as np

from actor import ROOT, OUT, FPS, DURATION, Miro, base, take
from cast import Export, rigid, ramp, compact
from reduce import trim
from denim import shell, CACHE, weights_for, encoded, lining
from finish import curls, parts, stance_rig
from swatches import denim_atlas, jacket_uv


def head_hands(model, rig, v, n, uv, tri, selected, hands, mat):
    # Keep the exact source UVs and triangles through the head and fingertips.
    # The exercise suit and hidden body remain available in the original GLB.
    active = np.zeros(len(v), bool)
    active[selected] = True
    active[selected] &= v[selected,1]<.879
    active |= (v[:,1] > 1.399) & ((abs(v[:,0])<.064)|(v[:,1]>1.458))
    ids, inv = np.unique(tri[active[tri].all(1)], return_inverse=True)
    points = v[ids]
    x,y,z = points.T
    # The old exercise top is never exposed. Taper only the inserted neck
    # and wrist margins within the new crew rib and cuffs.
    neck = ramp(1.47,1.428,y)*ramp(1.20,1.30,y)
    x *= 1-.265*neck
    z += (-.048-z)*neck*.19
    wrist = ramp(.809,.842,y)*ramp(1,.91,y)
    x += (np.sign(x)*.267-x)*wrist*.28
    z += (np.where(x>0,-.009,.039)-z)*wrist*.32
    # Retain the groom's strand texture but open the compressed scanned puff.
    high = ramp(1.65,1.705,y)
    x *= 1+.31*high
    y += .011*high
    cropped = trim(points, inv.reshape(-1,3), uv[ids], y>1.642, .0036)
    keep,inv = np.unique(cropped,return_inverse=True)
    points,ids = points[keep],ids[keep]
    x,y,z = points.T
    w = np.zeros((len(ids),len(rig.nodes)))
    head = ramp(1.46,1.508,y+.038*ramp(-.012,.032,z))
    neck = ramp(1.391,1.474,y)
    w[:,rig.id['Head']] = head
    w[:,rig.id['Neck']] = neck*(1-head)
    w[:,rig.id['Chest']] = (1-neck)*(1-head)
    puff = ramp(1.646,1.685,y)
    w[:,rig.id['Head']] -= puff
    w[:,rig.id['Puff']] = puff
    j,a = compact(w)
    subset = np.flatnonzero(y<1.)
    idx = np.searchsorted(selected,ids[subset])
    j[subset],a[subset] = hands[0][idx],hands[1][idx]
    norm = n[ids].copy()
    norm /= np.linalg.norm(norm,axis=1,keepdims=True)
    model.mesh('Miro',points,inv.reshape(-1,3),(j,a),mat,uv[ids],norm)
    # The original eyes are textured. Close a narrow strip of the existing
    # surface and lift the mouth corners, keeping Miro's lips together.
    blink, smile = np.zeros_like(points), np.zeros_like(points)
    side = abs(x)-.033
    eye = ramp(.019,.011,abs(side))*ramp(.015,.006,abs(y-1.566))*ramp(.038,.058,z)
    blink[:,1] = (1.5645+.0018*(side/.018)**2-y)*eye
    blink[:,2] = .0007*eye
    mouth = ramp(.031,.005,abs(abs(x)-.024))*ramp(.024,.006,abs(y-1.505))*ramp(.047,.069,z)
    smile[:,1] = .0034*mouth
    smile[:,0] = np.sign(x)*.0016*mouth
    mesh = model.data['meshes'][0]
    mesh.update(weights=[0,0],extras=dict(targetNames=['Blink','Smile']))
    mesh['primitives'][0]['targets'] = [dict(POSITION=model.attr(delta)) for delta in [blink,smile]]


def collar(sheet, positions, faces, uv, samples):
    # Turned collar. Each outer point follows the solved neckline at the same
    # material index. A raised edge catches light along the fold.
    edge = sheet.rims[1]
    fields = [samples[:,positions]]
    coords = [uv]
    triangles = [faces]
    size = len(positions)
    shade = [np.ones(len(positions))]
    cut = sheet.v[edge]
    direction = samples[:,edge] - samples[:,edge].mean(1,keepdims=True)
    direction[:,:,1] = 0
    direction /= np.linalg.norm(direction,axis=2,keepdims=True)
    end = np.minimum(np.arange(len(edge)),np.arange(len(edge))[::-1])
    for i,(d,h,c) in enumerate([(0,0,.56),(.001,.004,.82),(.006,.007,1.03),(.013,.001,1.0),(.023,-.013,.96),(.024,-.014,.70)]):
        points = samples[:,edge]+d*direction+[0,h,0]
        points[:,:,0] += np.sign(cut[:,0])*.016*ramp(6,0,end)*ramp(0,.022,d)
        points[:,:,1] -= .022*ramp(6,0,end)*ramp(.002,.021,d)
        tip = ramp(5,0,end)*ramp(.009,.026,d)
        points[:,:,1] -= .041*tip
        points[:,:,2] += .064*tip
        points[:,:,0] += np.sign(cut[:,0])*.027*tip
        fields.append(points)
        coords.append(np.stack([np.linspace(.025,.197,len(edge)),np.full(len(edge),.095+.019*i)],1))
        shade.append(np.full(len(edge),c))
        if i:
            a = np.arange(len(edge)-1)+size-len(edge)
            b = a+len(edge)
            triangles.append(np.vstack([np.stack([a,b,b+1],1),np.stack([a,b+1,a+1],1)]))
        size += len(edge)
    return np.concatenate(fields,axis=1),np.concatenate(triangles),np.vstack(coords),np.hstack(shade)


def build():
    OUT.mkdir(parents=True,exist_ok=True)
    src,v,n,uv,tri = base()
    assert src.sha == json.loads((ROOT/'generation.json').read_text())['sha256']
    rig = Miro(v)
    original = v.copy()
    selected,hands = rig.hang(v,n)
    stance_rig(rig)
    model = Export(rig)
    model.data['asset'] = dict(version='2.0',generator='Commonstreet / Coastal Cast / Miro Quade')
    head_hands(model,rig,v,n,uv,tri,selected,hands,model.skin(src))
    curls(rig,model)
    sweater = lining(shell(rig,False))
    parts(rig,model,original,sweater,weights_for(rig,sweater))
    jacket = shell(rig,True)
    positions, faces, uv = jacket_uv(jacket)
    samples = np.load(CACHE/'result.npy')
    samples,faces,uv,shade = collar(jacket,positions,faces,uv,samples)
    mat = model.material('Mended denim',(255,255,255),.86,model.tex(denim_atlas()))
    frames = [take(j/FPS) for j in range(FPS*DURATION)]
    joints = list(frames[0])
    angles = [np.round([f[k] for k in joints],6).ravel().tolist() for f in frames]
    ref, quantized = encoded(samples)
    payload = quantized.tobytes()
    rev = int.from_bytes(hashlib.sha256(payload).digest()[:4], 'little')
    (OUT/'jacket.bin').write_bytes(struct.pack('<I',rev)+payload)
    info = dict(fps=FPS,frames=angles,joints=joints,anchor=jacket.anchor,revision=rev)
    model.mesh('Denim',ref,faces,rigid(len(uv),rig.id['Root']),mat,uv,
               color=np.repeat(shade[:,None],3,axis=1),extra=info)
    model.save(OUT/'miro.glb')
    print({m['name']:model.data['accessors'][m['primitives'][0]['indices']]['count']//3 for m in model.data['meshes']})


if __name__ == '__main__':
    build()
