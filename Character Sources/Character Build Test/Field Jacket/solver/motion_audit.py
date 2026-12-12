"""Kinematic diagnostics for an exported jacket. Python with NumPy."""

from pathlib import Path
import hashlib
import base64
import sys
import json
import numpy as np


def decode(path):
    text = Path(path).read_text().split("const meta=", 1)[1]
    metadata, encoded = text.split(", bytes=Uint8Array.from(atob('", 1)
    meta = json.loads(metadata)
    data = base64.b64decode(encoded.split("'", 1)[0], validate=True)
    del text, encoded

    def read(which):
        obj = meta[which]

        def array(key, kind):
            offset, count = obj[key]
            return np.frombuffer(data, kind, count, offset)

        frames = np.broadcast_to(
            array("points", "f").reshape(-1, 3),
            (meta["count"], obj["points"][1] // 3, 3),
        ).copy()
        frames[:, array("moving", "H")] = array("poses", "f").reshape(
            meta["count"], -1, 3
        )
        return frames, array("index", "H").reshape(-1, 3).astype(np.int32)

    body, _ = read("body")
    cloth, faces = read("cloth")
    return (
        cloth.astype(np.float64),
        faces,
        meta["fps"],
        hashlib.sha256(body.tobytes()).hexdigest(),
    )


def stats(path):
    cloth, f, fps, bodyhash = decode(path)
    # The subject's left arm has positive x in the rest pose. Use the same
    # anatomical region for both cuts, independent of vertex numbering.
    sleeve = cloth[0, :, 0] > 0.29
    hem = (cloth[0, :, 0] > 0.08) & (cloth[0, :, 2] < -0.17)
    result = {"bodyPositionSHA256": bodyhash}
    for label, select in [("sleeve", sleeve), ("hem", hem)]:
        p = cloth[:, select]
        vel = np.diff(p, axis=0) * fps
        jerk = np.diff(vel, n=2, axis=0) * fps**2
        result[label] = dict(
            vertexCount=int(select.sum()),
            speedP95MetresPerSecond=float(
                np.percentile(np.linalg.norm(vel, axis=-1), 95)
            ),
            jerkP95MetresPerSecondCubed=float(
                np.percentile(np.linalg.norm(jerk, axis=-1), 95)
            ),
            maxMeanVerticalDisplacementMM=float(
                1000 * (p[:, :, 2].mean(1) - p[0, :, 2].mean()).max()
            ),
        )
    # Angle between adjacent face normals. Ignore cuff boundary and compare
    # only complete sleeve triangles on either side of each hinge.
    selected = f[sleeve[f].all(axis=1)]
    edge = {}
    pairs = []
    for i, (a, b, c) in enumerate(selected):
        for u, v in [(a, b), (b, c), (c, a)]:
            if (v, u) in edge:
                pairs.append((edge[v, u], i))
            edge[u, v] = i
    i, j = np.array(pairs).T
    bend = []
    for p in cloth:
        a, b, c = p[selected].transpose(1, 0, 2)
        n = np.cross(b - a, c - a)
        n /= np.linalg.norm(n, axis=1)[:, None]
        bend.append(np.degrees(np.arccos(np.clip((n[i] * n[j]).sum(1), -1, 1))))
    bend = np.array(bend)
    result["sleeve"].update(
        hingeCount=len(i),
        hingeAngleP95Degrees=float(np.percentile(bend, 95)),
        fractionAbove60Degrees=float((bend > 60).mean()),
        angleChangeP95DegreesPerFrame=float(
            np.percentile(np.abs(np.diff(bend, axis=0)), 95)
        ),
    )
    return result


if __name__ == "__main__":
    for path in sys.argv[1:]:
        print(json.dumps(stats(path), indent=2))
