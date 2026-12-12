"""Compare the same sleeve vertices in two Jacket.html exports with Blender's BVH."""

from pathlib import Path
import json, base64, sys, numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from motion_audit import decode
from compare_motion import skin


def bodyFaces(path):
    meta, blob = (
        Path(path)
        .read_text()
        .split("const meta=", 1)[1]
        .split(", bytes=Uint8Array.from(atob('", 1)
    )
    blob = base64.b64decode(blob.split("'", 1)[0], validate=True)
    k, n = json.loads(meta)["body"]["index"]
    return np.frombuffer(blob, "H", n, k).reshape(-1, 3)


def cross_section(q):
    d = q - q.mean(2, keepdims=True)
    return 0.5 * np.linalg.norm(np.cross(d, np.roll(d, -1, axis=2)).sum(2), axis=-1)


def analyze(versions):
    poses = {}
    clips = []
    t = None
    b = None
    for key, path in versions:
        x, idx, rate, sha = decode(path)
        if t is None:
            t = bodyFaces(path)
            b = skin(path)
            f = idx
            fps = rate
        elif not (
            np.array_equal(t, bodyFaces(path))
            and np.array_equal(f, idx)
            and fps == rate
            and np.max(np.linalg.norm(skin(path) - b, axis=2)) < 0.000001
        ):
            raise ValueError("Need the same visible triangles, fps and body motion.")
        poses[key] = x
        clips.append({"label": key, "bodySHA256": sha})
    frameCount = len(b)
    groups = json.loads(Path(__file__).with_name("sleeves.json").read_text())[
        "sections"
    ]
    subsets = [
        np.arange(count * rows).reshape(rows, count) + start
        for start, count, rows in groups
    ]
    both = np.array(subsets)
    triangles = t.tolist()
    results = {}
    clearance = {key: np.empty((len(b), *both.shape)) for key in poses}
    for k, frame in enumerate(b):
        tree = BVHTree.FromPolygons(frame.tolist(), triangles, all_triangles=True)
        for key, x in poses.items():
            clearance[key][k] = np.array(
                [tree.find_nearest(Vector(v))[3] * 1000 for v in x[k, both.ravel()]]
            ).reshape(both.shape)

    def measure(d):
        return {
            "medianGapMM": round(float(np.median(d)), 2),
            "under6mmPercent": round(float((d < 6).mean() * 100), 2),
        }

    for key, points in poses.items():
        obj = {}
        for j, group in enumerate(subsets):
            a = cross_section(points[:, group])
            ratio = a / a[0]
            u, v = np.unravel_index(np.argmin(ratio), ratio.shape)
            elbow = np.sum(a[:, 8:16], axis=1)
            d = clearance[key][:, j]
            obj["raisedSleeve" if j == 0 else "otherSleeve"] = {
                "minSectionAreaPercent": round(float(100 * ratio[u, v]), 2),
                "minSectionFrame": int(u + 1),
                "minSectionRowZeroBased": int(v),
                "minElbowAreaPercent": round(float(100 * elbow.min() / elbow[0]), 2),
                "all": measure(d),
                "liftAndBendFrames31to90": measure(d[30:90]),
                "perFrame": [measure(q) for q in d],
            }
        results[key] = obj
    return dict(
        clips=clips,
        frames=frameCount,
        fps=fps,
        method="Nearest visible body triangle at each vertex of each of 29 rings of 32. Cross section is half the magnitude of the oriented area sum, relative to the same ring at the first displayed pose. Elbow sums rows 8 through 15. Frame numbers start at 1.",
        results=results,
    )


if __name__ == "__main__":
    a, b, out = sys.argv[sys.argv.index("--") + 1 :]
    result = analyze([("previous", a), ("revised", b)])
    with Path(out).open("x") as fp:
        json.dump(result, fp, indent=2)
    for key, x in result["results"].items():
        for k, v in x.items():
            print(key, k, {i: j for i, j in v.items() if i != "perFrame"})
