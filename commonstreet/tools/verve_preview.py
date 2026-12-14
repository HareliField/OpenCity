"""Local Verve inspection. Serve the game's real entry with only approved review scripts."""
from argparse import ArgumentParser
from contextlib import ExitStack
from tempfile import TemporaryDirectory
from functools import partial
from io import BytesIO
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit

from serve import GameHandler, GameServer, root


GAME = root / "commonstreet"
MODULES = '<template id="verve-preview">'
ANCHOR = '<script src="js/ui/district-test.js"></script>'


def preview_index(game=GAME, *, bakery=False, estate=False):
    source = (game / 'index.html').read_text(encoding='utf-8')
    if source.count(ANCHOR) != 1:
        raise ValueError("Missing unique district loader")
    book = (game / "verve-plan.html").read_text(encoding="utf-8")
    if book.count(MODULES) != 1:
        raise ValueError("Missing Verve review script template")
    tags, closing, _ = book.split(MODULES)[1].partition("</template>")
    if not closing:
        raise ValueError("Unterminated Verve review template")
    source = source.replace(ANCHOR, tags + ANCHOR)
    for enabled, name, owner in (
        (bakery, "bakery", "buildings/shop-geometry"),
        (estate, "estate", "vehicles/fleet"),
    ):
        if not enabled:
            continue
        opening = f'<template id="verve-{name}">'
        anchor = f'<script src="js/{owner}.js"></script>'
        if book.count(opening) != 1 or source.count(anchor) != 1:
            raise ValueError(f"Missing {name} review anchor")
        scripts, closing, _ = book.split(opening)[1].partition("</template>")
        if not closing:
            raise ValueError(f"Unclosed {name} review template")
        source = source.replace(anchor, anchor + scripts)
    return source.encode("utf-8")


def preview_workshop(game=GAME):
    source = (game / "workshop.html").read_text(encoding="utf-8")
    book = (game / "verve-plan.html").read_text(encoding="utf-8")
    for name, marker, after in (
        ("scripts", '<script src="js/ui/room-tour.js"></script>', False),
        ("controls", '<section id="roomControls" hidden>', True),
    ):
        key = f'<template id="verve-lab-{name}">'
        if source.count(marker) != 1 or book.count(key) != 1:
            raise ValueError(f"Missing Workshop {name} anchor")
        part, end, _ = book.split(key)[1].partition("</template>")
        if not end:
            raise ValueError("Unclosed lab template")
        source = source.replace(marker, marker + part if after else part + marker)
    return source.encode("utf-8")


class StreetHandler(GameHandler):
    def send_head(self):
        url = urlsplit(self.path)
        if url.path == "/workshop.html":
            self.game_source = True
            return self.send_page(preview_workshop(Path(self.directory)))
        if url.path not in ("/", "/index.html"):
            return super().send_head()
        self.game_source = True
        args = dict(parse_qsl(url.query))
        if args.get("district") != "verve" or url.path == "/" or args.get("q") != "2" or not args.get("activity"):
            args["district"] = "verve"
            args.setdefault("activity", "quiet")
            args["q"] = "2"
            self.send_response(302)
            self.send_header("Location", "/index.html?" + urlencode(args))
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        return self.send_page(preview_index(
            Path(self.directory),
            bakery=args.get("bakery") == "1" and args.get("revision") in ("street", "ground"),
            estate=args.get("estate") == "1",
        ))

    def send_page(self, page):
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(page)))
        self.end_headers()
        return BytesIO(page)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8790)
    parser.add_argument("--staged", action="store_true",
                        help="Use staged game scripts and local art, without editing the checkout")
    args = parser.parse_args()
    with ExitStack() as stack:
        directory = GAME
        if args.staged:
            from staged_preview import make_preview
            snapshot = stack.enter_context(TemporaryDirectory(prefix="verve-review-"))
            directory = make_preview(Path(snapshot))
        handler = partial(StreetHandler, directory=str(directory))
        server = stack.enter_context(GameServer(("127.0.0.1", args.port), handler))
        print(f"Local Verve review at http://127.0.0.1:{server.server_port}/index.html", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
