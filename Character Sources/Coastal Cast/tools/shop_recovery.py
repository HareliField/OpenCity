"""Render a silent studio review directly from the shop interruption test.

Run python3 -B shop_recovery.py. Each resident has a 4.5 s uninterrupted
take followed by a half-speed detail. Cameras and lighting are for review.
"""
import subprocess
from pathlib import Path

import cv2
import imageio_ffmpeg as ffmpeg
import numpy as np
from PIL import Image

from cast import GAME, GLB, normals, skin
from studio import Studio

OUT = Path(__file__).resolve().parents[1] / 'shop-recovery.mp4'
CASES = [
    ('AH-R0046', 'Miro', 'Denim', 44, 8, 73, (0, 1.24, .17)),
    ('AH-R0101', 'Suki', 'Cardigan', 39, -35, -83, (-.068, 1.22, .085)),
    ('AH-R0384', 'Ivy', 'Windbreaker', 49, 9, -62, (0, 1.24, .13)),
]


def expression(glb, key):
    accessor = glb.data['accessors'][key]
    if 'sparse' not in accessor:
        return glb.read(key)
    patch = accessor['sparse']
    delta = np.zeros((accessor['count'], 3), 'f')
    ids = np.frombuffer(glb.view(patch['indices']['bufferView']), '<u4')
    delta[ids] = np.frombuffer(glb.view(patch['values']['bufferView']), '<f4').reshape(-1, 3)
    return delta


def record(view, movie, rid, actor, coat, cue, front, side, centre):
    glb = GLB(GAME / 'assets/residents/coastal-cast' / rid / (actor.lower()+'.glb'))
    meshes = {}
    view.parts.clear()
    view.tex.clear()
    for i, mesh in enumerate(glb.data['meshes']):
        name = mesh['name']
        meshes[name] = glb.mesh(i)
        view.add(glb, name, i, meshes[name])
    keys = [expression(glb, key['POSITION'])
            for key in glb.data['meshes'][0]['primitives'][0]['targets']]
    bones = len(glb.data['skins'][0]['joints'])
    size = bones*16 + len(keys) + meshes[coat]['POSITION'].size
    take = subprocess.check_output(['node', str(GAME/'tests/shop-recovery-test.js'), '--film', actor])
    frames = np.frombuffer(take, '<f4').reshape(108, size)
    for slow in (False, True):
        for idx in (range(cue-6, cue+39) if slow else range(len(frames))):
            frame = frames[idx]
            matrix = frame[:bones*16].reshape(-1, 4, 4).transpose(0, 2, 1)
            morphs = frame[bones*16:bones*16+len(keys)]
            cloth = frame[bones*16+len(keys):].reshape(-1, 3)
            pose = {}
            for name, mesh in meshes.items():
                if name == coat:
                    # Suki's calibrated aisle angle lives on the root joint.
                    v = cloth @ matrix[0,:3,:3].T + matrix[0,:3,3]
                    pose[name] = v, normals(v, mesh['tri'])
                    continue
                v = mesh['POSITION']
                if name == actor:
                    v = v + sum(w*d for w, d in zip(morphs, keys))
                weights = (mesh['JOINTS_0'], mesh['WEIGHTS_0'])
                pose[name] = (skin(v, weights, matrix), skin(mesh['NORMAL'], weights, matrix, direction=True))
            image = Image.new('RGB', (1120, 640))
            cameras = [(front, centre, 1.19), (side, centre, 1.19)]
            if slow:
                cameras = [(front, (0, 1.535, .03), .47), (side, centre, 1.065)]
            for i, (angle, focus, span) in enumerate(cameras):
                image.paste(view.render(pose, angle, 560, 640, focus, span, aa=1), (560*i, 0))
            for _ in range(2 if slow else 1):
                movie.send(image.tobytes())
    print(actor, flush=True)


if __name__ == '__main__':
    cv2.setNumThreads(1)
    studio = Studio()
    movie = ffmpeg.write_frames(str(OUT), (1120, 640), fps=24, codec='libx264', bitrate='1290k',
                                output_params=['-threads', '1', '-maxrate', '1540k', '-bufsize', '1600k', '-movflags', '+faststart'])
    movie.send(None)
    try:
        for case in CASES:
            record(studio, movie, *case)
    finally:
        movie.close()
