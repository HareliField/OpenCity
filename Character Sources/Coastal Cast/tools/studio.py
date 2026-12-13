"""Feed actor-space points and exported sRGB materials to the shared CPU renderer."""
import ctypes
import io
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

from cast import HERE
from review import Review


class Studio(Review):
    def __init__(self):
        with tempfile.TemporaryDirectory() as tmp:
            lib = Path(tmp) / 'review.dylib'
            subprocess.run(['clang++', '-std=c++17', '-dynamiclib', '-O3', '-ffast-math',
                            str(HERE.parents[1] / 'Coastal Player/review.cpp'), '-o', str(lib)], check=True)
            self.lib = ctypes.CDLL(str(lib))
            self.draw = self.lib.draw
            self.draw.restype = None
        self.parts = {}
        self.tex = {}
        self.silhouettes = []

    def add(self, glb, name, mesh, points):
        mat = glb.data['materials'][glb.data['meshes'][mesh]['primitives'][0]['material']]
        pbr = mat['pbrMetallicRoughness']
        index = pbr.get('baseColorTexture', {}).get('index')
        if index not in self.tex:
            texture = np.full((4, 4, 3), 255, 'uint8')
            if index is not None:
                img = glb.data['textures'][index]['source']
                data = glb.view(glb.data['images'][img]['bufferView'])
                texture = np.asarray(Image.open(io.BytesIO(data)).convert('RGB'))
            self.tex[index] = texture
        rgb = np.ones((len(points['POSITION']), 3)) * pbr.get('baseColorFactor', [1]*4)[:3]
        if 'COLOR_0' in points:
            rgb *= points['COLOR_0']
        uv = points.get('TEXCOORD_0', np.zeros((len(rgb), 2)))
        self.parts[name] = dict(tex=self.tex[index], rgb=(rgb**(1/2.2)).astype('f'),
                                u=np.ascontiguousarray(uv, 'f'), f=points['tri'])
