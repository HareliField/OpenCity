"""Exercise the same API, queue and review commands without touching a real inbox or index."""

from functools import partial
import gzip
import hashlib
from http.client import HTTPConnection
import io
import json
import os
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile
import threading
import unittest
from unittest.mock import patch
from urllib.parse import quote

from . import api, glb, inbox, review

ORIGIN = "https://city.example"
DETAILS = {"title": "Test brick", "credit": "Test artist", "source": "Fixture",
           "terms": "Test only", "rights": True}
SAMPLE = (inbox.ROOT / "commonstreet/models/scenery/bond-brick.glb").read_bytes()


def make_glb(doc, binary=b"\0" * 36):
    content = json.dumps(doc).encode()
    content += b" " * (-len(content) % 4)
    header = struct.pack("<4sIII4s", b"glTF", 2, 28 + len(content) + len(binary), len(content), b"JSON")
    return header + content + struct.pack("<I4s", len(binary), b"BIN\0") + binary


class Inbox(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.directory = self.root / "private"
        env = patch.dict(os.environ, COMMONSTREET_INBOX=str(self.directory), COMMONSTREET_ORIGIN=ORIGIN)
        env.start()
        self.addCleanup(env.stop)

    def send(self, body=SAMPLE, fields=DETAILS, **headers):
        return api.handle("POST", {"Origin": ORIGIN, "Content-Type": "model/gltf-binary",
                                   "Content-Length": str(len(body)), "X-Model-Info": quote(json.dumps(fields)),
                                   **headers}, io.BytesIO(body), ORIGIN)

    def test_loopback_server_and_private_boundary(self):
        from commonstreet.tools.serve import GameServer, PreviewHandler

        class QuietHandler(PreviewHandler):
            def log_message(self, *args):
                pass

        web = self.root / "public"
        web.mkdir()
        (web / "index.html").write_text("Game")
        (web / "test.glb.gz").write_bytes(gzip.compress(SAMPLE))
        handler = partial(QuietHandler, directory=str(web))
        with GameServer(("127.0.0.1", 0), handler) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()

            def request(path, method="GET", body=None, headers=None):
                connection = HTTPConnection(*server.server_address, timeout=5)
                try:
                    connection.request(method, path, body, headers or {})
                    reply = connection.getresponse()
                    return reply.status, reply.read()
                finally:
                    connection.close()

            try:
                self.assertEqual(request("/"), (200, b"Game"))
                self.assertEqual(request("/test.glb"), (200, SAMPLE))
                self.assertTrue(json.loads(request(api.ENDPOINT)[1])["local"])
                headers = {"Origin": f"http://127.0.0.1:{server.server_port}",
                           "Content-Type": "model/gltf-binary", "X-Model-Info": quote(json.dumps(DETAILS))}
                code, data = request(api.ENDPOINT, "POST", SAMPLE, headers)
                self.assertEqual(code, 202)
                receipt = json.loads(data)["receipt"]
                self.assertEqual(request("/private/" + receipt + ".glb")[0], 404)
                self.assertEqual(request("/queue.sqlite")[0], 404)
                self.assertEqual(request(api.ENDPOINT + "/approve", "POST")[0], 404)
                self.assertEqual(request(api.ENDPOINT, headers={"Host": "unexpected.example"})[0], 400)
            finally:
                server.shutdown()
                thread.join()

    def test_limits_in_decimal_bytes(self):
        for size in (249_999_999, 250_000_000):
            self.assertEqual(glb.tier(size), "standard")
        for size in (250_000_001, 500_000_000):
            self.assertEqual(glb.tier(size), "large")
        self.assertEqual(self.send(**{"Content-Length": "500000001"})[0], 413)
        self.assertFalse(self.directory.exists())

    def test_reject_before_writing(self):
        self.assertEqual(self.send(Origin="https://elsewhere.example")[0], 403)
        self.assertEqual(self.send(**{"Content-Type": "text/html"})[0], 415)
        self.assertEqual(self.send(**{"Content-Length": "-10"})[0], 411)
        for fields in [[], {}, dict(DETAILS, rights="yes"), dict(DETAILS, credit=" "),
                       dict(DETAILS, title="bad\nname"), dict(DETAILS, source="A" * 301)]:
            self.assertEqual(self.send(fields=fields)[0], 400)
        self.assertFalse(self.directory.exists())

    def test_bad_container_partial_body_external_files_and_invalid_view(self):
        doc = {"asset": {"version": "2.0"}, "buffers": [{"byteLength": 36}],
               "bufferViews": [{"buffer": 0, "byteLength": 36}],
               "accessors": [{"bufferView": 0, "count": 3, "componentType": 5126, "type": "VEC3"}],
               "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}]}
        for bad in (b"", b"x" * 50, SAMPLE[:-1], SAMPLE + b"!", make_glb({}),
                    make_glb(dict(doc, images=[{"uri": "texture.png"}])),
                    make_glb(dict(doc, meshes=[])), make_glb(dict(doc, buffers=[{"byteLength": 8}])),
                    make_glb(dict(doc, bufferViews=[{"buffer": 0, "byteLength": 12}]))):
            self.assertEqual(self.send(bad)[0], 400)
        self.assertEqual(self.send(**{"Content-Length": str(len(SAMPLE) + 10)})[0], 400)
        self.assertFalse(list(self.directory.glob("*.glb")))
        with inbox.database(self.directory) as db:
            self.assertEqual(db.execute("SELECT count(*) FROM uploads").fetchone()[0], 0)
        self.assertEqual(self.send(make_glb(doc))[0], 202)

    def test_receipt_duplicate_rejection_and_retry(self):
        code, data = self.send()
        self.assertEqual(code, 202)
        self.assertEqual(data["tier"], "standard")
        receipt = data["receipt"]
        self.assertEqual(self.send()[0], 400)
        self.assertEqual(len(list(self.directory.glob("*.glb"))), 1)
        with inbox.database(self.directory) as db:
            review.decide(db, self.directory, receipt)
            with self.assertRaises(ValueError):
                review.decide(db, self.directory, receipt)
        self.assertFalse(list(self.directory.glob("*.glb")))
        status = api.handle("GET", {"X-Receipt": receipt}, None, ORIGIN)
        self.assertEqual(status, (200, {"status": "rejected", "local": False}))
        self.assertEqual(api.handle("GET", {"X-Receipt": "../bad"}, None, ORIGIN)[0], 404)
        self.assertEqual(self.send()[0], 202)

    def test_capacity_includes_active_transfers(self):
        with inbox.database(self.directory) as db:
            for _ in range(2):
                inbox.reserve(db, self.directory, len(SAMPLE), DETAILS)
        self.assertEqual(self.send()[0], 503)
        self.assertFalse(list(self.directory.glob("*.glb")))

    def test_private_storage_and_short_writes(self):
        with patch.dict(os.environ, COMMONSTREET_INBOX=str(inbox.ROOT / "commonstreet")):
            self.assertEqual(self.send()[0], 400)
        with patch("submissions.inbox.shutil.disk_usage") as usage:
            usage.return_value.free = inbox.MIN_FREE_BYTES
            self.assertEqual(self.send()[0], 503)
        with patch("submissions.inbox.secrets.token_hex", return_value="a" * 32):
            previous = self.directory / ("a" * 32 + ".glb")
            previous.write_bytes(b"already here")
            self.assertEqual(self.send()[0], 503)
            self.assertEqual(previous.read_bytes(), b"already here")

    def test_wsgi_host_configuration_and_status(self):
        environ = {"PATH_INFO": api.ENDPOINT, "REQUEST_METHOD": "POST", "HTTP_ORIGIN": ORIGIN,
                   "HTTP_X_MODEL_INFO": quote(json.dumps(DETAILS)), "CONTENT_TYPE": "model/gltf-binary",
                   "CONTENT_LENGTH": str(len(SAMPLE)), "wsgi.input": io.BytesIO(SAMPLE)}
        results = []
        start = lambda code, headers: results.append(code)
        with patch.dict(os.environ, COMMONSTREET_ORIGIN=""):
            api.application(environ, start)
        response = json.loads(api.application(environ, start)[0])
        self.assertEqual(results, ["503 Service Unavailable", "202 Accepted"])
        self.assertEqual(response["status"], "pending")
        self.assertNotIn("credit", response)

    @unittest.skipUnless(shutil.which("git-lfs"), "Git LFS needed for staging")
    def test_approval_stages_only_lfs_and_provenance(self):
        root = self.root / "checkout"
        directory = root / "submissions/approved"
        directory.mkdir(parents=True)
        shutil.copy(inbox.ROOT / "submissions/approved/.gitattributes", directory)
        review.git(root, "init", "-q")
        review.git(root, "lfs", "install", "--local")
        (root / "unrelated").write_text("untouched")
        receipt = self.send()[1]["receipt"]
        with inbox.database(self.directory) as db:
            with self.assertRaises(ValueError):
                review.decide(db, self.directory, receipt, root=root, slug="../escape")
            with patch.object(glb, "STANDARD", 100):
                with self.assertRaises(ValueError):
                    review.decide(db, self.directory, receipt, root=root, slug="brick")
                source = self.directory / (receipt + ".glb")
                source.write_bytes(SAMPLE + b"tampered")
                with self.assertRaises(ValueError):
                    review.decide(db, self.directory, receipt, root=root, slug="brick", allow_large=True)
                source.write_bytes(SAMPLE)
                target = review.decide(db, self.directory, receipt, root=root, slug="brick", allow_large=True)
            self.assertEqual(inbox.get_entry(db, receipt)["status"], "approved")
        self.assertEqual((root / target / "model.glb").read_bytes(), SAMPLE)
        details = json.loads((root / target / "source.json").read_text())
        self.assertEqual(details["sha256"], hashlib.sha256(SAMPLE).hexdigest())
        self.assertEqual(details["credit"], DETAILS["credit"])
        self.assertEqual(details["redistribution"], DETAILS["terms"])
        self.assertNotIn(receipt, json.dumps(details))
        self.assertEqual(review.git(root, "diff", "--cached", "--name-only").splitlines(),
                         [f"{target}/model.glb", f"{target}/source.json"])
        self.assertIn("oid sha256:" + details["sha256"], review.git(root, "show", f":{target}/model.glb"))
        staged = set(review.git(root, "ls-files").splitlines())
        review.check_library(root, staged)
        with self.assertRaisesRegex(ValueError, "Incomplete model pair"):
            review.check_library(root, staged - {f"{target}/source.json"})
        details["sha256"] = "0" * 64
        (root / target / "source.json").write_text(json.dumps(details))
        review.git(root, "add", "--", f"{target}/source.json")
        with self.assertRaisesRegex(ValueError, "disagree"):
            review.check_library(root, staged)


if __name__ == "__main__":
    unittest.main()
