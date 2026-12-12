"""Regression tests on actual supplied geometry with shuffled vertex IDs."""

import json, sys, zlib
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))
from adapter import build, check_body
from sleeves import apply, add_ease


def run(data):
    layout = json.loads((data / "geometry.json").read_text())
    raw = zlib.decompress((data / "geometry.bin").read_bytes())

    def array(name, t):
        i, size, n = layout["layout"][name]
        return np.frombuffer(raw, t, size // 4, i).reshape(n, -1)

    x = array("start", "f")
    cut = array("cut", "f").astype(float)
    f = array("tri", "i")
    skin = array("skin", "f")
    t = array("bodyTri", "i")
    check_body(skin, t)

    def rejects(fn):
        try:
            fn()
        except ValueError:
            return
        raise AssertionError("Invalid fixture accepted")

    rejects(lambda: check_body(skin, t[1:]))
    spec = json.loads((HERE / "profiles/garment.json").read_text())
    rng = np.random.default_rng(117)
    order = rng.permutation(len(cut))
    mapped = order.argsort().astype("i")
    m = dict(p=cut[order], f=mapped[f], uv=array("coatUV", "f"), c=x[order][None])
    seeds = {
        h["name"]: [mapped[h["start"] + (h["rows"] - 1) * h["count"]]]
        for h in layout["material"]["hoops"]
    }
    rejects(lambda: apply(m, spec, {"neither": []}))
    rejects(lambda: apply(m, spec, {"both": sum(seeds.values(), [])}))
    recovered = apply(m, spec, seeds)
    np.testing.assert_array_equal(m["p"][m["f"]], cut[f])
    np.testing.assert_array_equal(m["c"][0, m["f"]], x[f])
    np.testing.assert_array_equal(m["uv"], array("coatUV", "f"))
    np.testing.assert_array_equal(order[recovered[m["f"]]], f)
    result = build(m["p"], m["f"], spec)
    assert len(result["ring"]) == 58
    for newer, old in zip(spec["hoops"], layout["material"]["hoops"], strict=True):
        for i in range(old["rows"]):

            def row(h):
                a = h["start"] + i * h["count"]
                return np.arange(a, a + h["count"])

            assert set(order[recovered[row(newer)]]) == set(row(old))
    ease = json.loads((HERE / "profiles/roomy.json").read_text())["sleeveEasePercent"]
    start = m["p"].copy()
    add_ease(m, dict(spec, sleeveEasePercent=ease))
    for h in spec["hoops"]:
        j = h["start"]
        for row, factor in [
            (0, 1.0),
            (5, 1.045),
            (12, 1.084),
            (22, 1.061),
            (28, 1.035),
        ]:
            take = slice(j + 32 * row, j + 32 * (row + 1))
            x, y = start[take], m["p"][take]
            np.testing.assert_allclose(y.mean(0), x.mean(0), atol=1e-10)
            np.testing.assert_allclose(
                np.linalg.norm(y - y.mean(0)),
                factor * np.linalg.norm(x - x.mean(0)),
                rtol=1e-9,
            )
    np.testing.assert_array_equal(m["p"][1856:], start[1856:])
    rejects(lambda: add_ease(m, dict(spec, sleeveEasePercent=[[0, 0], [1, -100]])))
    print(
        "Verified the ease curve, fixed section centres and unchanged non-sleeve points."
    )
    for opts in [
        dict(density=0),
        dict(bend=float("nan")),
        dict(hoops=[dict(start=0, count=97, rows=1)]),
        dict(hoops=[dict(start=0, count=32, rows=0)]),
        dict(hoops=[dict(start=-1, count=32, rows=2)]),
        dict(hoops=spec["hoops"] * 2),
    ]:
        rejects(lambda: build(m["p"], m["f"], dict(spec, **opts)))
    print(
        "Recovered 58 original sleeve rings with shuffled indices. All corners and UVs match. Invalid test inputs rejected."
    )


if __name__ == "__main__":
    run(Path(sys.argv[-1]))
