"""Temporary sleeveless transfer test. The source scene stays unchanged."""

import bpy, numpy as np, sys
from pathlib import Path

target = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
if target.exists() or target.suffix != ".blend":
    raise ValueError("Provide a new .blend filepath for the fixture")
scene = bpy.context.scene
scene.frame_set(1)
o = bpy.data.objects["Field jacket"]
mesh = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
p = np.array([v.co[:] for v in mesh.vertices])
f = np.array([t.vertices[:] for t in mesh.loop_triangles])
uv = np.array([v.uv[:] for v in mesh.uv_layers.active.data]).reshape(-1, 3, 2)
if len(f) != 11040 or len(p) != 5659:
    raise ValueError("Only run this fixture on the supplied field jacket cut")
# Remove the two tubular sections by their face ranges in this known mesh.
# This fixture is for regression testing. The general adapter below the
# launcher does not depend on these face ranges.
ids = np.arange(len(f))
keep = ~(((ids >= 3264) & (ids < 5120)) | ((ids >= 8384) & (ids < 10240)))
tri = f[keep]
verts, ii = np.unique(tri.ravel(), return_inverse=True)
m = bpy.data.meshes.new("Sleeveless cut")
m.from_pydata(p[verts].tolist(), [], ii.reshape(-1, 3).tolist())
m.update()
m.uv_layers.new(name="UV").data.foreach_set("uv", uv[keep].astype("f").ravel())
m.materials.append(o.data.materials[0])
vest = bpy.data.objects.new("Garment", m)
scene.collection.objects.link(vest)
bpy.data.objects.remove(o, do_unlink=True)
scene.frame_end = 26
bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True)
