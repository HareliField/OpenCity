"""Bounds on length changes in every material direction during playback."""

import numpy as np


def small_eigenvalue(metric):
    a = metric[:, 0, 0]
    b = metric[:, 0, 1]
    d = metric[:, 1, 1]
    return 0.5 * (a + d - np.sqrt((a - d) ** 2 + 4 * b * b))


def interval_lower(a, b, c, depth):
    # The rest-normalized Gram matrix is quadratic for linear interpolation
    # of vertex positions. Its three Bernstein coefficients give a convex
    # hull. Any lower eigenvalue bound on all three holds on the interval.
    lo = np.minimum.reduce([small_eigenvalue(term) for term in (a, b, c)])
    bad = lo < 0.90**2
    if depth and np.any(bad):
        left, mid, right = a[bad], b[bad], c[bad]
        center = (left + 2 * mid + right) * 0.25
        return min(
            float(lo[~bad].min(initial=np.inf)),
            interval_lower(left, (left + mid) * 0.5, center, depth - 1),
            interval_lower(center, (mid + right) * 0.5, right, depth - 1),
        )
    return float(lo.min())


def stretch_limits(rest, faces, frames):
    if not np.isfinite(frames).all():
        raise ValueError("Invalid simulated position")
    cut = rest[faces[:, 1:]] - rest[faces[:, :1]]
    transform = np.linalg.inv(np.linalg.cholesky(cut @ cut.transpose(0, 2, 1)))
    peaks = []
    last = None
    minimum = float("inf")
    for x in frames:
        m = transform @ (x[faces[:, 1:]] - x[faces[:, :1]])
        metric = m @ m.transpose(0, 2, 1)
        extrema = np.linalg.eigvalsh(metric)
        peaks.append(float(np.sqrt(extrema[:, 1].max())))
        minimum = min(minimum, float(extrema[:, 0].min()))
        if last is not None:
            prev, gram = last
            cross = m @ prev.transpose(0, 2, 1)
            bound = interval_lower(
                gram, (cross + cross.transpose(0, 2, 1)) * 0.5, metric, 5
            )
            minimum = min(minimum, bound)
        last = m, metric
    # The largest singular value is convex along the interval and reaches
    # its maximum at one of the two saved endpoints.
    return peaks, float(np.sqrt(max(0.0, minimum)))
