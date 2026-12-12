"""Decode the offline player and test the positions it actually renders."""

import base64
import hashlib
import json
from pathlib import Path
import runpy
import tempfile

import bpy
import numpy as np

folder = Path(__file__).resolve().parent
solver = runpy.run_path(str(folder / "rebake.py"))
preview = folder.parent / "Jacket.html"
measurement = json.loads((folder.parent / "verification.json").read_text())
source = preview.read_text().split("const meta=", 1)[1]
metadata, blob = source.split(", bytes=Uint8Array.from(atob('", 1)
meta = json.loads(metadata)
payload = base64.b64decode(blob.split("'", 1)[0], validate=True)
del source, blob
if hashlib.sha256(payload).hexdigest() != measurement["geometryPayloadSHA256"]:
    raise ValueError("Geometry payload changed")


def unpack(name, obj):
    m = meta[name]

    def array(key, kind):
        offset, n = m[key]
        return np.frombuffer(payload, kind, n, offset)

    points = array("points", "f").reshape(-1, 3)
    poses = np.tile(points, (meta["count"], 1, 1))
    poses[:, array("moving", "H")] = array("poses", "f").reshape(meta["count"], -1, 3)
    faces = array("index", "H").reshape(-1, 3)
    np.testing.assert_array_equal(faces, solver["triangles"](obj.data))
    reference = solver["read_frames"](obj, bpy.context.scene)
    peak = np.linalg.norm(poses - reference, axis=2).max()
    print(name, "peak distance to Blender (mm)", peak * 1000)
    if peak > 0.00001:
        raise ValueError("Cache differs from Blender by over 0.01 mm")
    return poses.astype(float), faces.astype("i")


body = bpy.data.objects["Body"]
coat = bpy.data.objects["Field jacket"]
b, t = unpack("body", body)
c, f = unpack("cloth", coat)
offset, count = meta["cloth"]["cut"]
cut = np.frombuffer(payload, "f", count, offset).reshape(-1, 3)
np.testing.assert_array_equal(cut, solver["coords"](coat.data.vertices))
with tempfile.TemporaryDirectory() as tmp:
    stretch = solver["verify"](tmp, solver["coords"](coat.data.vertices), f, b, t, c)
    np.testing.assert_allclose(stretch, meta["strain"], atol=0.001)
print("Viewer motion, reported stretch and Blender geometry agree.")
