import bpy, numpy as np, json
from mathutils import Vector
from mathutils.geometry import intersect_ray_tri

cloth = bpy.data.objects["Field jacket"]
rig = bpy.data.objects["BodyRig"]
f = np.array([face.vertices[:] for face in cloth.data.polygons])
e = {(u, v) for i, j, k in f for u, v in [(i, j), (j, k), (k, i)]}
edges = {i: j for i, j in e if (j, i) not in e}
cuffs = {}
while edges:
    j = next(iter(edges))
    rim = []
    while j in edges:
        rim.append(j)
        j = edges.pop(j)
    if len(rim) == 32:
        cuffs["L" if cloth.data.vertices[rim[0]].co.x > 0 else "R"] = rim
assert len(cuffs) == 2
scene = bpy.context.scene
for side, loop in cuffs.items():
    hits = 0
    miss = []
    dist = []
    wrist = []
    for frame in range(1, scene.frame_end + 1):
        scene.frame_set(frame)
        dg = bpy.context.evaluated_depsgraph_get()
        verts = cloth.evaluated_get(dg).data.vertices
        ring = [verts[i].co.copy() for i in loop]
        center = sum(ring, Vector()) / len(ring)
        pb = rig.evaluated_get(dg).pose.bones
        arm = pb["forearm." + side]
        hand = pb["hand." + side]
        found = False
        for start, end in [(arm.head, arm.tail), (hand.head, hand.tail)]:
            axis = end - start
            for a, b in zip(ring, ring[1:] + ring[:1]):
                pt = intersect_ray_tri(a, b, center, axis, start, True)
                if (
                    pt is not None
                    and (pt - start).dot(axis) >= 0
                    and (pt - start).length < axis.length
                ):
                    found = True
                    dist.append((pt - center).length)
                    wrist.append((pt - hand.head).length)
                    break
            if found:
                break
        hits += found
        if not found:
            miss.append(frame)
    print(
        json.dumps(
            dict(
                side=side,
                rimPiercedByArmOrHand=hits,
                total=scene.frame_end,
                misses=miss,
                centerOffsetMM=(
                    np.round(np.percentile(dist, [0, 50, 100]) * 1000, 2).tolist()
                    if dist
                    else []
                ),
                wristDistanceMM=(
                    np.round(np.percentile(wrist, [0, 50, 100]) * 1000, 2).tolist()
                    if wrist
                    else []
                ),
            )
        )
    )
    if miss:
        raise RuntimeError(f"Arm missed the {side} cuff on frames {miss}")
