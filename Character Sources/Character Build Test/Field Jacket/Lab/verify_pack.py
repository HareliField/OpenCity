"""Reconstruct actual playback positions and test visible meshes between samples."""

from pathlib import Path
import numpy as np, json, sys, types, runpy, hashlib, zlib, contextlib, io, tempfile
from bundle import decode


def check(folder, solver, names, generic=False):
    sys.modules.setdefault("bpy", types.ModuleType("bpy"))
    mod = runpy.run_path(str(solver / "rebake.py"))
    g = json.loads((folder / "geometry.json").read_text())
    data = zlib.decompress((folder / "geometry.bin").read_bytes())
    if hashlib.sha256(data).hexdigest() != g["sha256"]:
        raise ValueError("Corrupt geometry block")

    def arr(key, kind):
        offset, n, size = g["layout"][key]
        return np.frombuffer(data, kind, n // 4, offset).reshape(size, -1)

    rest = arr("cut", "f").astype(float)
    f = arr("tri", "i")
    skin = arr("skin", "f")
    faces = arr("bodyTri", "i")
    stats = {}
    releases = {}
    hoops = g["material"].get("hoops", [])

    def ring_stats(c):
        result = {}
        for ring in hoops:
            i, n, k = ring["start"], ring["count"], ring["rows"]
            poses = c[:, i : i + n * k].reshape(len(c), k, n, 3)
            x = poses - poses.mean(2, keepdims=True)
            area = 0.5 * np.linalg.norm(np.cross(x, np.roll(x, -1, 2)).sum(2), axis=2)
            if np.min(area[0]) < 1.0e-8:
                raise ValueError("Initial cross section has zero area")
            result[ring.get("name", str(i))] = dict(
                minSectionPercent=float(100 * (area / area[0]).min()),
                endMeanPercent=float(100 * np.mean(area[-1] / area[0])),
            )
        return result

    for name in names:
        index = json.loads((folder / (name + ".json")).read_text())
        blob = (folder / (name + ".bin")).read_bytes()
        if hashlib.sha256(blob).hexdigest() != index["sha256"]:
            raise ValueError("Corrupt track " + name)
        raw = zlib.decompress(blob)
        times = np.asarray(index["times"])
        if (
            len(times) != index["frames"]
            or times[0] != 0
            or not np.all(np.diff(times) > 0)
            or index["scale"] != 500000
            or times[-1] != index["duration"]
        ):
            raise ValueError("Invalid clock " + name)
        n = index["frames"]

        def motion(key):
            s = index[key]["start"]
            end = s + index[key]["size"]
            a = decode(memoryview(raw)[s:end], n)
            if a.shape != (n, index[key]["points"], 3):
                raise ValueError("Wrong point count")
            if key == "body":
                ids = np.frombuffer(raw, "<u4", index[key]["points"], end)
                x = np.tile(skin, (n, 1, 1))
                x[:, ids] = a
                return x.astype(float)
            return a.astype(float)

        c = motion("cloth")
        if "body" in index:
            b = motion("body")
            t = faces
            if not generic and b[:, :, 2].min() < -0.95061:
                raise ValueError("Character below mat " + name)
        else:
            b = np.repeat(
                np.array([[[0.0, 0.0, -10], [1.0, 0, -10], [0.0, 1.0, -10]]]), n, axis=0
            )
            t = np.array([[0, 1, 2]], "i")
        floor = float((c[:, :, 2].min() + 0.95) * 1000)
        if floor < -0.01 and (not generic or "body" not in index):
            raise ValueError(f"Cloth below floor in {name}")
        buf = io.StringIO()
        try:
            with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(buf):
                peaks = mod["verify"](tmp, rest, f, b, t, c, generic=generic)
        except Exception:
            print(name, buf.getvalue(), flush=True)
            raise
        summary = json.loads(buf.getvalue())
        summary.update(
            duration=index["duration"], lowestClothMM=floor, sha256=index["sha256"]
        )
        if hoops:
            summary["sectionArea"] = ring_stats(c)
        if "impact" in index:
            h = float(c[0, :, 2].min() + 0.95)
            if abs(index["height"] - h) > 0.00001:
                raise ValueError("Bad release height")
            rows = np.where(c[:, :, 2].min(1) < -0.945)[0]
            if not len(rows) or abs(times[rows[0]] - index["impact"]) > 1.0e-8:
                raise ValueError("Bad impact time")
            releases[name] = c[0].copy()
            speed = (
                np.linalg.norm(np.diff(c[-8:], axis=0), axis=2)
                / np.diff(times[-8:])[:, None]
            )
            summary.update(
                impact=index["impact"],
                height=h,
                endMeanSpeedMMperSec=float(speed.mean() * 1000),
            )
        print(
            name,
            n,
            summary["minDirectionalLengthBound"],
            summary["maxStretchPercent"],
            summary["unclearedBodyPairs"],
            summary["unclearedSelfPairs"],
            flush=True,
        )
        stats[name] = summary
        del b, c, raw, blob
    for k in ("low", "medium", "high"):
        if k + "0" in releases and k + "1" in releases:
            np.testing.assert_array_equal(releases[k + "0"], releases[k + "1"])
            if not generic and stats[k + "1"]["impact"] <= stats[k + "0"]["impact"]:
                raise ValueError("Expected longer air-on descent")
    return stats


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    solver = Path(sys.argv[2])
    names = sys.argv[3:] or [
        p.stem for p in sorted(folder.glob("*.bin")) if p.stem != "geometry"
    ]
    print(json.dumps(check(folder, solver, names), indent=2))
