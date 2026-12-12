"""Maintainer commands. No route on the website invokes these operations."""

import argparse
import json
from pathlib import Path
import re
import sqlite3
import subprocess
import tempfile

from .glb import inspect_glb, tier
from .inbox import ROOT, copy_exact, database, get_entry, metadata, queue_path


def git(root, *args):
    return subprocess.check_output(["git", *args], cwd=root, text=True).strip()


def expected_pointer(digest, size):
    return f"version https://git-lfs.github.com/spec/v1\noid sha256:{digest}\nsize {size}"


def check_library(root, files):
    """Check staged originals without resolving LFS objects or reading large blobs."""
    prefix = "submissions/approved/"
    ids = set()
    for name in sorted(files):
        if not name.startswith(prefix) or name in {prefix + "README.md", prefix + ".gitattributes"}:
            continue
        match = re.fullmatch(r"([a-z0-9]+(?:-[a-z0-9]+)*)/(model\.glb|source\.json)", name[len(prefix):])
        if not match or len(match[1]) > 64:
            raise ValueError(f"Unexpected source library path {name}")
        ids.add(match[1])
    for slug in sorted(ids):
        directory = f"{prefix}{slug}/"
        model, record = directory + "model.glb", directory + "source.json"
        if model not in files or record not in files:
            raise ValueError(f"Incomplete model pair in {directory}")
        if int(git(root, "cat-file", "-s", ":" + model)) > 256:
            raise ValueError(f"Expected a Git LFS pointer at {model}")
        if int(git(root, "cat-file", "-s", ":" + record)) > 16384:
            raise ValueError(f"Unexpectedly large record at {record}")
        data = json.loads(git(root, "show", ":" + record))
        fields = {"id", "title", "source", "credit", "redistribution", "sha256", "bytes"}
        if (not isinstance(data, dict) or set(data) != fields or data["id"] != slug
                or not all(isinstance(data[k], str) and data[k].strip() for k in fields - {"bytes"})
                or not re.fullmatch("[a-f0-9]{64}", data["sha256"]) or type(data["bytes"]) is not int):
            raise ValueError(f"Invalid source record at {record}")
        tier(data["bytes"])
        if git(root, "show", ":" + model) != expected_pointer(data["sha256"], data["bytes"]):
            raise ValueError(f"Git LFS pointer and source record disagree in {directory}")


def promote(root, source, row, slug, allow_large):
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug) or len(slug) > 64:
        raise ValueError("Use a lowercase model ID with hyphens, up to 64 characters.")
    if tier(row["size"]) == "large" and not allow_large:
        raise ValueError("Models over 250 MB require explicit --allow-large approval.")
    relative = Path("submissions/approved") / slug
    destination = root / relative
    model = relative / "model.glb"
    record = relative / "source.json"
    if (destination.resolve() != destination or destination.exists()
            or git(root, "ls-files", "--", str(relative))):
        raise ValueError("That destination is already in use.")
    if (not git(root, "check-attr", "filter", "--", str(model)).endswith(": lfs")
            or not git(root, "config", "--get", "filter.lfs.clean")):
        raise ValueError("Install Git LFS and check the source library attributes.")
    git(root, "lfs", "version")
    details = metadata(json.loads(row["details"]))
    details.pop("rights")
    details["redistribution"] = details.pop("terms")
    details.update(id=slug, bytes=row["size"], sha256=row["sha256"])
    with tempfile.TemporaryDirectory(dir=destination.parent, prefix=".review-") as temp:
        work = Path(temp)
        with source.open("rb") as src, (work / model.name).open("x+b") as out:
            digest = copy_exact(src, out, row["size"])
            if digest != row["sha256"] or src.read(1):
                raise ValueError("The stored file changed. Review the original submission.")
            out.seek(0)
            inspect_glb(out, row["size"])
        (work / record.name).write_text(json.dumps(details, indent=2, ensure_ascii=False) + "\n",
                                        encoding="utf-8")
        work.rename(destination)
    # Stage exactly this pair. A maintainer still inspects the diff and controls publication.
    git(root, "add", "--", str(model), str(record))
    check_library(root, {model.as_posix(), record.as_posix()})
    return relative


def decide(db, directory, receipt, *, root=ROOT, slug=None, allow_large=False):
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = get_entry(db, receipt)
        if row["status"] != "pending":
            raise ValueError("Only a pending submission can be reviewed.")
        source = directory / (receipt + ".glb")
        if slug is not None:
            result = promote(root, source, row, slug, allow_large)
            state = "approved"
        else:
            result = None
            state = "rejected"
        db.execute("UPDATE uploads SET status=?, details='{}' WHERE receipt=?", (state, receipt))
    source.unlink(missing_ok=True)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    commands.add_parser("list", help="Show pending submissions and their private file paths")
    approve = commands.add_parser("approve", help="Copy the reviewed model and stage its LFS record")
    approve.add_argument("receipt")
    approve.add_argument("slug")
    approve.add_argument("--allow-large", action="store_true")
    reject = commands.add_parser("reject", help="Reject and remove the private model")
    reject.add_argument("receipt")
    args = parser.parse_args()
    try:
        directory = queue_path()
        with database(directory) as db:
            if args.action == "list":
                for row in db.execute("SELECT * FROM uploads WHERE status='pending' ORDER BY created"):
                    print(json.dumps({**dict(row), "details": json.loads(row["details"]),
                                      "tier": tier(row["size"]),
                                      "file": str(directory / (row["receipt"] + ".glb"))}))
            elif args.action == "approve":
                path = decide(db, directory, args.receipt, slug=args.slug, allow_large=args.allow_large)
                print(f"Staged {path}. Inspect the diff before committing.")
            else:
                decide(db, directory, args.receipt)
                print("Rejected. Removed the pending file.")
    except LookupError:
        parser.error("Unknown receipt.")
    except (OSError, ValueError, sqlite3.Error, subprocess.CalledProcessError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
