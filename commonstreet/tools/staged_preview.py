"""Serve a read-only snapshot of the staged game scripts with local assets."""
from argparse import ArgumentParser
from functools import partial
from pathlib import Path
from subprocess import PIPE, run
from tempfile import TemporaryDirectory

from serve import GameHandler, GameServer, root


# Avoid copying a large cast and every texture for a script review. Only the
# named static directories of the game are borrowed from the working tree.
ASSETS = ("assets", "audio", "films", "lib", "models", "stories", "tex", "world")
SOURCES = ("index.html", "model-preview.html", "workshop.html", "player-studio.html", "verve-plan.html", "js", "css", "tests")


def make_preview(target):
    """Extract regular files from the Git index without changing the checkout."""
    game = target / "commonstreet"
    rows = run(["git", "ls-files", "--stage", "-z", "--",
                *("commonstreet/" + name for name in SOURCES)],
               cwd=root, check=True, stdout=PIPE).stdout
    files = []
    for row in rows.split(b"\0"):
        if not row:
            continue
        meta, name = row.split(b"\t", 1)
        mode, _, stage = meta.split()
        if stage != b"0" or mode not in (b"100644", b"100755"):
            raise ValueError(f"Expected a resolved regular file: {name!r}")
        files.append(name)
    if b"commonstreet/index.html" not in files:
        raise ValueError("Missing the staged game entry")
    run(["git", "checkout-index", "--prefix=" + str(target.resolve()) + "/", "-z", "--stdin"],
        cwd=root, check=True, input=b"\0".join(files) + b"\0")
    for name in ASSETS:
        asset = root / "commonstreet" / name
        if asset.is_dir() and not asset.is_symlink():
            (game / name).symlink_to(asset, target_is_directory=True)
    return game


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8766)
    parser.add_argument("--test", action="store_true", help="run staged Node checks instead of serving")
    args = parser.parse_args()
    with TemporaryDirectory(prefix="commonstreet-scripts-") as temp:
        game_dir = make_preview(Path(temp))
        if args.test:
            # Two harnesses compare the models with their editable source
            # data. These references never enter the served directory.
            for name in ("Blender Sources", "Character Sources", "Meshy Sources"):
                (Path(temp) / name).symlink_to(root / name, target_is_directory=True)
            run(["node", "tests/run.js"], cwd=game_dir, check=True)
        else:
            handler = partial(GameHandler, directory=str(game_dir))
            with GameServer(("127.0.0.1", args.port), handler) as server:
                print(f"Staged scripts and local assets at http://127.0.0.1:{server.server_port}/index.html",
                      flush=True)
                try:
                    server.serve_forever()
                except KeyboardInterrupt:
                    pass
