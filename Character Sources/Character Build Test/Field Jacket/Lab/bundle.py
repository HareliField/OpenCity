"""Encode lab data. Each position track has its own timeline and compressed block."""

import json, base64, zlib, numpy as np, hashlib
from adapter import build

SCALE = 500000


def positions(x, ids=None):
    """Quantize one pose at a time. Emit byte planes of zigzag second differences."""
    count = len(x)
    n = len(ids) if ids is not None else x.shape[1]
    result = np.empty((4, count, 3 * n), np.uint8)
    previous = np.zeros((n, 3), dtype="<i4")
    velocity = np.zeros_like(previous)
    for i, pose in enumerate(x):
        frame = np.asarray(pose if ids is None else pose[ids], dtype=np.float64)
        if (
            frame.shape != (n, 3)
            or not np.isfinite(frame).all()
            or (n and abs(frame).max() > 1000)
        ):
            raise ValueError("Invalid motion coordinates")
        q = np.rint(frame * SCALE).astype("<i4")
        if n and np.max(abs((q.astype(float) / SCALE).astype("f") - frame)) > 1.8e-6:
            raise ValueError("Precision lost")
        change = q - previous
        a = change - velocity
        u = ((a << 1) ^ (a >> 31)).astype("<u4")
        result[:, i] = u.view(np.uint8).reshape(-1, 4).T
        previous = q
        velocity = change
    return result.tobytes()


def decode(block, n):
    """Reconstruct the same float32 values used in the browser."""
    planes = np.frombuffer(block, np.uint8).reshape(4, n, -1)
    npoints = planes.shape[2] // 3
    result = np.empty((n, npoints, 3), "f")
    coord = np.zeros(npoints * 3, np.int32)
    velocity = np.zeros_like(coord)
    for i in range(n):
        u = planes[:, i].T.copy().view("<u4").ravel()
        velocity += (u >> 1).astype(np.int32) ^ -(u & 1).astype(np.int32)
        coord += velocity
        result[i] = (coord.astype(float) / SCALE).reshape(npoints, 3)
    return result


def animate(body, timeline):
    result = np.empty((len(timeline), *body.shape[1:]), dtype=np.float64)
    for i, t in enumerate(timeline):
        k = int(t)
        fraction = t - k
        result[i] = (
            body[k] * (1 - fraction) + body[min(k + 1, len(body) - 1)] * fraction
        )
    return result


def motion(out, name, cloth, body, fps, times=None, **options):
    count = len(cloth)
    if times is None:
        times = np.arange(count)
    time = np.asarray(times, dtype=float) / fps
    if count < 2 or len(time) != count or time[0] != 0 or not np.all(np.diff(time) > 0):
        raise ValueError("Invalid time samples")
    meta = dict(
        frames=count,
        times=time.tolist(),
        duration=float(time[-1]),
        scale=SCALE,
        **options
    )
    compressor = zlib.compressobj(5)
    compressed = bytearray()
    offset = 0
    for key, track in [("cloth", cloth), ("body", body)]:
        if track is None:
            continue
        if len(track) != count:
            raise ValueError("Inconsistent frame counts")
        ids = None
        if key == "body":
            moving = np.zeros(track.shape[1], bool)
            for sample in track[1:]:
                moving |= np.any(sample != track[0], axis=1)
            ids = np.flatnonzero(moving)
        block = positions(track, ids)
        meta[key] = dict(
            start=offset,
            size=len(block),
            points=len(ids) if ids is not None else track.shape[1],
        )
        offset += len(block)
        compressed.extend(compressor.compress(block))
        del block
        if ids is not None:
            compressed.extend(compressor.compress(ids.astype("<u4").tobytes()))
            offset += 4 * len(ids)
    compressed.extend(compressor.flush())
    meta["sha256"] = hashlib.sha256(compressed).hexdigest()
    (out / (name + ".bin")).write_bytes(compressed)
    (out / (name + ".json")).write_text(json.dumps(meta))
    print(name, len(compressed), count, flush=True)


def common(out, cloth, body, material, prepared=None):
    solver = (
        prepared
        if prepared is not None
        else build(cloth["p"].astype("d"), cloth["f"], material)
    )
    d = dict(
        **solver,
        start=cloth["c"][0].astype("f"),
        skin=body["p"].astype("f"),
        bodyTri=body["f"].astype("i"),
        coatUV=cloth["uv"].astype("f"),
        skinUV=body["uv"].astype("f")
    )
    if "sourceIndex" in cloth:
        d["sourceIndex"] = cloth["sourceIndex"].astype("<i4")
    raw = bytearray()
    layout = {}
    for name, a in d.items():
        layout[name] = [len(raw), a.nbytes, len(a)]
        raw.extend(a.tobytes())
    (out / "geometry.bin").write_bytes(zlib.compress(raw, 6))
    (out / "geometry.json").write_text(
        json.dumps(
            dict(
                layout=layout, material=material, sha256=hashlib.sha256(raw).hexdigest()
            )
        )
    )


def assemble(folder, data, web, destination):
    index = json.loads((data / "geometry.json").read_text())
    tracks = {}
    for file in sorted(data.glob("*.json")):
        if file.stem != "geometry":
            tracks[file.stem] = json.loads(file.read_text())
    index["tracks"] = tracks
    payloads = {"runtime": web / "kernel.wasm", "geometry": data / "geometry.bin"}
    for key in tracks:
        payloads[key] = data / (key + ".bin")
    for key, name in [
        ("cloth", "olive.jpg"),
        ("folds", "folds.jpg"),
        ("skin", "Image_0.jpg"),
    ]:
        payloads[key] = folder / name
    # Insert data before the program but after the UI to paint a loading state.
    html = (web / "index.html").read_text()
    parts = html.split("<!--PAYLOAD-->")
    assert len(parts) == 2
    with destination.open("x") as f:
        f.write(parts[0])
        for key, file in payloads.items():
            f.write(
                '<script type="application/octet-stream" id="data-'
                + key
                + '">'
                + base64.b64encode(file.read_bytes()).decode()
                + "</script>\n"
            )
        f.write(
            '<script type="application/json" id="manifest">'
            + json.dumps(index).replace("<", "\\u003c")
            + "</script>"
        )
        f.write(
            '<script id="worker-code" type="text/plain">'
            + (web / "worker.js").read_text()
            + "</script>"
        )
        f.write(
            "<script>"
            + (web / "three.min.js").read_text()
            + "</script><script>"
            + (web / "studio.js").read_text()
            + "</script>"
        )
        f.write(parts[1])
    print("Studio", destination.stat().st_size)
