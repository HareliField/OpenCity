"""Render checked lab positions and actual worker recordings in Blender Cycles.

This script runs against Field Jacket.blend in a background process. It makes a
temporary studio and never saves the scene. Each frame is a separate image so
a long render can resume with the same settings.
"""

from pathlib import Path
import argparse, json, math, sys, zlib, shutil
import bpy, numpy as np
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from bundle import decode


def arguments():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "assets", type=Path, help="Folder with geometry and track .bin and .json files"
    )
    p.add_argument("destination", type=Path)
    p.add_argument("--wind", type=Path, help="Output directory of tests/wind.cjs")
    p.add_argument(
        "--shots",
        nargs="+",
        required=True,
        choices=["lift", "detail", "walk", "wind", "pull", "jump", "fall", "drop"],
    )
    p.add_argument("--quality", type=int, default=14, help="Cycles sample count")
    p.add_argument("--width", type=int, default=1440)
    p.add_argument("--cpu", action="store_true", help="Use the CPU instead of Metal")
    p.add_argument(
        "--reserve-mib",
        type=int,
        default=0,
        help="Stop cleanly before the next frame if free space falls below this value",
    )
    p.add_argument("--only", nargs="*", type=int)
    return p.parse_args(sys.argv[sys.argv.index("--") + 1 :])


def motion(data, name, base):
    info = json.loads((data / (name + ".json")).read_text())
    block = zlib.decompress((data / (name + ".bin")).read_bytes())
    result = {
        "times": np.array(info["times"]),
        "path": np.asarray(info["path"]) if "path" in info else None,
    }
    for key in ["cloth", "body"]:
        if key not in info:
            continue
        entry = info[key]
        offset = entry["start"]
        end = offset + entry["size"]
        pos = decode(block[offset:end], info["frames"])
        if key == "body":
            ids = np.frombuffer(block, "<u4", entry["points"], end)
            x = np.tile(base, (len(pos), 1, 1))
            x[:, ids] = pos
            pos = x
        result[key] = pos
    return result


def sample(m, key, t):
    clock = m["times"]
    k = max(0, min(len(clock) - 2, np.searchsorted(clock, t) - 1))
    fraction = np.clip((t - clock[k]) / (clock[k + 1] - clock[k]), 0, 1)
    x = m[key]
    return x[k] * (1.0 - fraction) + x[k + 1] * fraction


def ramp(a, b, x):
    u = min(1.0, max(0.0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


def assign(o, x):
    o.data.vertices.foreach_set("co", np.ascontiguousarray(x, dtype="f").ravel())
    o.data.update()


def prepare(args):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = args.quality
    s.cycles.use_denoising = True
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_min_samples = min(6, args.quality)
    s.cycles.adaptive_threshold = 0.047
    s.cycles.max_bounces = 4
    s.cycles.diffuse_bounces = 2
    s.cycles.use_animated_seed = False
    s.render.resolution_x = args.width
    s.render.resolution_y = int(args.width * 5 / 8)
    s.render.resolution_percentage = 100
    s.render.use_persistent_data = True
    s.render.image_settings.file_format = "JPEG"
    s.render.image_settings.quality = 97
    if sys.platform == "darwin" and not args.cpu:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        try:
            prefs.compute_device_type = "METAL"
            prefs.refresh_devices()
            for d in prefs.devices:
                d.use = d.type == "METAL"
            if any(d.use for d in prefs.devices):
                s.cycles.device = "GPU"
        except (TypeError, RuntimeError):
            pass
    skin = bpy.data.objects["Body"]
    coat = bpy.data.objects["Field jacket"]
    skin.parent = None
    skin.modifiers.clear()
    coat.shape_key_clear()
    s.camera.animation_data_clear()
    s.camera.data.lens = 55
    s.camera.data.dof.use_dof = False
    for o in bpy.data.objects:
        if o.name == "Studio backdrop":
            o.hide_render = True
    # Retain the supplied weave/normal and character maps. Shade the reverse of
    # the actual sheet slightly darker inside the cuff and along the opening.
    tree = coat.data.materials[0].node_tree
    fabric = tree.nodes["Principled BSDF"]
    fabric.inputs["Roughness"].default_value = 0.86
    fabric.inputs["Sheen Weight"].default_value = 0.175
    link = fabric.inputs["Base Color"].links[0]
    geom = tree.nodes.new("ShaderNodeNewGeometry")
    tint = tree.nodes.new("ShaderNodeMixRGB")
    tint.blend_type = "MULTIPLY"
    tint.inputs[2].default_value = (0.60, 0.62, 0.65, 1)
    tree.links.new(geom.outputs["Backfacing"], tint.inputs[0])
    tree.links.new(link.from_socket, tint.inputs[1])
    tree.links.new(tint.outputs[0], fabric.inputs["Base Color"])
    person = skin.data.materials[0].node_tree.nodes["Principled BSDF"]
    person.inputs["Specular IOR Level"].default_value = 0.34
    # A single seamless sweep. The foreground is level with the lab mat.
    steps = (
        [(-12.0, 0.0)]
        + [
            (2.8 + 2.5 * math.sin(x), 2.5 * (1 - math.cos(x)))
            for x in np.linspace(0, math.pi / 2, 36)
        ]
        + [(5.3, 16.0)]
    )
    xyz = [(side, y, z - 0.9506) for y, z in steps for side in (-14.0, 14.0)]
    mesh = bpy.data.meshes.new("Sweep")
    mesh.from_pydata(
        xyz, [], [(i, i + 1, i + 3, i + 2) for i in range(0, len(xyz) - 2, 2)]
    )
    mesh.update()
    for tri in mesh.polygons:
        tri.use_smooth = True
    stage = bpy.data.objects.new("Studio floor", mesh)
    s.collection.objects.link(stage)
    surface = bpy.data.materials["Seamless"]
    stage.data.materials.append(surface)
    base = surface.node_tree.nodes["Principled BSDF"]
    base.inputs["Base Color"].default_value = (0.36, 0.375, 0.348, 1.0)
    base.inputs["Roughness"].default_value = 0.86
    world = s.world.node_tree.nodes.get("Background")
    world.inputs[0].default_value = (0.66, 0.73, 0.82, 1)
    world.inputs[1].default_value = 0.35
    s.view_settings.exposure = 0.08
    # Large sources give continuous gradients down a sleeve and a soft cast
    # shadow with a sharper edge at ground contact.
    for name, position, energy, size, color in [
        ("Area", (-2.25, -2.15, 2.62), 235, 2.65, (1.0, 0.921, 0.844)),
        ("Area.001", (2.10, -1.56, 1.41), 68, 2.35, (0.84, 0.92, 1.0)),
        ("Area.002", (1.05, 1.6, 2.13), 208, 1.72, (1.0, 0.938, 0.84)),
    ]:
        obj = bpy.data.objects[name]
        obj.location = Vector(position)
        obj.rotation_euler = (
            (Vector((0.0, 0.0, 0.24)) - obj.location)
            .to_track_quat("-Z", "Y")
            .to_euler()
        )
        obj.data.energy = energy
        obj.data.size = size
        obj.data.color = color
    second = coat.copy()
    second.data = coat.data.copy()
    s.collection.objects.link(second)
    return s, skin, coat, second, stage


def camera(s, center, yaw, pitch, distance):
    a = s.camera
    center = Vector(center)
    offset = Vector(
        (
            math.sin(yaw) * math.cos(pitch),
            -math.cos(yaw) * math.cos(pitch),
            math.sin(pitch),
        )
    )
    a.location = center + offset * distance
    a.rotation_euler = (center - a.location).to_track_quat("-Z", "Y").to_euler()


def render(args, shot, s, skin, coat, second, stage, base, origin):
    drop = shot == "drop"
    live = shot in ("wind", "pull")
    second.hide_render = not drop
    skin.hide_render = drop
    coat.location = (0.0, 0.0, 0.0)
    stage.rotation_euler[2] = {
        "walk": 0.82,
        "fall": 1.08,
        "jump": 0.60,
        "detail": -0.76,
        "lift": -0.27,
        "wind": 0.23,
        "pull": -0.19,
        "drop": -0.12,
    }[shot]
    if drop:
        a = motion(args.assets, "high1", base)
        b = motion(args.assets, "high0", base)
        count = 107
    elif live:
        source = args.wind / ("qa-" + ("turn" if shot == "wind" else "hem"))
        props = json.loads(source.with_suffix(".json").read_text())
        poses = np.fromfile(source.with_suffix(".raw"), "<f4").reshape(
            -1, len(coat.data.vertices), 3
        )
        if len(poses) != props["details"]["expected"]:
            raise ValueError("Worker run must be complete")
        clock = np.array([0.0] + [x[0] for x in props["results"]])
        if len(clock) != len(poses) + 1:
            raise ValueError("Bad wind recording")
        a = {"times": clock, "cloth": np.concatenate((origin[None], poses))}
        count = int(round(clock[-1] * 30)) + 1
        assign(skin, base)
    else:
        a = motion(args.assets, "lift" if shot == "detail" else shot, base)
        count = 77 if shot == "detail" else int(round(a["times"][-1] * 30)) + 1
    root = args.destination / shot
    root.mkdir(parents=True, exist_ok=True)
    print(shot, count, flush=True)
    lights = [bpy.data.objects[name] for name in ["Area", "Area.001", "Area.002"]]
    initial = [obj.location.copy() for obj in lights]
    for i in (
        [int(count * 0.46), count - 1, 0] + list(range(count))
        if not args.only
        else args.only
    ):
        if not 0 <= i < count:
            continue
        dest = root / f"{i:03d}.jpg"
        if dest.exists():
            continue
        if args.reserve_mib and shutil.disk_usage(root).free < args.reserve_mib * 2**20:
            raise OSError("Low free space. Reuse the same arguments to resume.")
        t = i / 30
        if shot == "detail":
            t = 1.26 + i / 60
        if drop:
            t = i / 72
        cloth = sample(a, "cloth", t)
        assign(coat, cloth)
        if not live and not drop:
            assign(skin, sample(a, "body", t))
        if drop:
            assign(second, sample(b, "cloth", t))
            yaw = -0.12
            for o, sign in ((coat, -1), (second, 1)):
                o.location = Vector(
                    (sign * 0.87 * math.cos(yaw), sign * 0.87 * math.sin(yaw), 0)
                )
            q = ramp(0.4, 1.08, t)
            camera(s, (0, 0, 0.55 - 1.357 * q), yaw, 0.36 + 0.59 * q, 6.94 - 1.59 * q)
        elif shot == "wind":
            camera(s, (0.0, 0, 0.302), 0.31 - 0.23 * ramp(0, 4, t), 0.028, 3.64)
        elif shot == "pull":
            camera(s, (0.033, -0.012, 0.17), -0.18, 0.075, 2.58)
        elif shot == "lift":
            camera(
                s,
                (0.035 + 0.065 * ramp(0, 1.32, t), 0, 0.293),
                -0.46 + 0.33 * ramp(0.06, 4.85, t),
                0.066,
                3.76,
            )
        elif shot == "detail":
            center = cloth[1720 + 32 * 4 : 1720 + 32 * 25].mean(0)
            yaw = -0.71 + 0.43 * ramp(1.26, 2.56, t)
            center = center + 0.092 * np.array([math.cos(yaw), math.sin(yaw), 0])
            camera(s, center, yaw, 0.14 + 0.13 * ramp(1.26, 2.56, t), 1.31)
        elif shot == "walk":
            x, y = sample(a, "path", t)
            camera(
                s,
                (x * 0.5, y - 0.063, -0.008),
                0.94 - 0.56 * ramp(0.16, 3.9, t),
                0.073,
                5.58,
            )
            for obj, p in zip(lights, initial):
                obj.location = p + Vector((0, y * 0.87, 0))
        elif shot == "jump":
            camera(s, (0, 0, 0.131), 0.59, 0.083, 6.17)
        else:
            q = ramp(0.29, 1.39, t)
            camera(
                s,
                (0, 0.67 * q, -0.027 - 0.603 * q),
                1.08,
                0.085 + 0.549 * q,
                5.7 - 1.35 * q,
            )
        tmp = dest.with_suffix(".partial.jpg")
        s.render.filepath = str(tmp)
        bpy.ops.render.render(write_still=True)
        tmp.replace(dest)
    for obj, p in zip(lights, initial):
        obj.location = p


def run():
    args = arguments()
    scene = prepare(args)
    cfg = json.loads((args.assets / "geometry.json").read_text())
    raw = zlib.decompress((args.assets / "geometry.bin").read_bytes())

    def positions(key):
        offset, size, n = cfg["layout"][key]
        return np.frombuffer(raw, "<f4", size // 4, offset).reshape(n, 3)

    for shot in args.shots:
        render(args, shot, *scene, positions("skin"), positions("start"))


if __name__ == "__main__":
    run()
