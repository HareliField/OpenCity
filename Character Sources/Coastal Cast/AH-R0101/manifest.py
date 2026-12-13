"""Record source and delivery digests for the fitted Suki package."""
from pathlib import Path
import hashlib
import json
import os

base=Path(__file__).resolve().parent
game=base.parents[2]/'commonstreet'
assets=game/'assets/residents/coastal-cast'/base.name
inputs=[*(q for q in base.iterdir() if q.suffix in {'.jpg','.mp4','.glb','.py','.hpp','.blend','.json'} and q.name!='manifest.json'),
        *(base/'References').glob('*'),*(base.parent/'tools').glob('*.py'),
        *(base.parent/'AH-R0046'/q for q in ['actor.py','denim.py','swatches.py']),
        *(base.parent/'AH-R0384'/q for q in ['colour.py','performance.py','cutting.py','material.py','fitting.py']),
        assets/'suki.glb',assets/'jacket.bin',game/'js/residents/suki.js',game/'tests/suki-test.js']
records={}
for source in sorted(inputs):
    if source.name.startswith('.'): continue
    h=hashlib.sha256()
    with source.open('rb') as f:
        for part in iter(lambda:f.read(1<<20),b''):h.update(part)
    records[os.path.relpath(source,base)]=dict(bytes=source.stat().st_size,sha256=h.hexdigest())
assert records['source.glb']['sha256']==json.loads((base/'generation.json').read_text())['sha256']
out=dict(resident='Suki Mossman',id=base.name,shop='Verve Nail Studio',origin=[240.09,.174,339.7],yaw=0,stanceYaw=-.729,files=records)
(base/'manifest.json').write_text(json.dumps(out,indent=2)+'\n')
(base/'checksums.sha256').write_text(''.join(v['sha256']+'  '+k+'\n' for k,v in records.items()))
