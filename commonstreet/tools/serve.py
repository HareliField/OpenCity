"""Serve Commonstreet on this computer with a queue sized for parallel asset downloads."""
from argparse import ArgumentParser
from functools import partial
import gzip
import re
import sqlite3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys

# A game-only checkout can still serve the player and static site.
root = Path(__file__).resolve().parents[2]
if (root / "submissions/api.py").is_file():
    sys.path.insert(0, str(root))
    from submissions import api
else:
    api = None


class GameHandler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/early-access":
            return self.send_error(404)
        host = self.headers.get("Host")
        port = self.server.server_port
        if (host not in {f"127.0.0.1:{port}", f"localhost:{port}"} or
                self.headers.get("Origin") != f"http://{host}" or
                self.headers.get_content_type() != "text/plain"):
            return self.send_error(403)
        self.connection.settimeout(10)
        length = self.headers.get("Content-Length", "")
        if not re.fullmatch(r"[0-9]{1,3}", length) or not 1 <= int(length) <= 254:
            return self.send_error(400)
        email = self.rfile.read(int(length)).decode("utf8", "replace").strip()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+[.][a-zA-Z]{2,}", email):
            return self.send_error(400)
        folder = Path.home() / ".local/share/commonstreet/early-access"
        folder.mkdir(parents=True, exist_ok=True, mode=0o700)
        db = sqlite3.connect(folder / "signups.sqlite")
        try:
            with db:
                db.execute("CREATE TABLE IF NOT EXISTS signups("
                           "email TEXT PRIMARY KEY COLLATE NOCASE, created TEXT DEFAULT CURRENT_TIMESTAMP)")
                db.execute("INSERT OR IGNORE INTO signups(email) VALUES(?)", (email,))
        finally:
            db.close()
        self.send_response(204)
        self.end_headers()

    def send_head(self):
        path = Path(self.translate_path(self.path))
        self.street_cache = (path.name == "cast.json" and path.parent.name == "models"
                             and (path.parent.parent / "tex/astc/street-astc.json").is_file())
        self.astc = (path.name == "cast.json" and path.parent.name == "models"
                     and (path.parent.parent / "tex/astc/index.json").is_file())
        self.game_source = path.is_dir() or path.suffix in {".html", ".js", ".css", ".txt"}
        if path.suffix == ".glb" and not path.exists():
            compressed = path.with_suffix(".glb.gz")
            if compressed.is_file():
                stream = gzip.open(compressed, "rb")
                try:
                    header = stream.read(12)
                    if len(header) != 12 or header[:4] != b"glTF":
                        raise ValueError("Invalid compressed GLB")
                    stream.seek(0)
                except (OSError, EOFError, ValueError):
                    stream.close()
                    self.send_error(500, "Invalid stored game model")
                    return None
                self.send_response(200)
                self.send_header("Content-Type", "model/gltf-binary")
                self.send_header("Content-Length", str(int.from_bytes(header[8:12], "little")))
                self.end_headers()
                return stream
        if self.game_source:
            # Source files may change more than once within an HTTP timestamp's one-second precision.
            del self.headers["If-Modified-Since"]
        return super().send_head()

    def end_headers(self):
        if getattr(self, "street_cache", False):
            self.send_header("X-Commonstreet-512", "1")
        if getattr(self, "astc", False):
            self.send_header("X-Commonstreet-ASTC", "1")
        if getattr(self, "game_source", False):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()


class PreviewHandler(GameHandler):
    """Only the main development server accepts local review submissions."""

    def do_GET(self):
        if self.path == api.ENDPOINT:
            return self.inbox()
        super().do_GET()

    def do_POST(self):
        if self.path != api.ENDPOINT:
            return super().do_POST()
        self.inbox()

    def inbox(self):
        host = self.headers.get("Host")
        port = self.server.server_port
        if (host not in {f"127.0.0.1:{port}", f"localhost:{port}"} or "Transfer-Encoding" in self.headers
                or len(self.headers.get_all("Content-Length", [])) > 1):
            self.send_error(400)
            return
        self.connection.settimeout(60)
        code, payload = api.handle(self.command, self.headers, self.rfile, f"http://{host}", local=True)
        data, headers = api.response(payload)
        self.send_response(code)
        for name, value in headers:
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(data)


class GameServer(ThreadingHTTPServer):
    request_queue_size = 128


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    game_dir = Path(__file__).resolve().parents[1]
    handler = partial(PreviewHandler if api else GameHandler, directory=str(game_dir))
    with GameServer(("127.0.0.1", args.port), handler) as server:
        print(f"Play Commonstreet at http://127.0.0.1:{args.port}/index.html", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
