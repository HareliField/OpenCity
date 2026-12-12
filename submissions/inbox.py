"""Receive private uploads. Only the separate maintainer CLI writes to the checkout."""

from contextlib import closing, contextmanager
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import sqlite3
import unicodedata

from .glb import inspect_glb, tier

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_QUEUE = Path.home() / ".local/share/commonstreet/inbox"
MAX_PENDING_BYTES = 2_000_000_000
MIN_FREE_BYTES = 512_000_000
CHUNK = 1024 * 1024


class Full(Exception):
    pass


def metadata(data):
    if not isinstance(data, dict) or data.get("rights") is not True:
        raise ValueError("Confirm you can share the model and its textures.")
    result = {"rights": True}
    for key, limit in (("title", 80), ("credit", 80), ("source", 300), ("terms", 160)):
        value = data.get(key)
        if (not isinstance(value, str) or not 1 <= len(value.strip()) <= limit
                or any(unicodedata.category(c).startswith("C") for c in value)):
            raise ValueError(f"Check the {key} field and use up to {limit} characters.")
        result[key] = value.strip()
    return result


def queue_path():
    directory = Path(os.environ.get("COMMONSTREET_INBOX", DEFAULT_QUEUE)).expanduser().resolve()
    if directory == ROOT or ROOT in directory.parents:
        raise ValueError("Keep the private inbox outside the checkout.")
    return directory


@contextmanager
def database(directory):
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    if os.name == "posix" and directory.stat().st_mode & 0o077:
        raise PermissionError("Use a private inbox with mode 0700.")
    with closing(sqlite3.connect(directory / "queue.sqlite", timeout=15)) as db:
        db.row_factory = sqlite3.Row
        db.execute("""CREATE TABLE IF NOT EXISTS uploads (
            receipt TEXT PRIMARY KEY, created TEXT DEFAULT CURRENT_TIMESTAMP,
            size INTEGER NOT NULL, details TEXT NOT NULL, sha256 TEXT, status TEXT NOT NULL
        )""")
        db.execute("""CREATE UNIQUE INDEX IF NOT EXISTS unique_models ON uploads(sha256)
                      WHERE status IN ('pending', 'approved')""")
        yield db


def reserve(db, directory, size, details):
    receipt = secrets.token_hex(16)
    with db:
        db.execute("BEGIN IMMEDIATE")
        count, used, active, reserved = db.execute("""
            SELECT count(*), total(size), count(*) FILTER (WHERE status='receiving'),
                   total(size) FILTER (WHERE status='receiving')
            FROM uploads WHERE status IN ('receiving', 'pending')""").fetchone()
        if (active >= 2 or count >= 100 or used + size > MAX_PENDING_BYTES
                or shutil.disk_usage(directory).free < MIN_FREE_BYTES + reserved + size):
            raise Full
        db.execute("INSERT INTO uploads(receipt, size, details, status) VALUES (?, ?, ?, 'receiving')",
                   (receipt, size, json.dumps(details)))
    return receipt


def copy_exact(source, target, size):
    digest = hashlib.sha256()
    while size:
        block = source.read(min(size, CHUNK))
        if not block:
            raise ValueError("The upload ended early. Try again.")
        target.write(block)
        digest.update(block)
        size -= len(block)
    return digest.hexdigest()


def receive(stream, size, fields):
    review = tier(size)
    details = metadata(fields)
    directory = queue_path()
    with database(directory) as db:
        receipt = reserve(db, directory, size, details)
        file = directory / (receipt + ".glb")
        created = False
        try:
            with file.open("x+b") as out:
                created = True
                digest = copy_exact(stream, out, size)
                out.seek(0)
                inspect_glb(out, size)
                os.fsync(out.fileno())
            with db:
                db.execute("UPDATE uploads SET status='pending', sha256=? WHERE receipt=?",
                           (digest, receipt))
        except Exception as exc:
            if created:
                file.unlink(missing_ok=True)
            with db:
                db.execute("DELETE FROM uploads WHERE receipt=? AND status='receiving'", (receipt,))
            if isinstance(exc, sqlite3.IntegrityError):
                raise ValueError("That model is already in review or approved.") from exc
            raise
    return {"receipt": receipt, "tier": review, "status": "pending"}


def get_entry(db, receipt):
    if not re.fullmatch("[0-9a-f]{32}", receipt):
        raise LookupError
    row = db.execute("SELECT * FROM uploads WHERE receipt=?", (receipt,)).fetchone()
    if not row:
        raise LookupError
    return row
