"""Timing diagnostics on the actual pose samples, using the supplied pattern's axes."""

from pathlib import Path
import argparse, json, sys, zlib
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from bundle import decode


def unpack(folder, skin, name):
    meta = json.loads((folder / (name + ".json")).read_text())
    raw = zlib.decompress((folder / (name + ".bin")).read_bytes())

    def read(key):
        m = meta[key]
        end = m["start"] + m["size"]
        x = decode(memoryview(raw)[m["start"] : end], meta["frames"])
        if key == "cloth":
            return x
        ids = np.frombuffer(raw, "<u4", m["points"], end)
        b = np.tile(skin, (len(x), 1, 1))
        b[:, ids] = x
        return b

    return np.array(meta["times"]), read("cloth"), read("body")


def measure(points, mask, clock):
    heights = points[:, mask, 2].astype(float).mean(1)
    delta = heights - heights[0]
    i = int(delta.argmax())
    if delta[i] <= 0:
        raise ValueError("No upward motion")
    j = int(np.flatnonzero(delta > 0.5 * delta[i])[0])
    fraction = (0.5 * delta[i] - delta[j - 1]) / (delta[j] - delta[j - 1])
    return dict(
        pointCount=int(mask.sum()),
        peakHeightChangeCM=float(delta[i] * 100),
        peakAtSeconds=float(clock[i]),
        firstHalfRiseSeconds=float(clock[j - 1] + fraction * (clock[j] - clock[j - 1])),
    )


def run(folder):
    meta = json.loads((folder / "geometry.json").read_text())
    data = zlib.decompress((folder / "geometry.bin").read_bytes())

    def points(key):
        i, n, m = meta["layout"][key]
        return np.frombuffer(data, "f", n // 4, i).reshape(m, 3)

    skin = points("skin")
    garment = points("start")
    if (len(skin), len(garment)) != (25958, 5659):
        raise ValueError(
            "The masks apply only to the original test character and jacket"
        )
    t, c, b = unpack(folder, skin, "lift")
    hand = (skin[:, 0] > 0.445) & (skin[:, 2] < 0.155)
    hem = (garment[:, 0] > 0.10) & (garment[:, 2] < -0.17)
    cuff = (garment[:, 0] > 0.42) & (garment[:, 2] < 0.19)
    report = {
        "lift": dict(
            hand=measure(b, hand, t),
            outerSleeve=measure(c, cuff, t),
            raisedSideHem=measure(c, hem, t),
        )
    }
    del t, c, b
    t, c, b = unpack(folder, skin, "jump")
    torso = (abs(skin[:, 0]) < 0.133) & (abs(skin[:, 2] - 0.25) < 0.06)
    lower = garment[:, 2] < -0.18
    gap = c[:, lower, 2].mean(1) - b[:, torso, 2].mean(1)
    report["jump"] = dict(
        maxChangeInHemHeightRelativeToTorsoCM=float(100 * (gap.max() - gap[0])),
        peakFootClearanceCM=float(100 * (b[:, :, 2].min(1).max() + 0.95)),
    )
    del t, c, b
    t, c, b = unpack(folder, skin, "walk")
    relative = c[:, hem].mean(1) - b[:, torso].mean(1)
    report["walk"] = dict(
        hemRelativeToTorsoRangeCM=(100 * np.ptp(relative, axis=0))
        .astype(float)
        .tolist(),
        axes=["lateral", "longitudinal", "vertical"],
    )
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args(
        sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    )
    with args.output.open("x") as out:
        json.dump(run(args.folder), out, indent=2)
        out.write("\n")
