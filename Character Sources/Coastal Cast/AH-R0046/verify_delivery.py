"""Verify the shipped cloth and render seams, independent of intermediate caches."""
import hashlib
import json
import struct

import numpy as np

from actor import ROOT, OUT, FPS, SIDES, take
from cast import GLB
from denim import closed, lining, prepare, weights_for, collision_pose
from fabric import verify, adapter
from swatches import jacket_uv


def check():
    rig,knit,jacket = prepare()
    lining(knit)
    closed_knit = closed(knit)
    weights = weights_for(rig,knit)
    glb = GLB(OUT/'miro.glb')
    garment = next(n for n in glb.data['nodes'] if n['name']=='Denim')
    spec = garment['extras']
    item = glb.mesh(garment['mesh'])
    packet = (OUT/'jacket.bin').read_bytes()
    rev = int.from_bytes(hashlib.sha256(packet[4:]).digest()[:4],'little')
    assert rev == spec['revision'] == struct.unpack_from('<I', packet)[0]
    assert spec['fps']==FPS
    count = len(spec['frames'])
    values = np.frombuffer(packet,'<i2',offset=4).reshape(count,-1,3)
    rest = item['POSITION']
    assert values.shape[1:]==rest.shape
    surface = (rest[None]+values/80000).astype('f')
    vertices,faces,uv = jacket_uv(jacket)
    assert np.array_equal(vertices[faces],jacket.f)
    assert np.array_equal(faces,item['tri'][:len(faces)])
    assert np.array_equal(surface[:,vertices],surface[:,:len(vertices)])
    assert np.max(abs(item['TEXCOORD_0'][:len(vertices)]-uv))<1e-6
    a,b,c = uv[faces].transpose(1,0,2)
    area = np.abs((b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(c[:,0]-a[:,0])*(b[:,1]-a[:,1]))
    bodies = []
    for i, angles in enumerate(spec['frames']):
        expected = take(i/FPS)
        assert np.array_equal(angles,np.round([expected[k] for k in spec['joints']],6).ravel())
        bodies.append(collision_pose(rig,knit,weights,i/FPS))
    adapter['check_body'](bodies[0],closed_knit)
    rendered = surface[:,:len(jacket.v)]
    report = verify(jacket,np.stack([*bodies,bodies[0]]),closed_knit,
                    np.concatenate([rendered,rendered[:1]]))
    report.update(sha256=hashlib.sha256(packet).hexdigest(),sheetVertices=len(jacket.v),
                  seamDuplicates=len(vertices)-len(jacket.v),degenerateUV=int((area<1.e-12).sum()),
                  maxJoinStepMM=float(np.max(np.linalg.norm(rendered[-1]-rendered[0],axis=1))*1000))
    print(json.dumps(report,indent=2))
    (ROOT/'delivered.json').write_text(json.dumps(report,indent=2)+'\n')
    assert report['passed']


if __name__ == '__main__':
    check()
