"""Validate a connected open jacket with two cuffs and one continuous outer rim."""

from collections import defaultdict
import numpy as np


def check_surface(rest, faces, generic=False):
    outgoing = {}
    links = defaultdict(dict)
    for face in faces:
        a, b, c = map(int, face)
        for i, j, k in [(a, b, c), (b, c, a), (c, a, b)]:
            if i == j or (i, j) in outgoing:
                raise ValueError("Degenerate or inconsistently wound edge")
            outgoing[i, j] = k
            links[i][j] = k
    if len(links) != len(rest):
        raise ValueError("Unused or missing jacket vertices")
    # Every vertex link must be a single path (boundary) or a single cycle.
    for i, fan in links.items():
        nodes = set(fan) | set(fan.values())
        ends = nodes - set(fan.values())
        if len(ends) > 1:
            raise ValueError("Split fan at vertex %d" % i)
        j = next(iter(ends or nodes))
        visited = set()
        while j not in visited:
            visited.add(j)
            if j not in fan:
                break
            j = fan[j]
        if nodes != visited:
            raise ValueError("Disconnected vertex fan")
    seen = set()
    todo = [0]
    while todo:
        i = todo.pop()
        if i in seen:
            continue
        seen.add(i)
        todo.extend(links[i])
        todo.extend(links[i].values())
    if len(seen) != len(rest):
        raise ValueError("Detached jacket component")
    rim = {i: j for i, j in outgoing if (j, i) not in outgoing}
    edge_count = (len(outgoing) + len(rim)) // 2
    euler = len(rest) - edge_count + len(faces)
    loops = {}
    while rim:
        start = next(iter(rim))
        j = start
        loop = []
        while j in rim:
            loop.append(j)
            j = rim.pop(j)
        if j != start:
            raise ValueError("Open or branched boundary")
        v = rest[loop]
        if generic:
            loops["boundary" + str(len(loops) + 1)] = len(loop)
            continue
        label = "opening"
        if v[:, 0].min() > 0.29:
            label = "leftCuff"
        if v[:, 0].max() < -0.29:
            label = "rightCuff"
        if label == "opening" and (v[:, 2].min() > -0.1 or v[:, 2].max() < 0.6):
            raise ValueError("Unexpected opening away from collar or hem")
        if label in loops:
            raise ValueError("Extra opening near " + label)
        loops[label] = len(loop)
    if generic:
        return dict(
            vertices=len(rest),
            faces=len(faces),
            edges=edge_count,
            euler=euler,
            boundaries=loops,
        )
    if set(loops) != {"opening", "leftCuff", "rightCuff"} or euler != -1:
        raise ValueError("Incorrect number of rims or unintended handle")
    if (
        loops != {"opening": 216, "leftCuff": 32, "rightCuff": 32}
        or len(faces) != 11040
    ):
        raise ValueError("Cut changed at a rim or a face is missing")
    return dict(
        vertices=len(rest),
        faces=len(faces),
        edges=edge_count,
        euler=euler,
        boundaries=loops,
    )


def min_area(c, faces):
    # The face cross product is a quadratic in interpolation time. Its three
    # Bernstein coefficients lie on the same positive side of the midpoint normal
    # if no collapse is possible. Return a lower bound in square mm.
    def bound(a, b, c, depth):
        axis = a + 2 * b + c
        axis /= np.maximum(np.linalg.norm(axis, axis=1)[:, None], 1e-20)
        values = np.minimum.reduce([(axis * term).sum(1) for term in (a, b, c)])
        bad = values <= 1.0e-9
        if depth and np.any(bad):
            l, m, r = a[bad], b[bad], c[bad]
            center = (l + 2 * m + r) * 0.25
            return min(
                float(values[~bad].min(initial=np.inf)),
                bound(l, (l + m) * 0.5, center, depth - 1),
                bound(center, (m + r) * 0.5, r, depth - 1),
            )
        return float(values.min())

    minimum = float("inf")
    previous = None
    for x in c:
        u = x[faces[:, 1]] - x[faces[:, 0]]
        v = x[faces[:, 2]] - x[faces[:, 0]]
        normal = np.cross(u, v)
        if previous is not None:
            a, b, n = previous
            mid = (np.cross(u, b) + np.cross(a, v)) * 0.5
            minimum = min(minimum, bound(n, mid, normal, 8))
        previous = u, v, normal
    if minimum <= 0 or not np.isfinite(minimum):
        raise ValueError("Could not rule out a collapsed triangle")
    return minimum * 500000
