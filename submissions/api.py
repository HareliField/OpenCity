"""Same-origin inbox API shared by the loopback preview and a WSGI deployment."""

from http import HTTPStatus
import json
import os
import sqlite3
from urllib.parse import unquote, urlsplit

from .glb import MAXIMUM, STANDARD
from .inbox import Full, database, get_entry, queue_path, receive

ENDPOINT = "/city/api/models"


def handle(method, headers, body, origin, *, local=False):
    try:
        if method == "GET":
            receipt = headers.get("X-Receipt")
            if receipt:
                with database(queue_path()) as db:
                    return 200, {"status": get_entry(db, receipt)["status"], "local": local}
            return 200, {"standard": STANDARD, "maximum": MAXIMUM, "local": local}
        if method != "POST":
            return 405, {"error": "Use GET or POST."}
        if headers.get("Origin") != origin:
            return 403, {"error": "Open the form on the contribution site and try again."}
        if headers.get("Content-Type") != "model/gltf-binary":
            return 415, {"error": "Choose a binary glTF (.glb) file."}
        length = headers.get("Content-Length", "")
        if not length.isascii() or not length.isdecimal() or len(length) > 10:
            return 411, {"error": "The upload must include its size."}
        if int(length) > MAXIMUM:
            return 413, {"error": "Over 500 MB. Ask a maintainer about an exception."}
        info = headers.get("X-Model-Info", "")
        if len(info) > 8192:
            return 400, {"error": "Shorten the model details."}
        try:
            fields = json.loads(unquote(info, errors="strict"))
        except (ValueError, RecursionError):
            return 400, {"error": "Check the model details."}
        return 202, receive(body, int(length), fields)
    except LookupError:
        return 404, {"error": "No submission found for this receipt."}
    except ValueError as exc:
        return 400, {"error": str(exc)}
    except (Full, OSError, sqlite3.Error):
        return 503, {"error": "The review inbox is unavailable. Please try again later."}


def response(payload):
    data = json.dumps(payload).encode()
    return data, [("Content-Type", "application/json"), ("Content-Length", str(len(data))),
                  ("Cache-Control", "no-store"), ("X-Content-Type-Options", "nosniff")]


def application(environ, start_response):
    """Mount the full endpoint at the site origin behind the operator's HTTPS gateway."""
    origin = os.environ.get("COMMONSTREET_ORIGIN", "")
    if environ["PATH_INFO"] != ENDPOINT:
        code, result = 404, {"error": "Unknown route."}
    elif (not origin.startswith("https://") or not urlsplit(origin).netloc
          or not os.environ.get("COMMONSTREET_INBOX")):
        code, result = 503, {"error": "The review inbox is offline."}
    else:
        headers = {k: environ.get("HTTP_" + k.upper().replace("-", "_"), "")
                   for k in ("Origin", "X-Model-Info", "X-Receipt")}
        headers.update({"Content-Length": environ.get("CONTENT_LENGTH", ""),
                        "Content-Type": environ.get("CONTENT_TYPE", "")})
        code, result = handle(environ["REQUEST_METHOD"], headers, environ["wsgi.input"], origin)
    data, headers = response(result)
    start_response(f"{code} {HTTPStatus(code).phrase}", headers)
    return [data]
