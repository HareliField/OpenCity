"""Coverage diagnostic for the test character. Run in Blender on unpacked data."""

from pathlib import Path
import numpy as np, json, zlib, sys, argparse
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from render import motion


def sample_points(p, t, sign):
    x, y, z = p[t].transpose(1, 0, 2)
    n = np.cross(y - x, z - x)
    n /= np.linalg.norm(n, axis=1)[:, None]
    m = (x + y + z) / 3
    selected = (
        (sign * m[:, 0] > 0.122)
        & (sign * m[:, 0] < 0.192)
        & (m[:, 2] > 0.528)
        & (m[:, 2] < 0.628)
        & (abs(m[:, 1] - 0.012) < 0.060)
        & (n[:, 2] > 0.54)
    )
    if selected.sum() < 30:
        raise ValueError("This diagnostic requires the supplied shoulder landmarks")
    return t[selected]


def check(b, c, f, targets):
    faces = f.tolist()
    results = {k: [] for k in targets}
    for pose, cloth in zip(b, c, strict=True):
        tree = BVHTree.FromPolygons(cloth.tolist(), faces, all_triangles=True)
        for key, points in targets.items():
            x, y, z = pose[points].transpose(1, 0, 2)
            n = np.cross(y - x, z - x)
            n /= np.linalg.norm(n, axis=1)[:, None]
            values = [
                tree.ray_cast(Vector(o), Vector(d), 0.105)[3]
                for o, d in zip((x + y + z) / 3, n)
            ]
            results[key].append(sum(v is not None for v in values) / len(values))
    return {
        key: {
            "landmarks": len(targets[key]),
            "initialPercent": round(100 * series[0], 2),
            "minPercent": round(100 * min(series), 2),
            "minSampleZeroBased": int(np.argmin(series)),
            "averagePercent": round(float(np.mean(series) * 100), 2),
            "lastPercent": round(100 * series[-1], 2),
            "samplesBelowHalf": int((np.asarray(series) < 0.5).sum()),
        }
        for key, series in results.items()
    }


def run():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("folder", type=Path, help="directory containing geometry.bin")
    p.add_argument("output", type=Path)
    p.add_argument("--wind", type=Path)
    args = p.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    if args.output.exists():
        raise FileExistsError("Choose a new report file")
    meta = json.loads((args.folder / "geometry.json").read_text())
    raw = zlib.decompress((args.folder / "geometry.bin").read_bytes())

    def unpack(k, t):
        i, n, size = meta["layout"][k]
        return np.frombuffer(raw, t, n // 4, i).reshape(size, -1)

    f = unpack("tri", "i")
    t = unpack("bodyTri", "i")
    skin = unpack("skin", "f")
    targets = {
        side: sample_points(skin, t, sign)
        for side, sign in [("left", 1), ("right", -1)]
    }
    result = {}
    for key in ["lift", "jump", "fall", "walk"]:
        if not (args.folder / (key + ".bin")).is_file():
            continue
        track = motion(args.folder, key, skin)
        result[key] = check(track["body"], track["cloth"], f, targets)
        print(key, result[key], flush=True)
        del track
    if args.wind:
        for path in sorted(args.wind.glob("qa-*.raw")):
            x = np.fromfile(path, "<f4").reshape(-1, meta["layout"]["cut"][2], 3)
            b = np.broadcast_to(skin, (len(x), *skin.shape))
            result[path.stem] = check(b, x, f, targets)
            print(path.stem, result[path.stem], flush=True)
    with args.output.open("x") as out:
        json.dump(result, out, indent=2)
        out.write("\n")


if __name__ == "__main__":
    run()
