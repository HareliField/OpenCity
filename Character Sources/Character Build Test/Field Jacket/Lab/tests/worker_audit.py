"""Check the exact worker outputs in double precision with the native verifier."""

from pathlib import Path
import argparse, contextlib, io, json, runpy, sys, types, tempfile, zlib
import numpy as np

sys.modules.setdefault("bpy", types.ModuleType("bpy"))
SOLVER = Path(__file__).resolve().parents[2] / "solver"


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("source", type=Path, help="Extracted lab with data/geometry.bin")
    p.add_argument("recordings", type=Path)
    p.add_argument("report", type=Path)
    a = p.parse_args(
        sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    )
    if a.report.exists():
        raise FileExistsError("Choose a new report file")
    engine = runpy.run_path(str(SOLVER / "rebake.py"))
    folder = a.source / "data"
    layout = json.loads((folder / "geometry.json").read_text())
    raw = zlib.decompress((folder / "geometry.bin").read_bytes())

    def read(k, t="f"):
        i, n, m = layout["layout"][k]
        return (
            np.frombuffer(raw, t, n // 4, i)
            .reshape(m, -1)
            .astype(float if t == "f" else "i")
        )

    rest, start, skin, f, t = (
        read("cut"),
        read("start"),
        read("skin"),
        read("tri", "i"),
        read("bodyTri", "i"),
    )
    tests = sorted(a.recordings.glob("qa-*.json"))
    if not tests:
        raise ValueError("Run wind.cjs first")
    reports = {}
    for file in tests:
        payload = json.loads(file.read_text())
        name = file.stem[3:]
        stats = payload["details"]
        data = np.array(payload["results"])
        output = np.fromfile(file.with_suffix(".raw"), "<f4").reshape(-1, len(rest), 3)
        if (
            len(output) != stats["expected"]
            or len(output) != len(data)
            or not np.all(np.diff(data[:, 0]) > 0)
        ):
            raise ValueError(f"Incomplete or non-monotone recording: {name}")
        c = np.concatenate((start[None], output))
        # Adjacent chunks overlap by one frame so the connecting interval
        # is still checked when a recording exceeds the normal replay length.
        parts = []
        for i in range(0, len(c) - 1, 120):
            q = c[i : i + 121]
            b = np.broadcast_to(skin, (len(q), *skin.shape)).copy()
            buf = io.StringIO()
            with tempfile.TemporaryDirectory() as tmp:
                try:
                    with contextlib.redirect_stdout(buf):
                        engine["verify"](
                            tmp,
                            rest,
                            f,
                            b,
                            t,
                            q,
                            generic=layout["material"]["name"] != "Field jacket",
                        )
                except Exception:
                    print(name, buf.getvalue())
                    raise
            parts.append(json.loads(buf.getvalue()))
        report = parts[0]
        report["frames"] = len(c)
        report["minDirectionalLengthBound"] = min(
            k["minDirectionalLengthBound"] for k in parts
        )
        report["maxStretchPercent"] = max(k["maxStretchPercent"] for k in parts)
        report["surface"]["lowerAreaBoundMM2"] = min(
            k["surface"]["lowerAreaBoundMM2"] for k in parts
        )
        for label in ("unclearedBodyPairs", "unclearedSelfPairs"):
            report[label] = sum(k[label] for k in parts)
        report["input"] = stats
        report["maxShiftMM"] = float(np.linalg.norm(c - start, axis=2).max() * 1000)
        report["maxWindMS"] = float(data[:, 1].max())
        for hoop in layout["material"].get("hoops", []):
            first, rows, size = hoop["start"], hoop["rows"], hoop["count"]
            x = c[:, first : first + rows * size].reshape(len(c), rows, size, 3)
            x = x - x.mean(2, keepdims=True)
            area = 0.5 * np.linalg.norm(
                np.cross(x, np.roll(x, -1, axis=2)).sum(2), axis=2
            )
            report.setdefault("minRingAreaPercent", {})[
                hoop.get("name", str(first))
            ] = float(100 * np.min(area / area[0]))
        print(
            name,
            report["frames"],
            round(report["minDirectionalLengthBound"], 4),
            round(report["maxStretchPercent"], 4),
            report["unclearedBodyPairs"],
            report["unclearedSelfPairs"],
            flush=True,
        )
        reports[name] = report
        del b, c
    with a.report.open("x") as out:
        json.dump(reports, out, indent=2)
        out.write("\n")


if __name__ == "__main__":
    main()
