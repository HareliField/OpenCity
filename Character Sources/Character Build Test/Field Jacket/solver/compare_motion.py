"""Compare the same material points through two identical armature clips."""

from pathlib import Path
import json, sys
import base64
from motion_audit import decode
import numpy as np


def skin(path):
    head, tail = (
        Path(path)
        .read_text()
        .split("const meta=", 1)[1]
        .split(", bytes=Uint8Array.from(atob('", 1)
    )
    meta = json.loads(head)
    data = base64.b64decode(tail.split("'", 1)[0], validate=True)

    def read(key, kind):
        i, n = meta["body"][key]
        return np.frombuffer(data, kind, n, i)

    b = np.tile(read("points", "f").reshape(-1, 3), (meta["count"], 1, 1))
    b[:, read("moving", "H")] = read("poses", "f").reshape(len(b), -1, 3)
    return b


def compare(previous, current):
    old, f, fps, sha = decode(previous)
    new, g, rate, check = decode(current)
    peakMM = float(1000 * np.linalg.norm(skin(previous) - skin(current), axis=2).max())
    if not (peakMM < 0.001 and np.array_equal(f, g) and fps == rate):
        raise ValueError("Comparison requires matching body samples, faces and fps.")
    # Select once using the old pose. Both versions use the same vertex IDs.
    sleeve = old[0, :, 0] > 0.29
    hem = (old[0, :, 0] > 0.10) & (old[0, :, 2] < -0.17)
    far = old[0, :, 0] < -0.33
    selected = f[sleeve[f].all(axis=1)]
    edges = {}
    pairs = []
    for i, (a, b, c) in enumerate(selected):
        for u, v in [(a, b), (b, c), (c, a)]:
            if (v, u) in edges:
                pairs.append((edges[v, u], i))
            edges[u, v] = i
    first, second = np.array(pairs).T

    def movement(p, mask):
        path = p[:, mask].mean(1)
        displacement = np.linalg.norm(path - path[0], axis=1)
        distance = np.linalg.norm(np.diff(path, axis=0), axis=1)
        return dict(
            points=int(mask.sum()),
            pathCM=float(100 * distance.sum()),
            peakDisplacementCM=float(100 * displacement.max()),
            finalDisplacementCM=float(100 * displacement[-1]),
            p95SpeedCMperSec=float(100 * fps * np.percentile(distance, 95)),
        )

    def metrics(p):
        angles = []
        for frame in p:
            a, b, c = frame[selected].transpose(1, 0, 2)
            norm = np.cross(b - a, c - a)
            norm /= np.linalg.norm(norm, axis=1)[:, None]
            cos = (norm[first] * norm[second]).sum(1)
            angles.append(np.degrees(np.arccos(np.clip(cos, -1, 1))))
        a = np.array(angles)
        return dict(
            sleeveHinges=len(pairs),
            foldP95Degrees=float(np.percentile(a, 95)),
            peakFoldDegrees=float(np.max(a)),
            foldChangeP95DegreesPerFrame=float(
                np.percentile(np.abs(np.diff(a, axis=0)), 95)
            ),
            sleeveHingeSamplePercentAbove60=float(100 * (a > 60).mean()),
            raisedSideHem=movement(p, hem),
            oppositeSleeve=movement(p, far),
        )

    return dict(
        previousBodySHA256=sha,
        currentBodySHA256=check,
        maxBodyDifferenceMM=peakMM,
        frames=len(new),
        fps=fps,
        previous=metrics(old),
        revised=metrics(new),
    )


if __name__ == "__main__":
    print(json.dumps(compare(sys.argv[1], sys.argv[2]), indent=2))
