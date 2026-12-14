"""Check the links, entry points, and command paths in the staged Git tree, including sparse files."""

from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
import posixpath
import re
import subprocess
import sys
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from submissions.review import check_library


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def staged_text(files):
    paths = sorted(p for p in files if p.endswith((".md", ".html")) or p == "commonstreet/city/contribute.txt")
    proc = subprocess.Popen(["git", "cat-file", "--batch"], cwd=ROOT,
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    for path in paths:
        proc.stdin.write(f":{path}\n".encode())
        proc.stdin.flush()
        _, kind, size = proc.stdout.readline().split()
        if kind != b"blob":
            raise ValueError(path)
        yield path, proc.stdout.read(int(size)).decode("utf-8")
        proc.stdout.read(1)
    proc.stdin.close()
    if proc.wait():
        raise RuntimeError("Could not read the index.")


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.links = []

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key == "id":
                self.ids.add(value)
            if key in ("href", "src", "poster") and value:
                self.links.append((self.getpos()[0], value))


def main():
    files = set(git("ls-files", "-z").decode().split("\0")[:-1])
    dirs = {str(parent) for file in files for parent in PurePosixPath(file).parents}
    anchors = defaultdict(set)
    references = []
    errors = []
    try:
        check_library(ROOT, files)
    except (ValueError, subprocess.CalledProcessError) as exc:
        errors.append(str(exc))
    texts = dict(staged_text(files))
    for path, content in texts.items():
        if path.endswith(".html"):
            page = Page()
            page.feed(content)
            anchors[path].update(page.ids)
            references.extend((path, line, link) for line, link in page.links)
            continue
        counts = Counter()
        for number, line in enumerate(content.splitlines(), 1):
            if re.match(r"^#{1,6} ", line):
                slug = re.sub(r"[^\w -]", "", line.lstrip("# ").strip().lower()).replace(" ", "-")
                anchors[path].add(slug + (f"-{counts[slug]}" if counts[slug] else ""))
                counts[slug] += 1
            anchors[path].update(re.findall(r'<a (?:id|name)="([^"]+)"', line))
            references.extend((path, number, link) for link in re.findall(r"\]\(([^)\n]+)\)", line))
            for command in re.findall(r"\b(?:node|python3?)(?: -B)? ((?:commonstreet/)?(?:tests|tools)/[\w./-]+)", line):
                target = command if command.startswith("commonstreet/") else "commonstreet/" + command
                if target not in files:
                    errors.append(f"{path}:{number} missing command {command}")
    checked = 0
    for path, number, link in references:
        parts = urlsplit(link)
        name = unquote(parts.path)
        if parts.netloc == "github.com" and name.startswith("/HareliField/OpenCity/blob/main/"):
            target = name.split("/blob/main/", 1)[1]
        elif parts.scheme or parts.netloc:
            continue
        else:
            target = posixpath.normpath(posixpath.join(posixpath.dirname(path), name)) if name else path
        checked += 1
        if target in dirs:
            if parts.fragment:
                target += "/README.md"
            else:
                continue
        if target not in files:
            errors.append(f"{path}:{number} missing {target}")
        elif parts.fragment and unquote(parts.fragment) not in anchors[target]:
            errors.append(f"{path}:{number} missing anchor {target}#{parts.fragment}")

    # Include isolated review tools without requiring the game to load their UI.
    shells = [texts["commonstreet/index.html"], texts["commonstreet/model-preview.html"]]
    for page in ("commonstreet/workshop.html", "commonstreet/player-studio.html", "commonstreet/verve-plan.html"):
        if page in texts:
            shells.append(texts[page])
    for file in sorted(f for f in files if f.startswith("commonstreet/js/") and f.endswith(".js")):
        src = file[len("commonstreet/"):]
        if not any(f'src="{src}"' in page for page in shells):
            errors.append(f"{file} is absent from the browser entry points")
    for path in sorted(f for f in files if f.startswith("commonstreet/tests/") and f.endswith("-test.js")):
        if path[len("commonstreet/"):] not in texts["docs/development.md"]:
            errors.append(f"{path} is missing from the development checklist")
    print(f"Checked {checked} local links across {len(texts)} staged documents and pages.")
    for error in errors[:30]:
        print(error, file=sys.stderr)
    if errors:
        sys.exit(f"{len(errors)} repository checks failed.")
    print("Links, anchors, tools, game scripts and source library checks passed.")


if __name__ == "__main__":
    main()
