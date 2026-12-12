"""Cloth-simulate the original Meshy jacket on the Character Build Test body.

Run with Blender in background mode from the repository root:

    blender -b -P "Character Sources/tools/jacket_cloth.py" -- --stage all \
        --jacket /path/to/original/jacket.glb

Stages: build (rig, cloth proxy, fit, bindings) -> sim (bake) -> check (metrics
and review renders) -> export (browser GLB). Each stage reopens the working
.blend written by the previous one, so a stage can be rerun on its own.

The visible garment is the original Meshy jacket (archived full-resolution in
Meshy Sources/Character Build Test Originals/jacket.glb), decimated with its
UVs and textures intact. A clean, single-layer proxy cut from its outer
surface carries the cloth simulation and drives the visible meshes through
Surface Deform. The starting fit is the offset field between the rigidly
placed original and coat.glb, which was exported from the cloth preview with
its shoulder and elbow fit baked in.
"""

import argparse
import json
import math
import sys
import time
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

ROOT = Path(__file__).resolve().parents[2]
TEST = ROOT / "Character Sources" / "Character Build Test"
ORIGINAL = ROOT / "Meshy Sources" / "Character Build Test Originals" / "jacket.glb"
BLEND = TEST / "jacket-cloth.blend"
PREVIEW_GLB = TEST / "jacket-cloth-preview.glb"
REPORT = TEST / "jacket-cloth-report.json"

# Uniform placement of the Meshy jacket in the body frame (glTF import, Z up).
# Bounding-box match to coat.glb: height 0.962/1.845, width 1.000/1.900.
JACKET_SCALE = 0.522
JACKET_OFFSET = (-0.0011, -0.0031, 0.2498)

# Joint centres of the body measured from arm cross-sections (metres).
JOINTS = {
    "pelvis": ((0.0, 0.0, -0.08), (0.0, 0.0, 0.16)),
    "spine": ((0.0, 0.0, 0.16), (0.0, 0.0, 0.44)),
    "chest": ((0.0, 0.0, 0.44), (0.0, 0.01, 0.62)),
    "neck": ((0.0, 0.01, 0.62), (0.0, 0.01, 0.73)),
    "head": ((0.0, 0.01, 0.73), (0.0, 0.01, 0.95)),
    "clavicle.L": ((0.03, 0.02, 0.60), (0.21, 0.035, 0.515)),
    "upper_arm.L": ((0.21, 0.035, 0.515), (0.335, 0.045, 0.29)),
    "forearm.L": ((0.335, 0.045, 0.29), (0.468, 0.03, 0.09)),
    "hand.L": ((0.468, 0.03, 0.09), (0.55, 0.0, -0.03)),
    "thigh.L": ((0.10, 0.0, -0.08), (0.11, 0.0, -0.48)),
    "shin.L": ((0.11, 0.0, -0.48), (0.12, 0.02, -0.88)),
}
PARENTS = {
    "spine": "pelvis", "chest": "spine", "neck": "chest", "head": "neck",
    "clavicle": "chest", "upper_arm": "clavicle", "forearm": "upper_arm",
    "hand": "forearm", "thigh": "pelvis", "shin": "thigh",
}

FPS = 24
FRAME_END = 168
# (frame, clavicle raise, shoulder raise, shoulder forward, elbow bend) degrees.
# Rest pre-roll lets the cloth settle before the arm moves.
MOTION = [
    (1, 0, 0, 0, 0),
    (24, 0, 0, 0, 0),
    (60, 14, 100, 12, 0),
    (84, 14, 100, 12, 105),
    (96, 14, 100, 12, 105),
    (116, 14, 100, 12, 8),
    (150, 0, 0, 0, 0),
    (FRAME_END, 0, 0, 0, 0),
]
EXPORT_START, EXPORT_STEP = 20, 2

# Shoulder and elbow fit from the cloth preview, recovered by fitting the
# original sleeves to coat.glb's sleeves with rotations about the body joints
# (XYZ Euler degrees, world axes). Residual sleeve distance 50 -> 15 mm.
SLEEVE_FIT = {
    "L": {"shoulder": (25.5, -5.2, -23.6), "elbow": (3.0, -2.2, 1.1)},
    "R": {"shoulder": (18.1, 6.0, 11.1), "elbow": (1.0, 0.0, -8.0)},
}

# Starting clearance between the proxy (outer jacket surface) and skin. It
# sits outside the collision envelope (cloth distance + body thickness, 12 mm)
# so the rest pose begins without contact pushes; the lining is ~6 mm inside.
PROXY_CLEARANCE = 0.014
VISIBLE_CLEARANCE = 0.004
# Soft goal toward the skinned rest jacket: firm leather that keeps its cut
# and returns to the same drape. Collisions override it.
GOAL_TRUST_STRAIN, GOAL_FADE_STRAIN = 0.03, 0.12
GOAL_WEIGHT_BODY = 0.6
GOAL_WEIGHT_SLEEVE = 0.25
SAFETY_OFFSET = 0.0015
SELF_GAP = 0.0025
TOUCHING_RADIUS = 0.010


def log(*a):
    print("[jacket_cloth]", *a, flush=True)


# ---------------------------------------------------------------- helpers

def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    meshes = [o for o in set(bpy.data.objects) - before if o.type == "MESH"]
    assert len(meshes) == 1, (path, meshes)
    return meshes[0]


def weld(obj, dist=1e-5):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=dist)
    bm.to_mesh(obj.data)
    bm.free()


def apply_modifier(obj, mod):
    with bpy.context.temp_override(object=obj, active_object=obj):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def coords(obj, evaluated=False):
    if evaluated:
        dg = bpy.context.evaluated_depsgraph_get()
        me = obj.evaluated_get(dg).data
    else:
        me = obj.data
    a = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", a)
    a = a.reshape(-1, 3)
    m = np.array(obj.matrix_world)
    return a @ m[:3, :3].T + m[:3, 3]


def bvh_of(obj, evaluated=True):
    dg = bpy.context.evaluated_depsgraph_get()
    ob = obj.evaluated_get(dg) if evaluated else obj
    me = ob.to_mesh()
    verts = [obj.matrix_world @ v.co for v in me.vertices]
    polys = [tuple(p.vertices) for p in me.polygons]
    ob.to_mesh_clear()
    return BVHTree.FromPolygons(verts, polys, all_triangles=False), verts, polys


def neighbours(bm):
    return [[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]


def smooth_field(field, nbrs, iters, keep=None):
    f = field.copy()
    for _ in range(iters):
        g = np.array([f[n].mean(0) if n else f[i] for i, n in enumerate(nbrs)])
        if keep is not None:
            g[keep] = f[keep]
        f = g
    return f


def link(obj, coll):
    for c in obj.users_collection:
        c.objects.unlink(obj)
    coll.objects.link(obj)


# ---------------------------------------------------------------- build

def build_rig(body):
    arm = bpy.data.armatures.new("BodyRig")
    rig = bpy.data.objects.new("BodyRig", arm)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    names = {}
    for name, (h, t) in JOINTS.items():
        sides = [name]
        if name.endswith(".L"):
            sides.append(name[:-2] + ".R")
        for n in sides:
            mirror = n.endswith(".R")
            b = arm.edit_bones.new(n)
            b.head = Vector((-h[0], h[1], h[2]) if mirror else h)
            b.tail = Vector((-t[0], t[1], t[2]) if mirror else t)
            b.align_roll(Vector((0, -1, 0)))
            names[n] = b
    for n, b in names.items():
        base = n.split(".")[0]
        if base in PARENTS:
            p = PARENTS[base] + (n[n.index("."):] if "." in n and PARENTS[base] not in ("chest", "pelvis") else "")
            b.parent = names[p]
            b.use_connect = (b.head - names[p].tail).length < 1e-4
    bpy.ops.object.mode_set(mode="OBJECT")
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    body.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    missing = sum(1 for v in body.data.vertices if not v.groups)
    log("rig weights: vertices without weights", missing)
    return rig


def animate(rig):
    scene = bpy.context.scene
    pb = rig.pose.bones
    for b in pb:
        b.rotation_mode = "XYZ"
    for f, clav, raise_, fwd, bend in MOTION:
        pb["clavicle.L"].rotation_euler = (0, 0, math.radians(clav))
        pb["upper_arm.L"].rotation_euler = (math.radians(fwd), 0, math.radians(raise_))
        pb["forearm.L"].rotation_euler = (math.radians(bend), 0, 0)
        for n in ("clavicle.L", "upper_arm.L", "forearm.L"):
            pb[n].keyframe_insert("rotation_euler", frame=f)
    act = rig.animation_data.action
    act.name = "RaiseBendLower"
    for fc in getattr(act, "fcurves", []):
        for k in fc.keyframe_points:
            k.interpolation = "BEZIER"
            k.easing = "AUTO"
    scene.frame_start, scene.frame_end = 1, FRAME_END
    scene.render.fps = FPS


def islands(bm):
    bm.faces.ensure_lookup_table()
    seen, out = set(), []
    for f in bm.faces:
        if f.index in seen:
            continue
        stack, isl = [f], []
        seen.add(f.index)
        while stack:
            x = stack.pop()
            isl.append(x)
            for e in x.edges:
                for y in e.link_faces:
                    if y.index not in seen:
                        seen.add(y.index)
                        stack.append(y)
        out.append(isl)
    return out


def outer_skin(jacket, body_bvh):
    """Outer layer of the closed jacket shell.

    A ray leaving a lining face crosses the garment cavity and meets skin
    first. A ray leaving the outer layer meets nothing, or other fabric (the
    sleeve underside faces the torso panel). Where a ray finds nothing, the
    nearest skin normal decides.
    """
    jacket_bvh = BVHTree.FromObject(jacket, bpy.context.evaluated_depsgraph_get())
    bm = bmesh.new()
    bm.from_mesh(jacket.data)
    bm.normal_update()
    inner = []
    for f in bm.faces:
        c = f.calc_center_median()
        n = f.normal
        start = c + n * 0.003
        hb = body_bvh.ray_cast(start, n, 0.4)
        hj = jacket_bvh.ray_cast(start, n, 0.4)
        if hb[0] is not None and (hj[0] is None or hb[3] < hj[3]):
            inner.append(f)
        elif hb[0] is None and hj[0] is None:
            loc, bn, _, _ = body_bvh.find_nearest(c)
            if n.dot(bn) <= 0:
                inner.append(f)
    bmesh.ops.delete(bm, geom=inner, context="FACES")
    # The lining is its own thin layer whose back faces the outer shell, so it
    # can pass the ray test. Only the outer shell is one connected piece.
    parts = sorted(islands(bm), key=len, reverse=True)
    bmesh.ops.delete(bm, geom=[f for isl in parts[1:] for f in isl], context="FACES")
    me = bpy.data.meshes.new("JacketOuterSkin")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new("JacketOuterSkin", me)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    return obj


def build_proxy(skin, target_faces=4000):
    """Even quad cage over the outer jacket surface (QuadriFlow), relaxed and reprojected."""
    skin_bvh = BVHTree.FromObject(skin, bpy.context.evaluated_depsgraph_get())
    proxy = skin.copy()
    proxy.data = skin.data.copy()
    proxy.name = proxy.data.name = "JacketClothProxy"
    bpy.context.scene.collection.objects.link(proxy)
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    proxy.select_set(True)
    bpy.context.view_layer.objects.active = proxy
    bpy.ops.object.quadriflow_remesh(target_faces=target_faces, use_preserve_sharp=False,
                                     use_preserve_boundary=True, use_mesh_symmetry=False,
                                     smooth_normals=False, mode="FACES")
    bm = bmesh.new()
    bm.from_mesh(proxy.data)
    median = float(np.median([e.calc_length() for e in bm.edges]))
    bad = [f for f in bm.faces if max(e.calc_length() for e in f.edges) > 3 * median
           or f.calc_area() < 0.02 * median * median]
    bmesh.ops.delete(bm, geom=bad, context="FACES")
    parts = sorted(islands(bm), key=len, reverse=True)
    bmesh.ops.delete(bm, geom=[f for isl in parts[1:] for f in isl], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    for _ in range(6):
        short = [e for e in bm.edges if e.calc_length() < 0.5 * median]
        if not short:
            break
        bmesh.ops.collapse(bm, edges=short[: max(1, len(short) // 2)])
    for _ in range(6):
        bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=0.6,
                              use_axis_x=True, use_axis_y=True, use_axis_z=True)
        for v in bm.verts:
            v.co = skin_bvh.find_nearest(v.co)[0]
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=8)
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method="BEAUTY", ngon_method="BEAUTY")
    # Surface Deform rejects degenerate faces and edges shared by three faces.
    for _ in range(3):
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-4)
        extra = []
        for e in bm.edges:
            if len(e.link_faces) > 2:
                extra.extend(sorted(e.link_faces, key=lambda f: f.calc_area())[:len(e.link_faces) - 2])
        bmesh.ops.delete(bm, geom=list(set(extra)), context="FACES")
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
        parts = sorted(islands(bm), key=len, reverse=True)
        bmesh.ops.delete(bm, geom=[f for isl in parts[1:] for f in isl], context="FACES")
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    assert not any(len(e.link_faces) > 2 for e in bm.edges), "non-manifold proxy edge"
    assert min(f.calc_area() for f in bm.faces) > 1e-9, "degenerate proxy face"
    assert len(islands(bm)) == 1, "proxy split into pieces"
    lengths = [e.calc_length() for e in bm.edges]
    bm.to_mesh(proxy.data)
    bm.free()
    log("proxy", len(proxy.data.vertices), "verts", len(proxy.data.polygons), "tris",
        f"edge mm min {min(lengths) * 1000:.1f} median {median * 1000:.1f}")
    return proxy


def sleeve_fit(rig, objects):
    """Pose the original sleeves onto the arms with the coat.glb shoulder and elbow fit."""
    for o in objects:
        for x in bpy.context.view_layer.objects:
            x.select_set(False)
        o.select_set(True)
        rig.select_set(True)
        bpy.context.view_layer.objects.active = rig
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    pb = rig.pose.bones
    for side, fit in SLEEVE_FIT.items():
        sgn = 1 if side == "L" else -1
        up, fa = pb[f"upper_arm.{side}"], pb[f"forearm.{side}"]
        S = Vector(up.bone.head_local)
        E = Vector(fa.bone.head_local)
        Rs = Euler([math.radians(a) for a in fit["shoulder"]]).to_matrix().to_4x4()
        Re = Euler([math.radians(a) for a in fit["elbow"]]).to_matrix().to_4x4()
        Ms = Matrix.Translation(S) @ Rs @ Matrix.Translation(-S)
        E2 = Ms @ E
        Me = Matrix.Translation(E2) @ Re @ Matrix.Translation(-E2)
        up.matrix = Ms @ up.bone.matrix_local
        bpy.context.view_layer.update()
        fa.matrix = Me @ Ms @ fa.bone.matrix_local
        bpy.context.view_layer.update()
    for o in objects:
        mod = next(m for m in o.modifiers if m.type == "ARMATURE")
        apply_modifier(o, mod)
        o.parent = None
        o.vertex_groups.clear()
    for b in pb:
        b.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()


def signed_distance(points, body_bvh):
    s = np.empty(len(points))
    nn = np.empty((len(points), 3))
    for i, q in enumerate(points):
        loc, n, _, d = body_bvh.find_nearest(Vector(q))
        s[i] = d if (Vector(q) - loc).dot(n) >= 0 else -d
        nn[i] = n
    return s, nn


def fit_shape(proxy, body, visible):
    """Fit shape key that clears every visible layer of the jacket from the rest body.

    The lining hangs up to 45 mm inside the outer shell, so the clearance is
    measured on the visible meshes (driven by the proxy) rather than assumed
    from shell thickness. Pushes needed by visible vertices are carried to
    their nearest proxy vertices, smoothed, and iterated.
    """
    body_bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
    bm = bmesh.new()
    bm.from_mesh(proxy.data)
    nbrs = neighbours(bm)
    bm.free()
    P = np.array([v.co[:] for v in proxy.data.vertices])
    proxy.shape_key_add(name="Basis")
    key = proxy.shape_key_add(name="Fit")
    key.value = 1.0
    for o in visible:
        bind_drive(o, proxy)
    s0, _ = signed_distance(P, body_bvh)
    v0 = np.concatenate([signed_distance(coords(o), body_bvh)[0] for o in visible])
    Q = P.copy()
    for it in range(80):
        key.data.foreach_set("co", Q.astype(np.float32).ravel())
        proxy.data.update()
        bpy.context.view_layer.update()
        kd = KDTree(len(Q))
        for i, q in enumerate(Q):
            kd.insert(q, i)
        kd.balance()
        push = np.zeros_like(Q)
        mag = np.zeros(len(Q))
        sp, npn = signed_distance(Q, body_bvh)
        need = PROXY_CLEARANCE - sp
        own = need > 0
        push[own] = npn[own] * need[own, None]
        mag[own] = need[own]
        worst = 1.0
        for o in visible:
            V = coords(o, evaluated=True)
            sv, nv = signed_distance(V, body_bvh)
            worst = min(worst, sv.min())
            for i in np.where(sv < VISIBLE_CLEARANCE)[0]:
                want = VISIBLE_CLEARANCE - sv[i] + 0.0005
                for _, j, _ in kd.find_n(V[i], 4):
                    if want > mag[j]:
                        mag[j] = want
                        push[j] = nv[i] * want
        if not mag.any():
            break
        hit = np.where(mag > 0)[0]
        # Spread each push smoothly over the surrounding fabric so the coat
        # inflates without bumps; repeated passes make up the magnitude.
        spread = smooth_field(push, nbrs, 10)
        scale = mag.max() / max(np.linalg.norm(spread, axis=1).max(), 1e-9)
        Q = Q + spread * min(scale, 3.0) * 0.6
        log(f"clearance pass {it + 1}: visible min {worst * 1000:.1f} mm, proxy min {sp.min() * 1000:.1f} mm, pushed {len(hit)}")
    v1 = np.concatenate([signed_distance(coords(o, evaluated=True), body_bvh)[0] for o in visible])
    s1, _ = signed_distance(Q, body_bvh)
    moved = np.linalg.norm(Q - P, axis=1)
    stats = {
        "proxy_vertices": len(P),
        "original_visible_inside_body_vertices": int((v0 < 0).sum()),
        "original_visible_min_clearance_mm": float(v0.min() * 1000),
        "fit_visible_min_clearance_mm": float(v1.min() * 1000),
        "fit_proxy_min_clearance_mm": float(s1.min() * 1000),
        "fit_offset_max_mm": float(moved.max() * 1000),
        "fit_offset_p95_mm": float(np.percentile(moved, 95) * 1000),
        "clearance_iterations": it + 1,
        "sleeve_fit_degrees": SLEEVE_FIT,
    }
    log("fit", stats)
    return key, stats


def skin_proxy(proxy, rig):
    """Heat-weight the proxy to the rig so its pin goals ride on the skeleton."""
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    proxy.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    proxy.parent = None
    proxy.matrix_world = Matrix.Identity(4)
    missing = sum(1 for v in proxy.data.vertices if not v.groups)
    log("proxy skin: vertices without weights", missing)


def cloth_setup(proxy, body, pin_names=("neck", "chest")):
    col = body.modifiers.new("Collision", "COLLISION")
    c = body.collision
    c.thickness_outer = 0.006
    c.cloth_friction = 8.0
    c.damping = 0.2
    c.use_culling = False  # collide from both sides: nothing may pass through

    # Pin a narrow band of the back collar so the coat hangs from the neck
    pin = proxy.vertex_groups.new(name="Pin")
    P = coords(proxy)
    top = P[:, 2].max()
    band = np.where((P[:, 2] > top - 0.035) & (P[:, 1] > 0.0))[0]
    reliability = goal_reliability(proxy, body)
    arm_groups = {g.index for g in proxy.vertex_groups if g.name.split(".")[0] in ("upper_arm", "forearm", "hand")}
    for v in proxy.data.vertices:
        on_arm = sum(g.weight for g in v.groups if g.group in arm_groups)
        w = GOAL_WEIGHT_BODY + (GOAL_WEIGHT_SLEEVE - GOAL_WEIGHT_BODY) * min(on_arm, 1.0)
        pin.add([v.index], w * float(reliability[v.index]), "REPLACE")
    pin.add([int(i) for i in band], 1.0, "REPLACE")
    log("goal: vertices with full shape memory", int((reliability > 0.99).sum()),
        "faded", int(((reliability > 0) & (reliability <= 0.99)).sum()), "free", int((reliability == 0).sum()))

    # Layers that already touch at rest (collar fold, pocket flaps, cuff
    # turn-backs) are sewn together in a real coat. Leave them out of
    # self-collision so they don't repel each other; every other region
    # collides with itself.
    fit = np.array([v.co[:] for v in proxy.data.shape_keys.key_blocks["Fit"].data])
    adj = [set() for _ in fit]
    for e in proxy.data.edges:
        a, b = e.vertices
        adj[a].add(b)
        adj[b].add(a)
    kd = KDTree(len(fit))
    for i, v in enumerate(fit):
        kd.insert(v, i)
    kd.balance()
    touching = set()
    for i, v in enumerate(fit):
        ring = set(adj[i])
        for j in list(adj[i]):
            ring |= adj[j]
        for _, j, _ in kd.find_range(v, TOUCHING_RADIUS):
            if j != i and j not in ring:
                touching.add(i)
                touching |= adj[i]
    selfgrp = proxy.vertex_groups.new(name="SelfCollide")
    selfgrp.add([i for i in range(len(fit)) if i not in touching], 1.0, "REPLACE")

    mod = proxy.modifiers.new("Cloth", "CLOTH")
    s = mod.settings
    s.quality = 16
    s.mass = 0.45
    s.air_damping = 1.0
    s.bending_model = "ANGULAR"
    s.tension_stiffness = s.compression_stiffness = 160.0
    s.shear_stiffness = 80.0
    s.bending_stiffness = 60.0
    s.tension_damping = s.compression_damping = s.shear_damping = 25.0
    s.bending_damping = 1.0
    s.vertex_group_mass = "Pin"
    s.pin_stiffness = 1.0
    s.rest_shape_key = proxy.data.shape_keys.key_blocks["Fit"]
    cs = mod.collision_settings
    cs.use_collision = True
    cs.collision_quality = 8
    cs.distance_min = 0.006
    cs.impulse_clamp = 0.0
    cs.use_self_collision = True
    cs.self_distance_min = SELF_GAP
    cs.vertex_group_self_collisions = "SelfCollide"
    cs.self_friction = 5.0
    cs.self_impulse_clamp = 0.0
    pc = mod.point_cache
    pc.frame_start, pc.frame_end = 1, FRAME_END
    log("pinned", len(band), "proxy vertices;", len(touching), "pre-touching vertices left out of self-collision")
    return mod


def goal_reliability(proxy, body):
    """Per-vertex trust in the skinned rest jacket as a shape-memory goal.

    Plays the clip on the armature-deformed proxy alone. Where the skinned
    shape stretches or compresses its edges, or comes near the skin, the goal
    would pull the cloth into an impossible shape, so its strength fades out
    there and collisions and cloth stiffness take over.
    """
    scene = bpy.context.scene
    fit = np.array([v.co[:] for v in proxy.data.shape_keys.key_blocks["Fit"].data])
    E = np.array([e.vertices[:] for e in proxy.data.edges])
    rest = np.linalg.norm(fit[E[:, 0]] - fit[E[:, 1]], axis=1)
    worst = np.zeros(len(fit))
    near = np.zeros(len(fit), bool)
    scene.frame_set(1)
    rest_sd, _ = signed_distance(coords(proxy, evaluated=True),
                                 BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get()))
    for f in range(1, FRAME_END + 1, 3):
        scene.frame_set(f)
        X = coords(proxy, evaluated=True)
        dev = np.abs(np.linalg.norm(X[E[:, 0]] - X[E[:, 1]], axis=1) / rest - 1.0)
        np.maximum.at(worst, E[:, 0], dev)
        np.maximum.at(worst, E[:, 1], dev)
        bvh = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
        sd, _ = signed_distance(X, bvh)
        # Only where skinning squeezes the goal toward the skin (elbow crease,
        # armpit); sleeve segments riding rigidly on a bone keep their goal.
        near |= (sd < 0.010) & (sd < rest_sd - 0.006)
    scene.frame_set(1)
    r = np.clip(1.0 - (worst - GOAL_TRUST_STRAIN) / GOAL_FADE_STRAIN, 0.0, 1.0)
    r[near] = 0.0
    bm = bmesh.new()
    bm.from_mesh(proxy.data)
    nbrs = neighbours(bm)
    bm.free()
    for _ in range(2):  # spread the untrusted zones a little, then soften the edges
        r = np.array([min(r[i], r[n].min()) if n else r[i] for i, n in enumerate(nbrs)])
    return smooth_field(r[:, None], nbrs, 3)[:, 0]


def bind_drive(visible, proxy):
    """Surface Deform the visible jacket onto the proxy at its undeformed basis."""
    sd = visible.modifiers.new("ClothDrive", "SURFACE_DEFORM")
    sd.target = proxy
    sd.falloff = 4.0
    with bpy.context.temp_override(object=visible, active_object=visible):
        bpy.ops.object.surfacedeform_bind(modifier=sd.name)
    bpy.context.view_layer.update()
    visible.evaluated_get(bpy.context.evaluated_depsgraph_get())
    assert sd.is_bound, visible.name


def add_safety(visible, body):
    """Final guarantee: any visible vertex that ends up inside the skin is moved out."""
    sw = visible.modifiers.new("KeepOutsideBody", "SHRINKWRAP")
    sw.target = body
    sw.wrap_method = "NEAREST_SURFACEPOINT"
    sw.wrap_mode = "OUTSIDE"
    sw.offset = SAFETY_OFFSET


def stage_build(args):
    jacket_path = Path(args.jacket)
    head = jacket_path.read_bytes()[:64]
    if head.startswith(b"version https://git-lfs"):
        sys.exit(f"{jacket_path} is a Git LFS pointer. Run git lfs pull or pass --jacket.")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    body = import_glb(TEST / "character.glb")
    body.name = "Body"
    weld(body)
    coat = import_glb(TEST / "coat.glb")
    coat.name = "CoatFitReference"
    weld(coat)

    t = time.time()
    orig = import_glb(jacket_path)
    weld(orig, 1e-6)
    orig.data.transform(Matrix.Translation(JACKET_OFFSET) @ Matrix.Scale(JACKET_SCALE, 4))
    orig.matrix_world = Matrix.Identity(4)
    log("original jacket", len(orig.data.vertices), "verts", f"{time.time() - t:.1f}s")
    lods = {}
    for name, tris in (("Jacket", 120000), ("JacketPreview", 44000)):
        o = orig.copy()
        o.data = orig.data.copy()
        o.name = o.data.name = name
        scene.collection.objects.link(o)
        dec = o.modifiers.new("Decimate", "DECIMATE")
        dec.ratio = tris / len(orig.data.polygons)
        apply_modifier(o, dec)
        lods[name] = o
        log("visible", name, len(o.data.vertices), "verts")
    bpy.data.objects.remove(orig)
    for m in bpy.data.meshes:
        if m.users == 0:
            bpy.data.meshes.remove(m)

    rig = build_rig(body)
    sleeve_fit(rig, list(lods.values()))
    animate(rig)

    dg = bpy.context.evaluated_depsgraph_get()
    body_bvh = BVHTree.FromObject(body, dg)
    skin = outer_skin(lods["JacketPreview"], body_bvh)
    proxy = build_proxy(skin)
    bpy.data.objects.remove(skin)
    scene.frame_set(1)
    _, fit_stats = fit_shape(proxy, body, list(lods.values()))
    skin_proxy(proxy, rig)
    cloth_setup(proxy, body)
    for o in lods.values():
        add_safety(o, body)

    sim = bpy.data.collections.new("Simulation")
    ref = bpy.data.collections.new("Reference")
    scene.collection.children.link(sim)
    scene.collection.children.link(ref)
    link(proxy, sim)
    link(coat, ref)
    lods["JacketPreview"].hide_render = True
    lods["JacketPreview"].hide_viewport = True
    proxy.hide_render = True
    proxy.display_type = "WIRE"
    ref.hide_render = True
    ref.hide_viewport = True
    scene["jacket_cloth"] = json.dumps({"fit": fit_stats})
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), compress=False)
    log("saved", BLEND)


# ---------------------------------------------------------------- sim

def stage_sim(args):
    bpy.ops.wm.open_mainfile(filepath=str(BLEND))
    scene = bpy.context.scene
    proxy = bpy.data.objects["JacketClothProxy"]
    t = time.time()
    with bpy.context.temp_override(scene=scene):
        bpy.ops.ptcache.free_bake_all()
        bpy.ops.ptcache.bake_all(bake=True)
    log("baked", f"{time.time() - t:.1f}s", proxy.modifiers["Cloth"].point_cache.is_baked)
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), compress=False)


# ---------------------------------------------------------------- check

def overlap_count(a_obj, b_obj):
    a, _, _ = bvh_of(a_obj)
    b, _, _ = bvh_of(b_obj)
    return len(a.overlap(b))


def self_overlaps(obj):
    tree, verts, polys = bvh_of(obj)
    pairs = tree.overlap(tree)
    sets = [set(p) for p in polys]
    return sum(1 for i, j in pairs if i < j and not (sets[i] & sets[j]))


def penetration(jacket, body):
    """Jacket vertices inside the body, and body vertices inside the jacket shell."""
    jb, jv, jp = bvh_of(jacket)
    bb, bv, bp = bvh_of(body)
    inside_body, depth = 0, 0.0
    for v in jv:
        loc, n, _, d = bb.find_nearest(v, 0.05)
        if loc is not None and (v - loc).dot(n) < 0:
            inside_body += 1
            depth = max(depth, d)
    inside_jacket = 0
    for v in bv:
        loc, n, _, d = jb.find_nearest(v, 0.02)
        if loc is not None and (v - loc).dot(n) < 0:
            inside_jacket += 1
    return inside_body, depth, inside_jacket


def edge_strain(obj, rest_lengths, edges):
    P = coords(obj, evaluated=True)
    L = np.linalg.norm(P[edges[:, 0]] - P[edges[:, 1]], axis=1)
    r = L / rest_lengths
    return float(np.percentile(r, 99)), float(r.max()), float(np.percentile(r, 1))


def stage_check(args):
    bpy.ops.wm.open_mainfile(filepath=str(BLEND))
    scene = bpy.context.scene
    body = bpy.data.objects["Body"]
    proxy = bpy.data.objects["JacketClothProxy"]
    jacket = bpy.data.objects["Jacket"]
    preview = bpy.data.objects["JacketPreview"]
    preview.hide_viewport = False
    safety = [o.modifiers["KeepOutsideBody"] for o in (jacket, preview)]

    edges = np.array([e.vertices[:] for e in proxy.data.edges])
    fit = np.array([v.co[:] for v in proxy.data.shape_keys.key_blocks["Fit"].data])
    rest = np.linalg.norm(fit[edges[:, 0]] - fit[edges[:, 1]], axis=1)
    pe = np.array([e.vertices[:] for e in preview.data.edges])
    scene.frame_set(1)
    for m in safety:
        m.show_viewport = False
    bpy.context.view_layer.update()
    P0 = coords(preview, evaluated=True)
    prest = np.linalg.norm(P0[pe[:, 0]] - P0[pe[:, 1]], axis=1)
    base_self = self_overlaps(preview)
    jacket_base = coords(jacket)  # the decimated original after the sleeve fit
    shapes = {}

    frames, prev = [], None
    for f in range(1, FRAME_END + 1):
        scene.frame_set(f)
        row = {"frame": f}
        X = coords(proxy, evaluated=True)
        row["proxy_speed_mm_per_frame"] = float(np.linalg.norm(X - prev, axis=1).mean() * 1000) if prev is not None else 0.0
        prev = X
        row["proxy_strain_p99"], row["proxy_strain_max"], row["proxy_compress_p1"] = edge_strain(proxy, rest, edges)
        if f % 4 == 0 or f == 1:
            for m in safety:
                m.show_viewport = False
            bpy.context.view_layer.update()
            row["raw_preview_inside_body"], row["raw_preview_depth_mm"], row["raw_body_inside_preview"] = penetration(preview, body)
            row["raw_preview_body_tri_crossings"] = overlap_count(preview, body)
            Pv = coords(preview, evaluated=True)
            r = np.linalg.norm(Pv[pe[:, 0]] - Pv[pe[:, 1]], axis=1) / prest
            row["preview_strain_p99"] = float(np.percentile(r, 99))
            for m in safety:
                m.show_viewport = True
            bpy.context.view_layer.update()
            row["preview_inside_body"], row["preview_depth_mm"], row["body_inside_preview"] = penetration(preview, body)
            row["preview_body_tri_crossings"] = overlap_count(preview, body)
            row["jacket_body_tri_crossings"] = overlap_count(jacket, body)
            row["preview_self_crossings"] = self_overlaps(preview) - base_self
            if f in (1, MOTION[1][0], FRAME_END):
                shapes[f] = coords(jacket, evaluated=True)
            log(json.dumps(row))
        frames.append(row)

    def worst(k):
        vals = [r[k] for r in frames if k in r]
        return max(vals) if vals else None

    summary = {k: worst(k) for k in frames[-1].keys() if k != "frame"}
    summary.update({k: worst(k) for k in frames[4].keys() if k != "frame"})
    summary["settle_speed_last_12_frames_mm"] = float(np.mean([r["proxy_speed_mm_per_frame"] for r in frames[-12:]]))
    summary["preview_rest_self_crossings"] = base_self
    def dist(a, b):
        d = np.linalg.norm(a - b, axis=1) * 1000
        return {"median_mm": float(np.median(d)), "p95_mm": float(np.percentile(d, 95)), "max_mm": float(d.max())}

    settled = MOTION[1][0]
    fidelity = {
        "first_frame_vs_fitted_original": dist(shapes[1], jacket_base),
        "settled_vs_fitted_original": dist(shapes[settled], jacket_base),
        "end_vs_settled_before_motion": dist(shapes[FRAME_END], shapes[settled]),
    }
    log("fidelity", json.dumps(fidelity, indent=1))
    report = {
        "fit": json.loads(scene.get("jacket_cloth", "{}")).get("fit"),
        "fidelity": fidelity,
        "worst": summary,
        "frames": frames,
    }
    REPORT.write_text(json.dumps(report, indent=1))
    log("summary", json.dumps(summary, indent=1))
    if args.renders:
        review_renders(Path(args.renders))


def review_renders(out):
    out.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "TEXTURE"
    scene.render.resolution_x = scene.render.resolution_y = 640
    cam_data = bpy.data.cameras.new("ReviewCam")
    cam_data.type, cam_data.ortho_scale = "ORTHO", 1.6
    cam = bpy.data.objects.new("ReviewCam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    views = {
        "front": ((0, -4, 0.3), (0, 0, 0.3)),
        "left": ((4, 0, 0.3), (0, 0, 0.3)),
        "back": ((0, 4, 0.3), (0, 0, 0.3)),
        "three-quarter": ((2.6, -2.8, 0.9), (0.15, 0, 0.35)),
    }
    for f in (1, 24, 48, 60, 72, 84, 96, 116, 136, 150, FRAME_END):
        scene.frame_set(f)
        for name, (loc, tgt) in views.items():
            cam.location = loc
            cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
            scene.render.filepath = str(out / f"f{f:03d}-{name}.png")
            bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)


# ---------------------------------------------------------------- export

def stage_export(args):
    bpy.ops.wm.open_mainfile(filepath=str(BLEND))
    scene = bpy.context.scene
    body = bpy.data.objects["Body"]
    rig = bpy.data.objects["BodyRig"]
    preview = bpy.data.objects["JacketPreview"]
    preview.hide_viewport = False
    frames = list(range(EXPORT_START, FRAME_END + 1, EXPORT_STEP))
    if frames[-1] != FRAME_END:
        frames.append(FRAME_END)

    # Bake the driven preview jacket into one shape key per sampled frame.
    scene.frame_set(frames[0])
    dg = bpy.context.evaluated_depsgraph_get()
    base = bpy.data.meshes.new_from_object(preview.evaluated_get(dg))
    baked = bpy.data.objects.new("Jacket", base)
    scene.collection.objects.link(baked)
    baked.shape_key_add(name="Basis")
    for f in frames:
        scene.frame_set(f)
        co = coords(preview, evaluated=True)
        k = baked.shape_key_add(name=f"f{f:03d}", from_mix=False)
        k.data.foreach_set("co", co.astype(np.float32).ravel())
    keys = baked.data.shape_keys
    keys.use_relative = True
    for i, f in enumerate(frames):
        kb = keys.key_blocks[f"f{f:03d}"]
        for g, v in ((frames[i - 1] if i else None, 0.0), (f, 1.0), (frames[i + 1] if i + 1 < len(frames) else None, 0.0)):
            if g is None:
                continue
            kb.value = v
            kb.keyframe_insert("value", frame=g)
    for fc in getattr(keys.animation_data.action, "fcurves", []):
        for k in fc.keyframe_points:
            k.interpolation = "LINEAR"

    # Lighter textures for the browser copy of the material.
    mat = baked.data.materials[0].copy()
    mat.name = "JacketPreview"
    for node in mat.node_tree.nodes:
        if node.type == "TEX_IMAGE" and node.image:
            img = node.image.copy()
            side = 2048 if max(img.size) > 2048 else img.size[0]
            img.scale(side, side)
            img.name = node.image.name + "-preview"
            node.image = img
    baked.data.materials[0] = mat

    for o in bpy.context.view_layer.objects:
        o.select_set(o in (baked, body, rig))
    body.modifiers["Collision"].show_viewport = False
    scene.frame_start, scene.frame_end = EXPORT_START, FRAME_END
    bpy.ops.export_scene.gltf(
        filepath=str(PREVIEW_GLB),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_animations=True,
        export_animation_mode="SCENE",
        export_morph=True,
        export_morph_normal=False,
        export_skins=True,
        export_image_format="JPEG",
        export_jpeg_quality=88,
    )
    log("exported", PREVIEW_GLB, f"{PREVIEW_GLB.stat().st_size / 1e6:.1f} MB", len(frames), "frames")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--stage", default="all", choices=["build", "sim", "check", "export", "all"])
    ap.add_argument("--jacket", default=str(ORIGINAL))
    ap.add_argument("--renders", default="")
    args = ap.parse_args(argv)
    stages = ["build", "sim", "check", "export"] if args.stage == "all" else [args.stage]
    for s in stages:
        globals()["stage_" + s](args)


if __name__ == "__main__":
    main()
