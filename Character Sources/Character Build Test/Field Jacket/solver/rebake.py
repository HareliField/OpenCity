"""Blender background script. Re-simulate directly against evaluated skin triangles."""

from pathlib import Path
import base64
import runpy
import ctypes as C
import json, subprocess, sys, tempfile
import bpy, numpy as np

here = Path(__file__).resolve().parent


topology = runpy.run_path(str(here / "topology.py"))


def ptr(a):
    assert a.flags.c_contiguous
    return C.c_void_p(a.ctypes.data)


def compile_lib(tmp, name, defines=()):
    target = Path(tmp) / (name + ".dylib")
    subprocess.run(
        [
            "clang++",
            "-std=c++20",
            "-O3",
            "-dynamiclib",
            *defines,
            *(["-ffast-math"] if name != "verify" else []),
            str(here / (name + ".cpp")),
            "-o",
            str(target),
        ],
        check=True,
    )
    lib = C.CDLL(str(target))
    fn = getattr(lib, "run" if name == "physics" else name)
    fn.restype = None
    return fn


def coords(vertices):
    p = np.empty((len(vertices), 3), "f")
    vertices.foreach_get("co", p.ravel())
    return p.astype(float)


def triangles(mesh):
    f = np.array([t.vertices[:] for t in mesh.loop_triangles], dtype="i")
    assert f.shape == (len(mesh.polygons), 3)
    return f


def read_frames(obj, scene):
    result = []
    for i in range(scene.frame_start, scene.frame_end + 1):
        scene.frame_set(i)
        o = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        if not np.allclose(o.matrix_world, np.eye(4), atol=1.0e-6):
            raise ValueError("Use pose bones, keeping objects at identity.")
        result.append(coords(o.data.vertices))
    return np.array(result)


def links(f):
    opposite = {}
    for a, b, c in f:
        for i, j, k in [(a, b, c), (b, c, a), (c, a, b)]:
            opposite.setdefault(tuple(sorted((i, j))), []).append(k)
    return np.array(sorted(opposite), "i"), np.array(
        [v for v in opposite.values() if len(v) == 2], "i"
    )


def material_flags(profile):
    if profile is None:
        return []
    defines = [
        "-DFABRIC_GENERIC=1",
        "-DFABRIC_PAIRS=" + str(int(bool(profile.get("pairedTriangles", False)))),
    ]
    for key, prop in [
        ("DRAG", "drag"),
        ("MASS", "density"),
        ("BEND", "nativeBend"),
        ("SKIN", "skinFriction"),
        ("SELF", "clothFriction"),
    ]:
        v = float(profile[prop])
        if not 0 < v <= 5:
            raise ValueError("Invalid " + prop)
        defines.append("-DFABRIC_" + key + "=" + repr(v))
    return defines


def simulate(tmp, rest, f, b, t, fps, profile=None, *, trial=None, initial=None):
    # Settle before output. No cloth vertex has a bone weight or target position.
    # Only skin samples from the armature are stored here. Settle the garment
    # under gravity from its eased cutting pose before the first visible frame.
    rest = np.ascontiguousarray(rest, dtype=np.float64)
    f = np.ascontiguousarray(f, dtype=np.int32)
    b = np.ascontiguousarray(b, dtype=np.float64)
    t = np.ascontiguousarray(t, dtype=np.int32)
    if not (np.isfinite(fps) and 1 <= fps <= 960):
        raise ValueError("Invalid sample rate")
    if rest.shape != (len(rest), 3) or b.ndim != 3 or b.shape[2] != 3 or not len(b):
        raise ValueError("Bad position buffers")
    if not np.isfinite(rest).all() or not np.isfinite(b).all():
        raise ValueError("Nonfinite coordinates")
    if any(
        indices.ndim != 2
        or indices.shape[1] != 3
        or not len(indices)
        or indices.min() < 0
        or indices.max() >= size
        for indices, size in [(f, len(rest)), (t, b.shape[1])]
    ):
        raise ValueError("Invalid triangles")
    defines = []
    if profile is None:
        sectionData = json.loads((here / "sleeves.json").read_text())["sections"]
        with np.load(here / "fitting.npz") as fitting:
            frames, moving, positions = (
                fitting["initial"],
                fitting["moving"],
                fitting["positions"],
            )
            intro = np.repeat(frames[None], len(positions), axis=0).astype(float)
            intro[:, moving] = positions
    else:
        # A portable input starts fitted in the first animated pose.
        intro = np.repeat(b[:1], 12, axis=0)
        sectionData = [
            (r["start"], r["count"], r["rows"]) for r in profile.get("hoops", [])
        ]
        defines = material_flags(profile)
    trial = trial or {}
    dropping = initial is not None
    if trial:
        defines.extend(
            [
                "-DFABRIC_DROP=" + str(int(dropping)),
                "-DFABRIC_FLOOR=1",
                "-DFABRIC_AIR=" + str(float(trial.get("air", 1.0))),
            ]
        )
    if dropping:
        initial = np.ascontiguousarray(initial, dtype=float)
        if initial.shape != rest.shape or not np.isfinite(initial).all():
            raise ValueError("Invalid release shape")
        preroll = 0
        bodies = b
    else:
        if intro.shape[1:] != b.shape[1:] or np.max(np.abs(intro[-1] - b[0])) > 0.0001:
            raise ValueError("Start in the fitted pose with the supplied body mesh")
        preroll = len(intro) + 15
        bodies = np.ascontiguousarray(
            np.concatenate(
                (
                    np.repeat(intro[:1], 3, axis=0),
                    intro,
                    np.repeat(b[:1], 12, axis=0),
                    b,
                )
            )
        )
    if not dropping and (
        trial.get("transport", False) or (profile and profile.get("transport", False))
    ):
        defines.append("-DFABRIC_TRANSPORT=" + str(max(1, preroll - 8)))
    edges, bends = links(f)
    args = [
        len(rest),
        ptr(rest),
        len(f),
        ptr(f),
        len(b[0]),
        ptr(bodies),
        len(t),
        ptr(t),
        len(edges),
        ptr(edges),
    ]
    sections = []
    for start, count, rows in sectionData:
        if (
            not (4 <= count <= 96)
            or rows < 1
            or start < 0
            or start + count * rows > len(rest)
        ):
            raise ValueError("Invalid sleeve section")
        for j in range(rows):
            sections.append([start + j * count, count, int(1000 * min(1, j / 6))])
    sections = np.ascontiguousarray(sections, dtype="i")
    cloth = np.empty((len(bodies), *rest.shape))
    sub = max(1, int(np.ceil(trial.get("rate", 270) / fps)))
    record = trial.get("capture")
    if record is not None:
        # Record the additional ticks inside each requested output interval.
        # The end ticks are already stored in the ordinary frame buffer.
        capture = np.full((len(bodies), sub), -1, "i")
        times = []
        ids = []
        for i in range(len(b)):
            if i and i - 1 in record:
                for k in range(sub - 1):
                    capture[i + preroll, k] = len(ids)
                    times.append(i - 1 + (k + 1) / sub)
                    ids.append(len(times) - 1)
            times.append(float(i))
        extra = np.empty((len(ids), *rest.shape))
    print("Simulating", len(bodies), "frames,", sub, "substeps", flush=True)
    compile_lib(tmp, "physics", defines)(
        *args,
        len(bends),
        ptr(bends),
        len(bodies),
        sub,
        84,
        C.c_double(1 / (fps * sub)),
        ptr(cloth),
        len(sections),
        ptr(sections),
        ptr(initial) if dropping else C.c_void_p(),
        ptr(capture) if record is not None else C.c_void_p(),
        ptr(extra) if record is not None else C.c_void_p(),
    )
    if record is not None:
        x = np.empty((len(times), *rest.shape))
        keep = np.ones(len(times), bool)
        if ids:
            x[ids] = extra
            keep[ids] = False
        x[keep] = cloth[preroll:]
        if not np.isfinite(x).all():
            raise ValueError("Unstable pose")
        return np.array(times), x
    if trial.get("raw"):
        return cloth[preroll:].copy()
    project = compile_lib(tmp, "project", defines)
    project(*args, len(bodies), ptr(cloth), C.c_double(1.057), 8)
    # Penalize rapid reversals of the projected trajectory. Re-apply hard
    # contacts and principal strain constraints after every pair of passes.
    for iteration in range(3 if dropping else 6):
        delta = 0.245 * (cloth[:-2] + cloth[2:] - 2 * cloth[1:-1])
        length = np.maximum(np.linalg.norm(delta, axis=2), 1e-10)
        cloth[1:-1] += (
            delta
            * np.minimum(1, (0.00058 if dropping else 0.0023) / length)[:, :, None]
        )
        if iteration % 2:
            project(*args, len(bodies), ptr(cloth), C.c_double(1.055), 4)
    # Bound abrupt variation of deformation across recorded frames. This
    # acts on the local metric; a translating panel is left unchanged.
    visible = np.ascontiguousarray(cloth[preroll:])
    steps = np.ascontiguousarray(bodies[preroll:])
    damp = C.CDLL(str(Path(tmp) / "project.dylib")).damp
    damp.restype = C.c_double
    for _ in range(4 if dropping else 9):
        worst = damp(
            len(rest),
            ptr(rest),
            len(f),
            ptr(f),
            len(visible),
            ptr(visible),
            C.c_double(0.21 if dropping else 0.172),
            8,
        )
        project(
            len(rest),
            ptr(rest),
            len(f),
            ptr(f),
            len(steps[0]),
            ptr(steps),
            len(t),
            ptr(t),
            len(edges),
            ptr(edges),
            len(steps),
            ptr(visible),
            C.c_double(1.055),
            3,
        )
        if worst < 0.175:
            break
    # After temporal regularization, limit local creases without pulling
    # through the body. Recompute contacts from the current sheet inside
    # each pass, then bound the change of material directions through time.
    if not trial:
        rounds = 4 if profile is None else int(profile.get("finishPasses", 0))
        if rounds:
            broaden = compile_lib(tmp, "broaden", defines)
            visibleArgs = [*args[:5], ptr(steps), *args[6:], len(visible), ptr(visible)]
            for _ in range(rounds):
                broaden(
                    *visibleArgs, 10, C.c_double(np.radians(39.0)), C.c_double(0.205)
                )
                damp(
                    len(rest),
                    ptr(rest),
                    len(f),
                    ptr(f),
                    len(visible),
                    ptr(visible),
                    C.c_double(0.164),
                    8,
                )
                project(*visibleArgs, C.c_double(1.055), 6)
        if profile is None or profile.get("limitFoldSpeed", False):
            # Couple successive dihedral changes in material coordinates.
            # A moving but flat panel is unaffected. Save the resting pose
            # so preparations and a live wind session start identically.
            first = visible[0].copy()
            rate = compile_lib(tmp, "rate", defines)
            targets = [*args[:5], ptr(steps), *args[6:], len(visible), ptr(visible)]
            for _ in range(5):
                rate(
                    *targets[:4],
                    len(visible),
                    ptr(visible),
                    C.c_double(np.radians(0.72)),
                    7,
                )
                damp(*targets[:4], len(visible), ptr(visible), C.c_double(0.164), 8)
                project(*targets, C.c_double(1.055), 6)
            visible[0] = first
    return visible


def write_cache(obj, c):
    obj.shape_key_clear()
    obj.shape_key_add(name="Cut", from_mix=False)
    keys = obj.data.shape_keys
    keys.use_relative = False
    for i, p in enumerate(c):
        k = obj.shape_key_add(name=f"Sample {i+1:03d}", from_mix=False)
        k.data.foreach_set("co", p.astype("f").ravel())
        k.interpolation = "KEY_LINEAR"
        if i == 0 or i == len(c) - 1:
            keys.eval_time = k.frame
            keys.keyframe_insert("eval_time", frame=i + 1)
    for layer in keys.animation_data.action.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    for pt in fc.keyframe_points:
                        pt.interpolation = "LINEAR"


def verify(tmp, rest, f, b, t, c, margin=0.001, generic=False):
    f = np.ascontiguousarray(f, dtype=np.int32)
    t = np.ascontiguousarray(t, dtype=np.int32)
    c = np.ascontiguousarray(c, dtype=np.float64)
    b = np.ascontiguousarray(b, dtype=np.float64)
    if b.ndim != 3 or b.shape[2] != 3 or len(b) < 2:
        raise ValueError("Need at least two complete poses")
    if any(
        z.ndim != 2 or z.shape[1] != 3 or not len(z) or z.min() < 0 or z.max() >= n
        for z, n in ((t, b.shape[1]), (f, len(rest)))
    ):
        raise ValueError("Invalid triangle buffer")
    if not (
        c.shape == (len(b), *rest.shape)
        and np.isfinite(c).all()
        and np.isfinite(b).all()
    ):
        raise ValueError("Invalid checked motion")
    # A connected surface with no crossings must be on the outside at
    # the start. Check the solid angle of the closed body at a cloth point.
    x, y, z = (b[0, t] - c[0, 0]).transpose(1, 0, 2)

    def dot(u, v):
        return np.sum(u * v, axis=1)

    a, d, e = [np.linalg.norm(v, axis=1) for v in (x, y, z)]
    winding = np.arctan2(
        dot(x, np.cross(y, z)),
        a * d * e + dot(x, y) * e + dot(y, z) * a + dot(z, x) * d,
    ).sum() / (2 * np.pi)
    if not np.isfinite(winding) or abs(winding) > 0.01:
        raise RuntimeError("Jacket begins inside the body")
    limits = runpy.run_path(str(here / "principal.py"))["stretch_limits"]
    peaks, minimum = limits(rest, f, c)
    r = np.zeros((len(b), 2, 3), "i")
    compile_lib(tmp, "verify")(
        len(rest),
        ptr(c),
        len(f),
        ptr(f),
        len(b[0]),
        ptr(b),
        len(t),
        ptr(t),
        len(b),
        C.c_double(margin),
        ptr(r),
    )
    surface = topology["check_surface"](rest, f, generic=generic)
    surface["lowerAreaBoundMM2"] = topology["min_area"](c, f)
    report = dict(
        surface=surface,
        frames=len(b),
        minDirectionalLengthBound=minimum,
        maxStretchPercent=100 * (max(peaks) - 1),
        marginMM=1000 * margin,
        unclearedBodyPairs=int(r[:, 0, 0].sum()),
        unclearedSelfPairs=int(r[:, 1, 0].sum()),
    )
    print(json.dumps(report, indent=2))
    if np.any(r[:, :, 0]) or max(peaks) > 1.06 or minimum < 0.85:
        raise RuntimeError("Contact or stretch check failed. No file written.")
    return [round(float((v - 1) * 100), 3) for v in peaks]


def export_preview(output, scene, b, t, c, f, strain):
    """Reuse the offline viewer and its textures, replacing geometry and timing."""
    template = (here.parent / "Jacket.html").read_text()
    head, body = template.split("const meta=", 1)
    _, tail = body.split("c=>c.charCodeAt(0)).buffer;", 1)
    data = bytearray()

    def add(a, typ):
        while len(data) % 4:
            data.append(0)
        offset = len(data)
        data.extend(a.astype(typ).tobytes())
        return [offset, a.size]

    def model(name, x, faces):
        mesh = bpy.data.objects[name].data
        if len(mesh.vertices) > 65535:
            raise ValueError("Unexpected topology")
        uv = np.empty((len(mesh.loops), 2), "f")
        mesh.uv_layers.active.data.foreach_get("uv", uv.ravel())
        x = x.astype("f")
        idx = np.where((x != x[0]).any(axis=(0, 2)))[0]
        return dict(
            points=add(x[0], "f"),
            moving=add(idx, "H"),
            poses=add(x[:, idx], "f"),
            index=add(faces, "H"),
            uv=add(uv, "f"),
        )

    meta = dict(
        body=model("Body", b, t),
        cloth=model("Field jacket", c, f),
        count=len(c),
        fps=scene.render.fps / scene.render.fps_base,
        strain=strain,
    )
    meta["cloth"]["cut"] = add(
        coords(bpy.data.objects["Field jacket"].data.vertices), "f"
    )
    header = (
        "const meta="
        + json.dumps(meta)
        + ", bytes=Uint8Array.from(atob('"
        + base64.b64encode(data).decode()
        + "'),c=>c.charCodeAt(0)).buffer;"
    )
    with output.open("x") as file:
        file.write(head + header + tail)


def main():
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    out = Path(args[0]).resolve() if args else None
    if out and out.with_suffix(".html").exists():
        raise ValueError("Choose a new output name.")
    if out and (out.exists() or out.suffix != ".blend"):
        raise ValueError("Choose a new .blend path.")
    scene = bpy.context.scene
    if scene.frame_start != 1 or scene.frame_end < 2:
        raise ValueError("Start at frame 1.")
    coat = bpy.data.objects["Field jacket"]
    body = bpy.data.objects["Body"]
    if coat.modifiers or any(m.type != "ARMATURE" for m in body.modifiers):
        raise ValueError("Keep original topology.")
    rest = coords(coat.data.vertices)
    f = triangles(coat.data)
    topology["check_surface"](rest, f)
    t = triangles(body.data)
    b = read_frames(body, scene)
    if np.max(np.abs(b[0] - coords(body.data.vertices))) > 0.0001:
        raise ValueError("Start at the fitted rest pose.")
    with tempfile.TemporaryDirectory() as tmp:
        if out:
            c = simulate(tmp, rest, f, b, t, scene.render.fps / scene.render.fps_base)
            write_cache(coat, c)
        evaluated = read_frames(coat, scene)
        strain = verify(tmp, rest, f, b, t, evaluated)
    if out:
        export_preview(out.with_suffix(".html"), scene, b, t, evaluated, f, strain)
        scene.frame_set(1)
        bpy.ops.wm.save_as_mainfile(filepath=str(out), compress=True)


if __name__ == "__main__":
    main()
