"""Build solver arrays from a welded, triangulated cloth cut. Z is up."""

import numpy as np


def validate_profile(rest, faces, spec):
    if not isinstance(spec.get("name"), str) or not spec["name"].strip():
        raise ValueError("Choose a garment name")
    if spec.get("units") != "m":
        raise ValueError("Use metres")
    for k, lo, hi in (
        ("density", 0.02, 3),
        ("drag", 0.02, 4),
        ("bend", 0.0001, 1),
        ("nativeBend", 0.0001, 1),
        ("skinFriction", 0, 2),
        ("clothFriction", 0, 2),
    ):
        x = spec.get(k)
        if type(x) not in (int, float) or not lo < x <= hi or not np.isfinite(x):
            raise ValueError(f"Expected {k} in ({lo}, {hi}]")
    if (
        type(spec.get("finishPasses", 0)) is not int
        or not 0 <= spec.get("finishPasses", 0) <= 8
    ):
        raise ValueError("Use 0 to 8 finish passes")
    if type(spec.get("pairedTriangles", False)) is not bool:
        raise ValueError("pairedTriangles must be a boolean")
    if "boundaryLengths" in spec and any(
        type(v) is not int or v < 3 for v in spec["boundaryLengths"]
    ):
        raise ValueError("Use positive boundary lengths")
    if not (3 <= len(rest) <= 12288 and 2 <= len(faces) <= 24000):
        raise ValueError("Cut exceeds live solver capacity")
    if (
        faces.shape[1:] != (3,)
        or not np.issubdtype(faces.dtype, np.integer)
        or min(faces.min(), len(rest) - 1 - faces.max()) < 0
    ):
        raise ValueError("Invalid triangular cut")
    if rest.shape[1:] != (3,) or not np.isfinite(rest).all():
        raise ValueError("Invalid cut position")
    seen = set()
    rows = 0
    links = {
        tuple(sorted((int(i), int(j))))
        for a, b, c in faces
        for i, j in ((a, b), (b, c), (c, a))
    }
    for item in spec.get("hoops", []):
        start, n, k = [item[j] for j in ("start", "count", "rows")]
        if (
            any(type(v) is not int for v in (start, n, k))
            or start < 0
            or not 4 <= n <= 96
            or not 1 <= k <= 256
            or start + k * n > len(rest)
        ):
            raise ValueError("Invalid sleeve rows")
        for j in range(k):
            ids = list(range(start + j * n, start + (j + 1) * n))
            if seen.intersection(ids):
                raise ValueError("Overlapping sleeve rows")
            seen.update(ids)
            if any(
                tuple(sorted((a, b))) not in links
                for a, b in zip(ids, ids[1:] + ids[:1])
            ):
                raise ValueError("Each row must be a closed edge loop in order")
            if j and not any((i - n, i) in links for i in ids):
                raise ValueError("Consecutive rows must be connected")
            d = rest[ids] - rest[ids].mean(0)
            if np.linalg.norm(np.cross(d, np.roll(d, -1, axis=0)).sum(0)) < 1e-6:
                raise ValueError("Collapsed sleeve row")
        rows += k
    if rows > 256:
        raise ValueError("Too many sleeve sections")
    for i, j in spec.get("reinforced", []):
        if type(i) is not int or type(j) is not int or not 0 <= i < j <= len(rest):
            raise ValueError("Invalid reinforced interval")


def check_body(points, faces):
    if not 4 <= len(points) <= 65000 or not 4 <= len(faces) <= 130000:
        raise ValueError("Body exceeds live solver capacity")
    if not np.isfinite(points).all():
        raise ValueError("Non-finite body position")
    if faces.shape != (len(faces), 3) or faces.min() < 0 or faces.max() >= len(points):
        raise ValueError("Invalid body topology")
    a, b, c = points[faces].transpose(1, 0, 2)
    if np.linalg.norm(np.cross(b - a, c - a), axis=1).min() < 1e-11:
        raise ValueError("Degenerate body triangle")
    d = set((i, j) for i, j, k in faces for i, j in ((i, j), (j, k), (k, i)))
    if len(d) != 3 * len(faces) or any((j, i) not in d for i, j in d):
        raise ValueError("Use a closed welded body with consistent winding")


def build(rest, faces, spec):
    validate_profile(rest, faces, spec)
    n = len(rest)
    if n > 12288 or len(faces) > 24000:
        raise ValueError("Cut exceeds live solver capacity")
    if not (0 <= faces.min() and faces.max() < n and np.isfinite(rest).all()):
        raise ValueError("Bad coordinates or indices")
    a, b, c = rest[faces].transpose(1, 0, 2)
    areas = np.linalg.norm(np.cross(b - a, c - a), axis=1) * 0.5
    if areas.min() < 1.0e-7:
        raise ValueError("Tiny face in cut, remesh first")
    section = np.zeros(n)
    rings = []
    for r in spec.get("hoops", []):
        ids = np.arange(r["start"], r["start"] + r["rows"] * r["count"]).reshape(
            r["rows"], r["count"]
        )
        if ids.min() < 0 or ids.max() >= n or r["count"] > 96 or r["count"] < 4:
            raise ValueError("Invalid ring")
        for j, row in enumerate(ids):
            section[row] = min(1, j / 6)
            rings.append((row[0], len(row)))
    flags = np.zeros(n)
    for i, j in spec.get("reinforced", []):
        if i < 0 or j > n or j <= i:
            raise ValueError("Invalid reinforcement range")
        flags[i:j] = 1.0
    mass = (
        np.bincount(faces.ravel(), np.repeat(areas, 3), minlength=n)
        * spec["density"]
        / 3
    )
    directed = {}
    for i, j, k in faces:
        for x, y, z in ((i, j, k), (j, k, i), (k, i, j)):
            if (x, y) in directed:
                raise ValueError("Non-manifold or inverted edge")
            directed[x, y] = z
    bias = set()
    if spec.get("pairedTriangles", False):
        if len(faces) % 2:
            raise ValueError("Expected pairs")
        for i in range(0, len(faces), 2):
            a, b, c = faces[i]
            if (a, c) not in list(zip(faces[i + 1], np.roll(faces[i + 1], -1))):
                raise ValueError("Pair must share reversed diagonal")
            bias.add(tuple(sorted((a, c))))
    edges = []
    hinges = []
    neighbors = [[] for _ in rest]
    for i, j in directed:
        if i > j and (j, i) in directed:
            continue
        diag = tuple(sorted((i, j))) in bias
        length = np.linalg.norm(rest[i] - rest[j])
        edges.append((i, j, length, int(diag)))
        if not diag:
            neighbors[i].append(j)
            neighbors[j].append(i)
        if (j, i) not in directed:
            flags[i] = flags[j] = 1
            continue
        k, l = directed[i, j], directed[j, i]
        e = (rest[j] - rest[i]) / length
        u = rest[k] - rest[i]
        v = rest[l] - rest[i]
        u -= u.dot(e) * e
        v -= v.dot(e) * e
        r, s = np.linalg.norm(u), np.linalg.norm(v)
        u /= r
        v /= s
        natural = np.arctan2(np.cross(u, v).dot(e), -u.dot(v))
        w = 1.0 if max(flags[i], flags[j]) else 0.56
        hinges.append(
            (
                i,
                j,
                k,
                l,
                -np.cos(w * natural),
                np.sin(w * natural),
                np.clip(length / (r + s), 0.3, 1.4),
            )
        )
    strips = []
    for i in range(n):
        for j in neighbors[i]:
            prev = i
            cur = j
            arc = np.linalg.norm(rest[i] - rest[j])
            for count in range(2, 8):
                step = rest[cur] - rest[prev]
                step /= np.linalg.norm(step)
                ends = neighbors[cur]
                if not ends:
                    break
                axes = rest[ends] - rest[cur]
                lengths = np.linalg.norm(axes, axis=1)
                cosine = axes @ step / lengths
                k = int(cosine.argmax())
                if cosine[k] < 0.81:
                    break
                prev, cur = cur, ends[k]
                arc += lengths[k]
                if count in (3, 7) and i < cur:
                    chord = np.linalg.norm(rest[cur] - rest[i])
                    if chord > 0.86 * arc:
                        strips.append((i, cur, chord, arc, count))
    if (
        min(mass) <= 0
        or len(rings) > 256
        or len(edges) > 38000
        or len(hinges) > 38000
        or len(strips) > 72000
    ):
        raise ValueError("Mesh or constraint capacity exceeded")
    return dict(
        cut=rest.astype("f"),
        tri=faces.astype("i"),
        props=np.stack([mass, flags, section], 1).astype("f"),
        edge=np.asarray(edges, "f"),
        hinge=np.asarray(hinges, "f"),
        strip=np.asarray(strips, "f").reshape(-1, 5),
        ring=np.asarray(rings, "i").reshape(-1, 2),
    )
