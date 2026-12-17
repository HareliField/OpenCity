"""Generate optional 512px GPU mip chains without touching approved originals."""
from texture_cache import (GAME, OUT, sources, encode, ASTCConfig, ASTCContext,
                           ASTCProfile, Image, ImageStat, ImageChops)
import io
import hashlib
import math
import json


def dxt(image):
    levels = []
    while True:
        data = io.BytesIO()
        image.save(data, format="DDS", pixel_format="DXT5")
        if not levels:
            decoded = Image.open(data).convert('RGBA')
            rms = max(ImageStat.Stat(ImageChops.difference(image, decoded)).rms)
            if rms and 20 * math.log10(255 / rms) < 38:
                return None
        levels.append(data.getvalue()[128:])
        if image.size == (1, 1):
            return b''.join(levels)
        image = image.resize(tuple(max(1, n // 2) for n in image.size), Image.Resampling.BOX)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ctx = ASTCContext(ASTCConfig(ASTCProfile.LDR, 4, 4, quality=60), threads=2)
    tables = {k: {'surfaces': {}} for k in ('astc', 'dxt')}
    seen = set()

    def add(raw, path=None):
        key = hashlib.sha256(raw).hexdigest()
        if not path:
            if key in seen:
                return
            seen.add(key)
        image = Image.open(io.BytesIO(raw))
        original = image.size
        if max(original) < 128:
            return
        image = image.convert('RGBA')
        image.thumbnail((512, 512), Image.Resampling.LANCZOS)
        if any(n & (n - 1) for n in image.size) or image.getextrema()[3] != (255, 255):
            return
        if path:
            image = image.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        for name, blocks in [('dxt', dxt(image)), ('astc', encode(ctx, image))]:
            if not blocks:
                continue
            digest = hashlib.sha256(blocks).hexdigest()
            dest = OUT / (digest + '.bin')
            if not dest.exists() or hashlib.sha256(dest.read_bytes()).hexdigest() != digest:
                dest.write_bytes(blocks)
            row = [*image.size, digest, *original]
            if path:
                tables[name]['surfaces'][path] = [key, *row]
            else:
                tables[name][key] = row

    for raw, _ in sources():
        add(raw)
    for path in sorted((GAME / 'tex').glob('*_[dnr].webp')):
        add(path.read_bytes(), path.relative_to(GAME).as_posix())
    for name, table in tables.items():
        dest = OUT / ('street-' + name + '.json')
        tmp = dest.with_suffix('.tmp')
        tmp.write_text(json.dumps(table, sort_keys=True))
        tmp.replace(dest)
        print(name, len(table)-1, 'model images,', len(table['surfaces']), 'surfaces')


if __name__ == '__main__':
    main()
