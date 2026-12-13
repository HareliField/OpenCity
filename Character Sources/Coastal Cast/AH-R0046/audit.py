"""Independent draw-surface checks on the output of the Three.js VM."""
import hashlib
import json

import numpy as np

from actor import OUT, ROOT, GAME
from cast import GLB
from denim import CACHE, prepare
from collisions import Contacts
from review_miro import View


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def audit():
    view = View()
    check = Contacts()
    glb = GLB(OUT/'miro.glb')
    report = dict(glb=glb.sha,cache=sha(OUT/'jacket.bin'),
                  bytes=sum(p.stat().st_size for p in OUT.glob('*') if p.is_file()),
                  parts={name:len(q['f']) for name,q in view.parts.items()},
                  bones=len(glb.data['skins'][0]['joints']),samples=len(view.tracks))
    report['triangles'] = sum(report['parts'].values())
    total = {}
    bounds = []
    # Use the same cuff vertices each frame, on the actual exported positions.
    _, knit, coat = prepare()
    wrist = []
    gfx = view.meshes['Miro']
    select = gfx['POSITION']
    region = (select[:,1]<1.495)
    exposed = view.parts['Miro']['f']
    exposed = exposed[region[exposed].any(1)]
    stats = [('Denim','Wool'),('Denim','Miro'),('Wool','Miro'),('Cargo','Wool'),
             ('Pocket','Miro'),('Shirttail','Cargo'),('Shirttail','Wool'),('Token','Denim')]
    for i, tracked in enumerate(view.tracks):
        p = view.pose(i)
        v = np.concatenate([q[0] for q in p.values()])
        bounds.append(np.stack([v.min(0),v.max(0)]))
        for a,b in stats:
            data = total.setdefault(a+' / '+b,dict(poses=0,peakPairs=0))
            triangles = exposed if b=='Miro' else view.parts[b]['f']
            hits = check.pairs(p[a][0],view.parts[a]['f'],p[b][0],triangles)
            if hits.any():
                data['poses'] += 1
                data['peakPairs'] = max(data['peakPairs'],int(hits.sum()))
        sleeve = []
        for cuff,rib in zip(coat.rims[2:],knit.rims[2:]):
            centre = p['Denim'][0][cuff].mean(0)
            inner = p['Wool'][0][rib].mean(0)
            sleeve.append(np.linalg.norm(centre-inner))
        wrist.append(sleeve)
    report['boundsMetres'] = np.round([np.min(bounds,axis=(0,1)),np.max(bounds,axis=(0,1))],5).tolist()
    report['cuffToRibMM'] = np.round(np.percentile(np.array(wrist)*1000,[0,50,100],axis=0),2).tolist()
    report['sampledCrossings'] = total
    # A second arrival interrupts the extended-arm take from the opposite side.
    view = View('poses.json.interrupt')
    alternate = {}
    for i in range(42,144):
        p = view.pose(i)
        for a,b in [('Denim','Wool'),('Denim','Miro'),('Wool','Miro')]:
            tri = exposed if b=='Miro' else view.parts[b]['f']
            hits = check.pairs(p[a][0],view.parts[a]['f'],p[b][0],tri)
            key = a+' / '+b
            alternate[key] = alternate.get(key,0) + int(hits.any())
    report['midReachInterrupt'] = dict(samples=102, crossingPoses=alternate)
    report['native'] = json.loads((CACHE/'verify.json').read_text())
    print(json.dumps(report,indent=2))
    (ROOT/'audit.json').write_text(json.dumps(report,indent=2)+'\n')


if __name__ == '__main__':
    audit()
