"""Recover ordered material sections from a cuff seed without editing Blender geometry."""

import numpy as np


def index_sleeves(n, faces, seeds):
    """Return an internal new-to-old permutation plus shoulder-to-cuff rows.

    Each seed can identify a rim by just one vertex. Advance one edge layer at a
    time until the tube changes section count or stops forming a simple cycle.
    Ambiguous meshes fail or stop early instead of bridging the underarm.
    """
    neighbors = [set() for _ in range(n)]
    directed = set()
    for f in faces:
        a, b, c = map(int, f)
        for i, j in ((a, b), (b, c), (c, a)):
            neighbors[i].add(j)
            neighbors[j].add(i)
            if (i, j) in directed:
                raise ValueError("Inconsistent face winding")
            directed.add((i, j))
    boundary = {i: j for i, j in directed if (j, i) not in directed}
    rims = []
    while boundary:
        i = min(boundary)
        row = []
        while i in boundary:
            row.append(i)
            i = boundary.pop(i)
        if i != row[0]:
            raise ValueError("Open or branched cuff boundary")
        rims.append(row)

    def loop(points):
        links = {i: neighbors[i] & points for i in points}
        if any(len(v) != 2 for v in links.values()):
            return None
        path = [min(points)]
        prev = -1
        cur = path[0]
        for j in range(1, len(points) + 1):
            k = min(links[cur] - {prev})
            if k == path[0]:
                return path if j == len(points) else None
            path.append(k)
            prev, cur = cur, k
        return None

    order = []
    groups = []
    used = set()
    for label, seed in seeds.items():
        matches = [rim for rim in rims if set(seed).intersection(rim)]
        if len(matches) != 1:
            raise ValueError(f"{label} must mark exactly one open cuff boundary")
        rim = matches[0]
        if not 4 <= len(rim) <= 96:
            raise ValueError(f"{label} needs a cuff of 4 to 96 vertices")
        rows = [rim]
        seen = set(rim)
        while len(rows) < 128:
            frontier = set().union(*(neighbors[i] for i in rows[-1])) - seen
            if len(frontier) != len(rim) or frontier.intersection(used):
                break
            ring = loop(frontier)
            if not ring:
                break
            previous = rows[-1]

            def score(row):
                return sum(i in neighbors[j] for i, j in zip(row, previous))

            # Align phase and orientation so adjacent rows have actual yarn
            # links in common even when the source vertex order is arbitrary.
            candidates = (
                r[j:] + r[:j] for r in (ring, ring[::-1]) for j in range(len(ring))
            )
            row = max(candidates, key=score)
            if score(row) < len(row) * 0.75:
                break
            rows.append(row)
            seen.update(frontier)
        if len(rows) < 3 or seen.intersection(used):
            raise ValueError(
                f"No unambiguous tube at {label}. Supply ordered rows or omit tube support."
            )
        used.update(seen)
        # Stop one row short of the branching armhole so its seam can bend.
        if len(rows) > 5:
            rows.pop()
        groups.append(
            dict(name=label, start=len(order), count=len(rim), rows=len(rows))
        )
        order.extend(i for row in reversed(rows) for i in row)
    included = set(order)
    order.extend(i for i in range(n) if i not in included)
    if len(order) != n:
        raise ValueError("Section assignment overlaps")
    return np.asarray(order, "i"), groups


def apply(garment, spec, seeds):
    if not seeds:
        return None
    if spec.get("hoops"):
        raise ValueError("Use either explicit hoops or named cuffs")
    order, hoops = index_sleeves(len(garment["p"]), garment["f"], seeds)
    inverse = np.empty_like(order)
    inverse[order] = np.arange(len(order))
    if spec.get("reinforced"):
        mark = np.zeros(len(order), bool)
        for first, end in spec["reinforced"]:
            if not 0 <= first < end <= len(order):
                raise ValueError("Invalid source reinforcement range")
            mark[first:end] = True
        cuts = np.where(np.diff(np.r_[False, mark[order], False]))[0].reshape(-1, 2)
        spec["reinforced"] = cuts.tolist()
    spec["hoops"] = hoops
    garment["sourceIndex"] = order
    garment["p"] = np.ascontiguousarray(garment["p"][order])
    garment["c"] = np.ascontiguousarray(garment["c"][:, order])
    garment["f"] = inverse[garment["f"]]
    # Per-corner UVs are already in the correct face order.
    print("Detected tube rows", hoops, flush=True)
    return order


def read_groups(obj, spec):
    names = spec.get("cuffGroups")
    if names is None:
        names = [s for s in ("Cuff.L", "Cuff.R") if s in obj.vertex_groups]
    if not isinstance(names, list) or len(set(names)) != len(names):
        raise ValueError("cuffGroups should list the names once each")
    result = {}
    for name in names:
        if name not in obj.vertex_groups:
            raise ValueError("Missing cuff group " + name)
        key = obj.vertex_groups[name].index
        result[name] = [
            v.index
            for v in obj.data.vertices
            if any(g.group == key and g.weight > 0.5 for g in v.groups)
        ]
    return result


def add_ease(garment, spec):
    """Change the cut, not the permitted strain. Each row keeps its centre."""
    profile = spec.get("sleeveEasePercent", [])
    if not profile:
        return
    rings = spec.get("hoops", [])
    if not rings:
        raise ValueError("Sleeve ease needs named cuff groups or ordered hoops")
    curve = np.array(profile, dtype=float)
    if (
        curve.ndim != 2
        or curve.shape[1] != 2
        or len(curve) < 2
        or not np.isfinite(curve).all()
        or curve[0, 0] != 0
        or curve[-1, 0] != 1
        or not np.all(np.diff(curve[:, 0]) > 0)
        or curve[:, 1].min() <= -100
    ):
        raise ValueError("Give an ordered ease curve from shoulder (0) to cuff (1)")
    cut = garment["p"].copy()
    for r in rings:
        n, k, start = r["count"], r["rows"], r["start"]
        if k < 2:
            raise ValueError("Sleeve ease requires at least two rows")
        points = cut[start : start + n * k].reshape(k, n, 3)
        center = points.mean(axis=1, keepdims=True)
        scale = 1 + np.interp(np.linspace(0.0, 1.0, k), curve[:, 0], curve[:, 1]) * 0.01
        points[:] = center + scale[:, None, None] * (points - center)
    if not np.isfinite(cut).all() or np.max(np.abs(cut)) > 5:
        raise ValueError("Invalid eased cut")
    garment["p"] = cut
    garment["c"] = cut[None].copy()
