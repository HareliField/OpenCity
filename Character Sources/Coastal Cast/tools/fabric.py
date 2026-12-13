"""Portable Field Jacket run. The closed inner layer is the collision driver.

This entry point uses the Lab's own native solve, final projection and verifier.
The Blender-only read/write functions in rebake are unused.
"""
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch
import io
import json
import runpy
import sys
import tempfile

import numpy as np

LAB = Path(__file__).resolve().parents[2] / 'Character Build Test/Field Jacket'
adapter = runpy.run_path(str(LAB / 'Lab/adapter.py'))
with patch.dict(sys.modules, bpy=object()):
    native = runpy.run_path(str(LAB / 'solver/rebake.py'))


def z_up(p):
    return np.ascontiguousarray(p[..., [0, 2, 1]] * [1, -1, 1] - [0, 0, .90], dtype='d')


def y_up(p):
    return (p + [0, 0, .90])[..., [0, 2, 1]] * [1, 1, -1]


def profile(name, sheet, hoops, **options):
    spec = json.loads((LAB / 'Lab/profiles/garment.json').read_text())
    spec.update(name=name, hoops=hoops, **options)
    adapter['build'](z_up(sheet.v), sheet.f, spec)
    native['topology']['check_surface'](sheet.v, sheet.f, generic=True)
    return spec


def bake(sheet, bodies, faces, fps, spec):
    adapter['check_body'](bodies[0], faces)
    with tempfile.TemporaryDirectory() as tmp:
        return y_up(native['simulate'](tmp, z_up(sheet.v), sheet.f, z_up(bodies), faces, fps, spec))


def verify(sheet, bodies, faces, samples):
    """Check the garment after quantization, including between consecutive frames."""
    out = io.StringIO()
    with tempfile.TemporaryDirectory() as tmp, redirect_stdout(out):
        try:
            native['verify'](tmp, z_up(sheet.v), sheet.f, z_up(bodies), faces, z_up(samples), generic=True)
            passed = True
        except RuntimeError:
            if not out.getvalue():
                raise
            passed = False
    return dict(json.loads(out.getvalue()), passed=passed)


def finish(sheet, bodies, faces, raw, spec):
    """Re-fit a free bake to the final compressed lining with the Lab projector.

    Couple neighboring samples with the Lab's deformation-rate limiter before
    re-checking contacts and principal strains. Leave no pins or bone targets.
    """
    import ctypes as C
    cut, tri = z_up(sheet.v), sheet.f
    poses, q = z_up(bodies), z_up(raw)
    edges = native['links'](tri)[0]
    ptr = native['ptr']
    start = [len(cut),ptr(cut),len(tri),ptr(tri)]
    args = [*start, len(poses[0]), ptr(poses), len(faces), ptr(faces), len(edges), ptr(edges),
            len(q), ptr(q), C.c_double(1.054)]
    with tempfile.TemporaryDirectory() as tmp:
        project = native['compile_lib'](tmp,'project',native['material_flags'](spec))
        damp = C.CDLL(str(Path(tmp)/'project.dylib')).damp
        damp.restype = C.c_double
        project(*args,14)
        for _ in range(5):
            rate = damp(*start,len(q),ptr(q),C.c_double(.146),8)
            project(*args,5)
            if rate < .15:
                break
    return y_up(q)
