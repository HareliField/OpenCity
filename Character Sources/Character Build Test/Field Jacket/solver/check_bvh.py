"""Independent frame checks via Blender BVH."""

import bpy, json, numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector

scene = bpy.context.scene
body = bpy.data.objects["Body"]
cloth = bpy.data.objects["Field jacket"]
f = np.array([face.vertices[:] for face in cloth.data.polygons])
faces = [frozenset(x) for x in f]
e = {(i, j) for i, j, k in f for i, j in [(i, j), (j, k), (k, i)]}
next_edge = {i: j for i, j in e if (j, i) not in e}
cuffs = []
while next_edge:
    j = next(iter(next_edge))
    rim = []
    while j in next_edge:
        rim.append(j)
        j = next_edge.pop(j)
    if len(rim) == 32:
        cuffs.append(rim)
assert len(cuffs) == 2
directions = [
    Vector(d).normalized()
    for d in [(1, 0.1357, 0.712), (-0.2, 0.044, 1), (0.748, -1.0, 0.33)]
]


def inside(t, p):
    votes = 0
    for v in directions:
        k = 0
        o = Vector(p)
        while True:
            pt, n, j, dist = t.ray_cast(o, v, 4.0)
            if pt is None:
                break
            o = pt + v * 0.000003
            k += 1
            if k > 90:
                raise ArithmeticError("Non-convergent ray")
        votes += k % 2
    return votes >= 2


hits = 0
crossings = 0
samples = 0
centers = 0
initial = 0
for frame in range(1, scene.frame_end + 1):
    scene.frame_set(frame)
    dg = bpy.context.evaluated_depsgraph_get()
    b = BVHTree.FromObject(body, dg)
    c = BVHTree.FromObject(cloth, dg)
    hits += len(b.overlap(c))
    crossings += sum(
        1 for x, y in c.overlap(c) if x < y and faces[x].isdisjoint(faces[y])
    )
    verts = cloth.evaluated_get(dg).data.vertices
    pos = np.empty((len(verts), 3), "f")
    verts.foreach_get("co", pos.ravel())
    if frame == 1:
        initial = sum(int(inside(b, v)) for v in pos)
    for loop in cuffs:
        centers += int(inside(b, pos[loop].mean(0)))
        samples += 1
print(
    json.dumps(
        dict(
            frames=frame,
            bodyOverlaps=hits,
            selfOverlaps=crossings,
            startInsideVertices=initial,
            cuffCentersInLimb=centers,
            cuffSamples=samples,
        )
    ),
    flush=True,
)
if hits or crossings or initial:
    raise RuntimeError("Independent Blender overlap or inside/outside check failed")
