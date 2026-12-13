"""Pin Ivy's sources, supporting cuts, render evidence and runtime files."""
from pathlib import Path
import hashlib
import json
import os

here = Path(__file__).resolve().parent
game = here.parents[2]/'commonstreet'
assets = game/'assets/residents/coastal-cast'/here.name
files = [*here.glob('*.py'),*here.glob('*.blend'),*here.glob('*.glb'),*here.glob('*.jpg'),
         *here.glob('*.json'),*here.glob('*.mp4'),*(here/'References').glob('*'),
         *(here.parent/'tools').glob('*.py'),
         *(here.parent/'AH-R0046'/key for key in ['denim.py','swatches.py','actor.py','finish.py']),
         assets/'ivy.glb',assets/'nylon.bin',game/'js/residents/ivy.js',game/'tests/ivy-test.js']


def record(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
    return dict(bytes=path.stat().st_size,sha256=h.hexdigest())


items = {os.path.relpath(p,here):record(p) for p in sorted(files) if not p.name.startswith('.') and p.name!='manifest.json'}
assert items['source.glb']['sha256']==json.loads((here/'generation.json').read_text())['sha256']
manifest = dict(id=here.name,resident='Ivy Knight',store='Coastal Vinyl',station=[34.035,0,10.406],
                yawDegrees=180,record='The Second Flight / Landing Light',files=items)
(here/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
with (here/'checksums.sha256').open('w') as f:
    for key,entry in items.items():
        f.write(entry['sha256']+'  '+key+'\n')
