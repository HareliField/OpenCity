"""Decode the finished two-view take and make a compact inspection sheet."""
from pathlib import Path
import hashlib
import json

import imageio_ffmpeg as ffmpeg
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
file = HERE/'stock-check.mp4'
frames = ffmpeg.read_frames(str(file),input_params=['-threads','1'])
meta = next(frames)
assert tuple(meta['size'])==(1248,768) and meta['fps']==24
picks = [0, 30, 53, 77, 106, 166, 205, 250, 346, 439]
grid = Image.new('RGB',(1248,384*(len(picks)//2)))
deltas = []
prev = None
for i,frame in enumerate(frames):
    pixels = np.frombuffer(frame,dtype='uint8').reshape(768,1248,3)
    if i in picks:
        j = picks.index(i)
        grid.paste(Image.fromarray(pixels).resize((624,384),Image.Resampling.LANCZOS),
                   (j%2*624,j//2*384))
    sparse = pixels[::5,::5].astype('f')
    if prev is not None:
        deltas.append(float(abs(sparse-prev).mean()))
    prev = sparse
assert i+1==524
grid.save(HERE/'motion.jpg',quality=93)
# Two deliberate edits separate the wide shot, slow reach and slow greeting.
cuts = {216,442}
receipt = dict(file=file.name,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),
               fps=meta['fps'], frames=i+1, selected=picks, edits=sorted(cuts),
               peakUncutMeanChange=max(q for k,q in enumerate(deltas,1) if k not in cuts))
(HERE/'film.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(receipt)
