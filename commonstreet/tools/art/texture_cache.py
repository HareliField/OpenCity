"""Build a local full-resolution ASTC 4x4 cache. Never modify the source models.

Requires Pillow and astc-encoder-py 0.1.12. Use the game server after building.
"""
import hashlib
import io
import json
import math
import struct
from pathlib import Path

from PIL import Image, ImageChops, ImageStat
from astc_encoder import ASTCConfig, ASTCContext, ASTCImage, ASTCProfile, ASTCSwizzle, ASTCType

GAME = Path(__file__).resolve().parents[2]
OUT = GAME / 'tex/astc'


def sources():
    people = GAME / 'assets/residents'
    # These files use the same glTF sampler and encoding as local scenery.
    # Include only packages present in this checkout.
    for path in [people / 'ida-mercer.glb', people / 'coastal-player/player.glb',
                 *sorted((people / 'coastal-cast').glob('*/*.glb')),
                 *sorted((GAME / 'models/scenery').glob('*.glb'))]:
        if not path.is_file():
            continue
        fitted = (path.parent.parent == people / 'coastal-cast' or
                  path.parent == people / 'coastal-player')
        data = path.read_bytes()
        length, = struct.unpack_from('<I', data, 12)
        doc = json.loads(data[20:20 + length])
        for image in doc.get('images', []):
            if 'bufferView' in image:
                view = doc['bufferViews'][image['bufferView']]
                start = 28 + length + view.get('byteOffset', 0)
                yield data[start:start + view['byteLength']], fitted
    for path in sorted((GAME / 'models/ctex').glob('*.webp')):
        yield path.read_bytes(), False


def encode(ctx, image):
    swizzle = ASTCSwizzle.from_str('RGBA')
    levels = []
    while True:
        src = ASTCImage(ASTCType.U8, *image.size, data=image.tobytes())
        block = ctx.compress(src, swizzle)
        if not levels:
            decoded = ASTCImage(ASTCType.U8, *image.size)
            ctx.decompress(block, decoded, swizzle)
            output = Image.frombytes('RGBA', image.size, decoded.data)
            rms = max(ImageStat.Stat(ImageChops.difference(image, output)).rms)
            if rms and 20 * math.log10(255 / rms) < 38:
                return None
        levels.append(block)
        if image.size == (1, 1):
            return b''.join(levels)
        image = image.resize(tuple(max(1, n // 2) for n in image.size), Image.Resampling.BOX)


def surfaces(ctx):
    # glTF and ordinary TextureLoader images have opposite vertical
    # orientations. Keep the two entries distinct even for identical bytes.
    entries = {}
    for path in sorted((GAME / 'tex').glob('*_[dnr].webp')):
        raw = path.read_bytes()
        image = Image.open(io.BytesIO(raw))
        if image.width * image.height < 512**2 or image.width % 4 or image.height % 4:
            continue
        image = image.convert('RGBA')
        if image.getextrema()[3] != (255, 255):
            continue
        blocks = encode(ctx, image.transpose(Image.Transpose.FLIP_TOP_BOTTOM))
        if not blocks:
            continue
        digest = hashlib.sha256(blocks).hexdigest()
        (OUT / (digest + '.bin')).write_bytes(blocks)
        entries[path.relative_to(GAME).as_posix()] = [
            hashlib.sha256(raw).hexdigest(), image.width, image.height, digest]
    return entries


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ctx = ASTCContext(ASTCConfig(ASTCProfile.LDR, 4, 4, quality=45), threads=2)
    # Spend a little more offline search on faces, hair and woven fabrics.
    cast = ASTCContext(ASTCConfig(ASTCProfile.LDR, 4, 4, quality=72), threads=2)
    entries = {}
    seen = set()
    for raw, fitted in sources():
        key = hashlib.sha256(raw).hexdigest()
        if key in seen:
            continue
        seen.add(key)
        image = Image.open(io.BytesIO(raw))
        if image.width * image.height < 512**2 or image.width % 4 or image.height % 4:
            continue
        image = image.convert('RGBA')
        if image.getextrema()[3] != (255, 255):
            continue
        blocks = encode(cast if fitted else ctx, image)
        if not blocks:
            continue
        digest = hashlib.sha256(blocks).hexdigest()
        (OUT / (digest + '.bin')).write_bytes(blocks)
        entries[key] = [image.width, image.height, digest]
        print(len(entries), image.size, flush=True)
    entries['surfaces'] = surfaces(cast)
    temp = OUT / 'index.tmp'
    temp.write_text(json.dumps(entries, sort_keys=True))
    temp.replace(OUT / 'index.json')
    print('Cached model images', len(entries) - 1, 'out of', len(seen),
          'and', len(entries['surfaces']), 'street maps')


if __name__ == '__main__':
    main()
