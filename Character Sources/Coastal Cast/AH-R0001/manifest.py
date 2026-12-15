"""Pin one review candidate and reject stale evidence before writing its receipt."""
import hashlib
import json
import os
from pathlib import Path

ROOT=Path(__file__).resolve().parent
PLAYER=ROOT.parents[1]/'Coastal Player'
SOLVER=ROOT.parents[1]/'Character Build Test/Field Jacket'
paths=[
    *(p for p in ROOT.iterdir() if p.suffix in {'.py','.json','.glb','.jpg','.mp4','.blend'} and p.name!='manifest.json'),
    *(ROOT/'References').glob('*'),
    ROOT/'study/ida.glb',ROOT/'study/jacket.bin',ROOT/'study/recovery.bin',
    *(ROOT.parent/'tools'/name for name in ['cast.py','fabric.py','studio.py']),
    ROOT.parent/'AH-R0101/serial.hpp',
    *(ROOT.parent/'AH-R0384'/name for name in ['performance.py','fitting.py','cutting.py']),
    *(ROOT.parent/'AH-R0046'/name for name in ['actor.py','denim.py','swatches.py']),
    *(PLAYER/name for name in ['patterns.py','rig.py','package.py','review.py','review.cpp','collisions.py','pairs.cpp']),
    SOLVER/'Lab/adapter.py',SOLVER/'Lab/profiles/garment.json',
    *(SOLVER/'solver'/name for name in ['rebake.py','topology.py','physics.cpp','verify.cpp','rate.cpp','project.cpp'])
]


def receipt(name):return json.loads((ROOT/name).read_text())


def create():
    records={}
    for p in sorted(paths):
        if p.name.startswith('.'):continue
        h=hashlib.sha256()
        with p.open('rb') as f:
            for chunk in iter(lambda:f.read(1048576),b''):h.update(chunk)
        records[os.path.relpath(p,ROOT)]=dict(sha256=h.hexdigest(),bytes=p.stat().st_size)
    def sha(name):return records[name]['sha256']
    assert sha('source.glb')==receipt('generation.json')['sha256']==receipt('landmarks.json')['scan']
    assert sha('study/ida.glb')==receipt('audit.json')['glb']==receipt('jacket-delivery.json')['glb']==receipt('landmarks.json')['glb']
    assert sha('study/ida.glb')==receipt('held.json')['glb'] and receipt('held.json')['passed']
    assert sha('study/jacket.bin')==receipt('jacket-delivery.json')['cache']
    correction=receipt('recovery.json')
    assert correction['passed'] and correction['trim']['passed']
    assert sha('study/ida.glb')==correction['glb']
    assert sha('study/jacket.bin')==correction['jacket']
    assert sha('study/recovery.bin')==correction['correction']
    assert sha('wash-house.mp4')==receipt('film-check.json')['sha256']
    assert sha('visitor.mp4')==receipt('attention.json')['sha256']
    assert sha('study/ida.glb')==receipt('attention.json')['lids']['glb'] and not receipt('attention.json')['lids']['unresolved']
    assert sha('study/ida.glb')==receipt('seam-check.json')['glb']
    assert sha('study/ida.glb')==receipt('support.json')['glb'] and receipt('support.json')['passed']
    assert receipt('audit.json')['passed'] and receipt('jacket-delivery.json')['passed']
    assert receipt('master-check.json')['maxCoatAxisErrorM']<1.e-4
    study=dict(resident='Ida Mercer',id=ROOT.name,business='Wash House',status='studio fitting',
               seconds=7,hz=24,stationary=True,trolleyTopM=[0,.5,.389],files=records)
    (ROOT/'manifest.json').write_text(json.dumps(study,indent=2)+'\n')
    (ROOT/'checksums.sha256').write_text(''.join(v['sha256']+'  '+k+'\n' for k,v in records.items()))


if __name__=='__main__':create()
