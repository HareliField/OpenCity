"""Inspect or repack an existing single-file lab, including its original meshes."""

from pathlib import Path
import argparse, base64, hashlib, json, re, sys, tempfile, zlib
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from bundle import assemble
from verify_pack import check


def command_line():
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "source", type=Path, nargs="?", default=HERE.parent / "Fabric Lab.html"
    )
    p.add_argument(
        "--extract",
        type=Path,
        help="Save the data, textures and worker in a new directory",
    )
    p.add_argument(
        "--repack",
        type=Path,
        help="New HTML using the checked data and current web files",
    )
    p.add_argument("--report", type=Path, help="Write the checks to a new JSON file")
    p.add_argument("--only", nargs="+", help="Verify these named tracks only")
    p.add_argument(
        "--unpack-only",
        action="store_true",
        help="Verify file hashes and extract without compiling or rerunning collision checks",
    )
    return p.parse_args(args)


def extract(source, work):
    html = source.read_bytes()

    def part(tag):
        prefix = b"<script " + tag + b">"
        k = html.find(prefix)
        if k < 0:
            raise ValueError("Missing " + tag.decode())
        k += len(prefix)
        return html[k : html.index(b"</script>", k)]

    def payload(label):
        data = part(
            b'type="application/octet-stream" id="data-' + label.encode() + b'"'
        )
        return base64.b64decode(data, validate=True)

    manifest = json.loads(part(b'type="application/json" id="manifest"'))
    tracks = manifest.pop("tracks")
    work.mkdir(parents=True, exist_ok=True)
    data = work / "data"
    data.mkdir()
    web = work / "web"
    web.mkdir()
    fingerprints = {}

    def output(p, block):
        with p.open("xb") as destination:
            destination.write(block)
        fingerprints[p.relative_to(work).as_posix()] = hashlib.sha256(block).hexdigest()

    for label, name in [
        ("skin", "Image_0.jpg"),
        ("cloth", "olive.jpg"),
        ("folds", "folds.jpg"),
    ]:
        block = payload(label)
        if not block.startswith((b"\xff\xd8", b"\x89PNG")):
            raise ValueError("Invalid image " + label)
        output(work / name, block)
    output(web / "kernel.wasm", payload("runtime"))
    output(web / "worker.js", part(b'id="worker-code" type="text/plain"'))
    output(data / "geometry.bin", payload("geometry"))
    raw = zlib.decompress((data / "geometry.bin").read_bytes())
    if hashlib.sha256(raw).hexdigest() != manifest["sha256"]:
        raise ValueError("Geometry digest mismatch")
    for k, (offset, length, count) in manifest["layout"].items():
        if min(offset, length, count) < 0 or offset + length > len(raw) or length % 4:
            raise ValueError("Invalid array " + k)
    output(data / "geometry.json", json.dumps(manifest).encode())
    for k, v in tracks.items():
        if not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_]*", k) or k == "geometry":
            raise ValueError("Invalid track name")
        b = payload(k)
        if hashlib.sha256(b).hexdigest() != v["sha256"]:
            raise ValueError("Track digest mismatch: " + k)
        if not (
            len(v["times"]) == v["frames"]
            and v["scale"] == 500000
            and v["duration"] == v["times"][-1]
            and v["times"][0] == 0
            and np.all(np.diff(v["times"]) > 0)
        ):
            raise ValueError("Invalid sample clock " + k)
        output(data / (k + ".bin"), b)
        output(data / (k + ".json"), json.dumps(v).encode())
    report = {
        "htmlSHA256": hashlib.sha256(html).hexdigest(),
        "geometryPayloadSHA256": manifest["sha256"],
        "files": fingerprints,
        "material": manifest["material"],
    }
    for name in ["kernel.wasm", "worker.js"]:
        report[name + "MatchesSource"] = (web / name).read_bytes() == (
            HERE / "web" / name
        ).read_bytes()
    print(
        "Cut",
        manifest["layout"]["cut"][2],
        "vertices,",
        manifest["layout"]["tri"][2],
        "triangles. Tracks",
        list(tracks),
        flush=True,
    )
    return list(tracks), report


def run():
    opts = command_line()
    if opts.extract and opts.extract.exists():
        raise FileExistsError("Choose a new extraction directory.")
    if opts.repack and (opts.repack.exists() or opts.repack.suffix.lower() != ".html"):
        raise FileExistsError("Choose a new .html path.")
    if opts.repack and (opts.only or opts.unpack_only):
        raise ValueError("Full verification is required before repacking")
    if opts.report and opts.report.exists():
        raise FileExistsError("Choose a new JSON path.")
    with tempfile.TemporaryDirectory() as tmp:
        work = opts.extract or Path(tmp)
        keys, stats = extract(opts.source, work)
        names = opts.only or keys
        if set(names) - set(keys):
            raise ValueError("Unknown track")
        if not opts.unpack_only:
            field = stats["material"]["name"] == "Field jacket" and "low1" in keys
            stats["checks"] = check(
                work / "data", HERE.parent / "solver", names, generic=not field
            )
        if opts.report:
            with opts.report.open("x") as f:
                json.dump(stats, f, indent=2)
                f.write("\n")
        if opts.repack:
            assemble(work, work / "data", HERE / "web", opts.repack)
    print(
        "Validated embedded file hashes."
        if opts.unpack_only
        else "All selected tracks passed."
    )


if __name__ == "__main__":
    run()
