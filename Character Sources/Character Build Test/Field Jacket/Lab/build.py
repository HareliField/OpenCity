"""Build a self-contained wind lab for a fitted garment, using Blender's Python."""

from pathlib import Path
from time import perf_counter, strftime
import argparse, json, sys, tempfile
import bpy, numpy as np
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from bundle import assemble, common, motion
from adapter import build as constraints, check_body
from sleeves import apply as index_cuffs, read_groups, add_ease
from verify_pack import check


def parse():
    p = argparse.ArgumentParser()
    p.add_argument(
        "--tests",
        nargs="+",
        choices=["jump", "fall", "walk", "drops"],
        default=[],
        help="Optional full-body and paired free-drop simulations",
    )
    p.add_argument("--profile", type=Path, default=HERE / "profiles/garment.json")
    p.add_argument("--output", type=Path)
    p.add_argument(
        "--cached",
        action="store_true",
        help="Also export an existing checked Blender animation",
    )
    p.add_argument(
        "--solve",
        action="store_true",
        help="Simulate this body animation before export",
    )
    p.add_argument(
        "--field",
        action="store_true",
        help="Use the supplied cut and fitting pose for the Field jacket",
    )
    return p.parse_args(
        sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    )


def mesh(obj):
    return obj.evaluated_get(bpy.context.evaluated_depsgraph_get())


def coords(ob):
    a = np.empty((len(ob.data.vertices), 3), "f")
    ob.data.vertices.foreach_get("co", a.ravel())
    M = np.asarray(ob.matrix_world, dtype=float)
    return np.ascontiguousarray(a @ M[:3, :3].T + M[:3, 3])


def read(obj, texture, folder, normal=None):
    o = mesh(obj)
    m = o.data
    if len(m.polygons) != len(m.loop_triangles):
        raise ValueError(f"Apply triangulation to {obj.name} before export")
    if not m.uv_layers.active:
        raise ValueError(f"{obj.name} needs UV coordinates")
    tris = np.array([t.vertices[:] for t in m.loop_triangles], "i")
    loops = np.array([t.loops[:] for t in m.loop_triangles], "i")
    uv = np.empty((len(m.loops), 2), "f")
    m.uv_layers.active.data.foreach_get("uv", uv.ravel())
    if not np.isfinite(uv).all():
        raise ValueError("Invalid UV coordinates")
    if len(m.materials) != 1 or not m.materials[0] or not m.materials[0].node_tree:
        raise ValueError(f"{obj.name} needs one material with a base-color image")
    images = [
        node
        for node in m.materials[0].node_tree.nodes
        if node.type == "TEX_IMAGE" and node.image
    ]

    def imageFor(key):
        for node in images:
            for link in node.outputs["Color"].links:
                if key == "normal" and link.to_node.type == "NORMAL_MAP":
                    return node.image
                if key == "color" and link.to_socket.name == "Base Color":
                    return node.image
        if key == "color":
            return next(
                (i.image for i in images if i.image.colorspace_settings.name == "sRGB"),
                None,
            )

    def store(im, name):
        if im is None:
            raise ValueError(f"{obj.name} needs a base-color image")
        target = folder / name
        im = im.original
        if not im.packed_file and im.source == "FILE" and im.filepath:
            original = Path(bpy.path.abspath(im.filepath, library=im.library))
            if original.is_file():
                raw = original.read_bytes()
                if raw.startswith((b"\xff\xd8", b"\x89PNG")):
                    target.write_bytes(raw)
                    return
        if im.packed_file:
            raw = im.packed_file.data
            if raw.startswith((b"\xff\xd8", b"\x89PNG")):
                target.write_bytes(raw)
                return
        # Keep the source datablock and all user files unchanged.
        tmp = im.copy()
        try:
            tmp.filepath_raw = str(target)
            tmp.file_format = "PNG"
            tmp.save()
        finally:
            bpy.data.images.remove(tmp)

    store(imageFor("color"), texture)
    if normal:
        im = imageFor("normal")
        if im:
            store(im, normal)
        else:
            # A neutral tangent-space normal, without inventing surface detail.
            tmp = bpy.data.images.new("Flat normal", width=4, height=4)
            tmp.colorspace_settings.name = "Non-Color"
            tmp.pixels[:] = [0.5, 0.5, 1, 1] * 16
            try:
                tmp.filepath_raw = str(folder / normal)
                tmp.file_format = "PNG"
                tmp.save()
            finally:
                bpy.data.images.remove(tmp)
    x = coords(o)
    if not np.isfinite(x).all() or np.max(np.abs(x)) > 5:
        raise ValueError("Use metres and center the subject near the origin")
    return dict(p=x, f=tris, uv=uv[loops].reshape(-1, 2), c=x[None])


def validate(garment, body):
    for data, n, m in [(garment, 12288, 24000), (body, 65000, 130000)]:
        if not 2 <= len(data["f"]) <= m or not 3 <= len(data["p"]) <= n:
            raise ValueError("Mesh outside solver capacity")
        data["tree"] = BVHTree.FromPolygons(
            data["p"].tolist(), data["f"].tolist(), all_triangles=True
        )
    if garment["tree"].overlap(body["tree"]):
        raise ValueError("Fix the visible garment/skin intersections before export")
    tri = garment["f"]
    faces = list(map(frozenset, tri))
    if any(
        i < j and faces[i].isdisjoint(faces[j])
        for i, j in garment["tree"].overlap(garment["tree"])
    ):
        raise ValueError("Garment intersects itself")
    distances = []
    for v in garment["p"]:
        pt, n, _, d = body["tree"].find_nearest(v)
        distances.append(d)
    if min(distances) < 0.001:
        raise ValueError("Allow at least 1 mm clearance at rest")
    # One outward test for each connected component. The body must be closed.
    links = [[] for _ in garment["p"]]
    for a, b, c in tri:
        links[a].extend([b, c])
        links[b].extend([a, c])
        links[c].extend([a, b])
    seen = set()
    for start in range(len(links)):
        if start in seen:
            continue
        v = garment["p"][start]
        x, y, z = (body["p"][body["f"]] - v).transpose(1, 0, 2)
        dot = lambda a, b: (a * b).sum(1)
        a, b, c = [np.linalg.norm(i, axis=1) for i in (x, y, z)]
        winding = np.arctan2(
            dot(x, np.cross(y, z)),
            a * b * c + c * dot(x, y) + a * dot(y, z) + b * dot(z, x),
        ).sum() / (2 * np.pi)
        if not np.isfinite(winding) or abs(winding) > 0.01:
            raise ValueError(
                "Garment inside the body or body is not a closed oriented surface"
            )
        todo = [start]
        while todo:
            i = todo.pop()
            if i not in seen:
                seen.add(i)
                todo.extend(links[i])


def collect(obj, data, scene):
    x = []
    for k in range(scene.frame_start, scene.frame_end + 1):
        scene.frame_set(k)
        o = mesh(obj)
        if len(o.data.vertices) != len(data["p"]) or len(o.data.loop_triangles) != len(
            data["f"]
        ):
            raise ValueError("Topology changed through animation")
        a = np.empty_like(data["f"])
        o.data.loop_triangles.foreach_get("vertices", a.ravel())
        if not np.array_equal(a, data["f"]):
            raise ValueError("Face order changed")
        a = coords(o)
        if not np.isfinite(a).all() or np.abs(a).max() > 12:
            raise ValueError("Invalid or out-of-range moving coordinates")
        x.append(a)
    return np.array(x)


def run():
    start = perf_counter()
    args = parse()
    if args.cached and args.solve:
        raise ValueError("Choose cached or solve")
    if args.field:
        args.profile = HERE / "profiles/field.json"
    path = Path(bpy.data.filepath)
    target = (args.output or path.with_name(path.stem + " Lab.html")).resolve()
    if not args.output and target.exists():
        target = target.with_name(target.stem + strftime(" %Y%m%d-%H%M%S") + ".html")
    if target.exists() or target.suffix.lower() != ".html":
        raise ValueError("Choose a new .html output path")
    scene = bpy.context.scene
    scene.frame_set(scene.frame_start)
    spec = json.loads(args.profile.read_text())
    actor = bpy.data.objects[spec.get("body", "Body")]
    jacket = bpy.data.objects[
        "Field jacket" if args.field else spec.get("garment", "Garment")
    ]
    if spec.get("units") != "m" or abs(scene.unit_settings.scale_length - 1) > 1e-6:
        raise ValueError("Apply scale in metres")
    with tempfile.TemporaryDirectory() as name:
        work = Path(name)
        out = work / "assets"
        out.mkdir()
        body = read(actor, "Image_0.jpg", work)
        cloth = read(jacket, "olive.jpg", work, "folds.jpg")
        if args.field:
            # Use the supplied skin mesh directly for the standing wind
            # test. A neutral armature evaluation can still shift a float by
            # one ULP. Keep the evaluated body for the animated trajectories.
            neutral = coords(actor)
            if (
                neutral.shape != body["p"].shape
                or np.max(abs(neutral - body["p"])) > 0.0001
            ):
                raise ValueError("Restore the supplied first-frame fitting pose")
            body["p"] = neutral
        check_body(body["p"], body["f"])
        if args.field:
            validate(cloth, body)
            cloth["p"] = coords(jacket)
        sourceFaces = cloth["f"]
        seeds = {} if args.field else read_groups(mesh(jacket), spec)
        order = index_cuffs(cloth, spec, seeds)
        if spec.get("sleeveEasePercent"):
            if args.field or args.cached:
                raise ValueError(
                    "Ease changes the reference cut. Use an unbaked garment and a new solve."
                )
            from adapter import validate_profile

            validate_profile(cloth["p"], cloth["f"], spec)
            add_ease(cloth, spec)
        if not args.field:
            validate(cloth, body)
        prepared = constraints(cloth["p"], cloth["f"], spec)
        from transfer import check_topology

        check_topology(cloth, spec, args.field)
        if args.cached or args.solve:
            if scene.frame_end <= scene.frame_start:
                raise ValueError("Set the animation range")
            body["c"] = collect(actor, body, scene)
            fps = scene.render.fps / scene.render.fps_base
            if args.cached:
                samples = collect(jacket, dict(cloth, f=sourceFaces), scene)
                cloth["c"] = (
                    samples
                    if order is None
                    else np.ascontiguousarray(samples[:, order])
                )
            else:
                from transfer import simulate

                cloth["c"] = simulate(work, cloth, body, spec, fps, args.field)
            motion(out, "lift", cloth["c"], body["c"], fps)
        common(out, cloth, body, spec, prepared)
        from transfer import verify_start

        verify_start(work, cloth, body, spec, args.field)
        names = ["lift"] if args.cached or args.solve else []
        if args.tests:
            from scenarios import trials

            names.extend(trials(args.tests, out, cloth, body, spec, args.field))
        if names:
            check(out, HERE.parent / "solver", names, generic=not args.field)
        assemble(work, out, HERE / "web", target)
    print("Built", target, "in", round(perf_counter() - start, 1), "seconds")


if __name__ == "__main__":
    run()
