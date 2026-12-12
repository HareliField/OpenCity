"""Re-simulate a single character motion or matched release test, using true impact substeps."""

import ctypes as C
import runpy, tempfile, subprocess
from pathlib import Path
import numpy as np
import bpy
from bundle import animate, motion


def project(api, rest, faces, c, b, t, drop, rate=None, passes=0, profile=None):
    """Enforce strain and contact, optionally damping sudden changes of the local material frame."""
    e, _ = api["links"](faces)
    ptr = api["ptr"]
    args = [
        len(rest),
        ptr(rest),
        len(faces),
        ptr(faces),
        len(b[0]),
        ptr(b),
        len(t),
        ptr(t),
        len(e),
        ptr(e),
        len(c),
        ptr(c),
    ]
    with tempfile.TemporaryDirectory() as tmp:
        solver = api["compile_lib"](
            tmp,
            "project",
            api["material_flags"](profile)
            + [
                "-DFABRIC_FLOOR=1",
                "-DFABRIC_DROP=" + str(int(drop)),
                "-DFABRIC_AIR=1.0",
            ],
        )
        damp = C.CDLL(str(Path(tmp) / "project.dylib")).damp
        damp.restype = C.c_double
        solver(*args, C.c_double(1.055), 6)
        for _ in range(passes):
            worst = damp(
                len(rest),
                ptr(rest),
                len(faces),
                ptr(faces),
                len(c),
                ptr(c),
                C.c_double(rate),
                8,
            )
            solver(*args, C.c_double(1.055), 3)
            if worst <= rate + 0.002:
                break
    return c


# Seven intervals with the most rapid armhole rotation or close hand passage
# on the supplied 117-frame gait. Record all ten intermediate solver ticks.
WALK_DENSE = {18, 22, 36, 47, 48, 51, 84}


def finish_walk(api, rest, f, t, c, b, profile):
    # Regularize the changes of material directions where the moving arm
    # briefly traps a fold under the shoulder. Index ranges below refer to
    # samples AFTER inserting the internal solver ticks. Each window holds
    # both ends still. All contact and length checks run again afterwards.
    if len(c) != 117 + 10 * len(WALK_DENSE):
        raise ValueError("Expected the supplied walk clock")
    schedule = [(18, 36, 12), (51, 66, 12), (89, 114, 12), (14, 41, 22), (14, 41, 20)]
    edges, _ = api["links"](f)
    ptr = api["ptr"]
    with tempfile.TemporaryDirectory() as tmp:
        flags = api["material_flags"](profile) + [
            "-DFABRIC_DROP=0",
            "-DFABRIC_FLOOR=1",
            "-DFABRIC_AIR=1.0",
        ]
        solver = api["compile_lib"](tmp, "project", flags)
        damp = C.CDLL(str(Path(tmp) / "project.dylib")).damp
        damp.restype = C.c_double
        for i, j, passes in schedule:
            q = c[i:j]
            skin = b[i:j]
            first = q[0].copy()
            last = q[-1].copy()
            args = [
                len(rest),
                ptr(rest),
                len(f),
                ptr(f),
                len(skin[0]),
                ptr(skin),
                len(t),
                ptr(t),
                len(edges),
                ptr(edges),
                len(q),
                ptr(q),
            ]
            for _ in range(passes):
                w = damp(
                    len(rest),
                    ptr(rest),
                    len(f),
                    ptr(f),
                    len(q),
                    ptr(q),
                    C.c_double(0.17),
                    14,
                )
                q[0] = first
                q[-1] = last
                solver(*args, C.c_double(1.055), 3)
                q[0] = first
                q[-1] = last
                if w < 0.18:
                    break


DROPS = {"low": (0.65, 145, 450), "medium": (1.45, 170, 450), "high": (2.20, 203, 450)}


def release(pose, h):
    a = np.deg2rad(-82.0)
    c, s = np.cos(a), np.sin(a)
    result = pose @ np.array([[1, 0, 0], [0, c, s], [0, -s, c]])
    result[:, 2] += h - 0.95 - result[:, 2].min()
    return np.ascontiguousarray(result)


def solve(solver, name, rest, f, initial, skin=None, t=None, profile=None):
    api = runpy.run_path(str(solver / "rebake.py"))
    drop = skin is None
    fps = 90 if drop else 30
    start = None
    if drop:
        h, n, rate = DROPS[name[:-1]]
        # A single distant, inactive triangle supplies the native ABI's empty
        # actor slot. The free garment sees no body contact in this test.
        skin = np.repeat(
            np.array([[[0.0, 0.0, -10.0], [1.0, 0.0, -10.0], [0.0, 1.0, -10.0]]]),
            n,
            axis=0,
        )
        t = np.array([[0, 1, 2]], "i")
        start = release(initial, h)
        hit = round(fps * np.sqrt(2 * h / 9.81))
        air = int(name[-1])
        if air:
            hit += dict(low=2, medium=6, high=12)[name[:-1]]
        trial = {"rate": rate, "capture": range(hit - 2, hit + 11), "air": air}
    else:
        fall = name == "fall"
        trial = {
            "rate": 420 if fall else 300,
            "capture": range(30, 35) if fall else range(39, 46),
        }
        if name == "walk":
            trial = {"rate": 330, "capture": WALK_DENSE, "transport": True}
    with tempfile.TemporaryDirectory() as tmp:
        solution = api["simulate"](
            tmp, rest, f, skin, t, fps, profile=profile, trial=trial, initial=start
        )
    times, x = solution
    b = animate(skin, times)
    if name == "walk":
        projected = project(api, rest, f, x, b, t, False, 0.25, 3, profile)
        finish_walk(api, rest, f, t, projected, b, profile)
    else:
        projected = project(
            api,
            rest,
            f,
            x,
            b,
            t,
            drop,
            0.24 if drop else 0.47,
            3 if drop else 2,
            profile,
        )
    if drop:
        # The angular/temporal projection is allowed to change the landing.
        # It must have no influence on the matched release at time zero.
        projected[0] = start
    with tempfile.TemporaryDirectory() as tmp:
        api["verify"](tmp, rest, f, b, t, projected, generic=profile is not None)
    extra = {}
    if drop:
        contact = np.where(projected[:, :, 2].min(1) < -0.945)[0][0]
        extra = {"impact": float(times[contact] / fps), "height": float(h)}
    return projected, None if drop else b, fps, times, extra


def trials(tests, assets, cloth, body, spec, field):
    """Generate the requested extra tracks. Never save over a source scene."""
    here = Path(__file__).resolve().parent
    solver = here.parent / "solver"
    # Field drops start from the fitted simulation before its last crease
    # finish. This is a single rest pose, shared by every release height.
    initial = (
        np.load(here / "profiles/release.npy").astype(float) if field else cloth["c"][0]
    )
    names = []
    for key in dict.fromkeys(tests):
        if key == "drops":
            names.extend(k + str(air) for k in DROPS for air in (0, 1))
        else:
            names.append(key)
    for name in names:
        print("Baking", name, flush=True)
        skin = None
        if name in ("walk", "jump", "fall"):
            if spec.get("body", "Body") != "Body" or "BodyRig" not in bpy.data.objects:
                raise ValueError(
                    "The sample actions need the supplied character rig. Use --solve to retarget a different animation."
                )
            with tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / "body.npz"
                subprocess.run(
                    [
                        bpy.app.binary_path,
                        "-b",
                        bpy.data.filepath,
                        "-t",
                        "2",
                        "--python-exit-code",
                        "1",
                        "-P",
                        str(here / "poses.py"),
                        "--",
                        name,
                        str(path),
                    ],
                    check=True,
                )
                with np.load(path) as poses:
                    skin, pelvis = poses["positions"], poses["pelvis"]
                if (
                    skin[0].shape != body["p"].shape
                    or np.max(abs(skin[0] - body["p"])) > 0.0001
                ):
                    raise ValueError(
                        "The body must match the supplied rig and fitting pose."
                    )
        sample, b, fps, clock, meta = solve(
            solver,
            name,
            cloth["p"],
            cloth["f"],
            initial,
            skin,
            body["f"],
            None if field else spec,
        )
        if name == "walk":
            meta["path"] = b[:, pelvis].mean(1)[:, :2].round(6).tolist()
        motion(assets, name, sample, b, fps, clock, **meta)
        del sample, b, skin
    return names
