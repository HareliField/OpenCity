"""Record only this fitting's inputs, scripts, review outputs and game pair."""
from pathlib import Path
import hashlib
import os

root = Path(__file__).resolve().parent
game = root.parents[2]/'commonstreet'
paths = [*root.glob('*.py'), *root.glob('*.jpg'), *root.glob('*.mp4'),
         *root.glob('*.json'),*root.glob('*.glb'), *root.glob('*.blend'),
         *(root/'References').glob('*'), *(root.parent/'tools').glob('*.py'),
         game/'js/residents/miro.js', game/'tests/miro-test.js',
         game/'assets/residents/coastal-cast/AH-R0046/miro.glb',
         game/'assets/residents/coastal-cast/AH-R0046/jacket.bin']
with (root/'checksums.sha256').open('w') as receipt:
    for path in sorted(paths):
        if path.name.startswith('.'):
            continue
        digest = hashlib.sha256()
        with path.open('rb') as f:
            for block in iter(lambda:f.read(1024*1024), b''):
                digest.update(block)
        receipt.write(digest.hexdigest()+'  '+os.path.relpath(path,root)+'\n')
