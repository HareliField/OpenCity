"""Common coordinate and rig controls for residents built from their own scans."""
from pathlib import Path
import sys

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'Coastal Player'))
from package import GLB, Export, normals, GAME
from rig import ramp, unit, center
from patterns import Panel


def rotation(x=0., y=0., z=0.):
    """XYZ local Euler angles in radians as used by THREE.Object3D."""
    a, b, c = np.cos([x, y, z])
    d, e, f = np.sin([x, y, z])
    return np.array([[b*c, -b*f, e],
                     [a*f + c*d*e, a*c - d*e*f, -b*d],
                     [d*f - a*c*e, c*d + a*e*f, a*b]])


def skin(v, weights, transforms, *, direction=False):
    j, w = weights
    result = np.zeros_like(v, dtype='d')
    for ids, a in zip(j.T, w.T):
        m = transforms[ids]
        q = np.einsum('ijk,ik->ij', m[:, :3, :3], v)
        if not direction:
            q += m[:, :3, 3]
        result += q * a[:, None]
    return result


def compact(mass):
    top = np.argsort(-mass, axis=1, kind='stable')[:, :4]
    w = np.take_along_axis(mass, top, axis=1)
    top[w == 0] = 1
    assert w.min() >= -1.e-8 and np.all(w.sum(1) > 0)
    return top, w / w.sum(1, keepdims=True)


def rigid(n, joint):
    return np.full((n, 4), joint, 'i'), np.tile([1., 0, 0, 0], (n, 1))


class Skeleton:
    """Local joint translations from landmarks. Parent zero is the scene root."""
    def __init__(self):
        self.nodes = [dict(name='Cast', children=[])]
        self.parent = [0]
        self.id = {'Cast': 0}
        self.points = [np.zeros(3)]

    def bone(self, name, parent, point):
        parent = self.id[parent]
        index = len(self.nodes)
        self.id[name] = index
        self.parent.append(parent)
        self.points.append(np.array(point))
        self.nodes[parent].setdefault('children', []).append(index)
        self.nodes.append(dict(name=name, translation=(point - self.points[parent]).tolist()))

    def bind(self):
        self.points = np.array(self.points)
        self.world = np.repeat(np.eye(4)[None], len(self.nodes), axis=0)
        self.world[:, :3, 3] = self.points
        self.inverse = np.linalg.inv(self.world)

    def pose(self, eulers):
        matrices = self.world.copy()
        for i, n in enumerate(self.nodes[1:], 1):
            p = self.parent[i]
            matrices[i, :3, :3] = matrices[p, :3, :3] @ rotation(*eulers.get(n['name'], ()))
            matrices[i, :3, 3] = matrices[p, :3, 3] + matrices[p, :3, :3] @ n['translation']
        return matrices @ self.inverse


def apply_transform(p, matrix):
    return p @ matrix[:3, :3].T + matrix[:3, 3]
