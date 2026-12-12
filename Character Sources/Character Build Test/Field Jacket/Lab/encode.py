"""Create the silent test reel from render.py's output. Needs Pillow, NumPy and imageio-ffmpeg."""

from pathlib import Path
import argparse, json, math, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

SHOTS = [
    ("lift", "Arm lift", 148),
    ("detail", "Elbow detail", 77),
    ("walk", "Walk", 117),
    ("wind", "Changing wind", 120),
    ("pull", "Pull and release", 76),
    ("jump", "Jump", 79),
    ("fall", "Back fall", 79),
    ("drop", "Jacket drop", 107),
]


def project(p, w, h):
    # The pull camera has fixed framing in render.py. Project the material
    # point held by the actual worker. The marker never changes the geometry.
    theta, beta = -0.18, 0.075
    right = np.array([math.cos(theta), math.sin(theta), 0])
    out = np.array(
        [
            math.sin(theta) * math.cos(beta),
            -math.cos(theta) * math.cos(beta),
            math.sin(beta),
        ]
    )
    up = np.cross(out, right)
    v = p - [0.033, -0.012, 0.17]
    scale = w * (55 / 36) / (2.58 - v.dot(out))
    return w * 0.5 + scale * v.dot(right), h * 0.5 - scale * v.dot(up)


class Graphics:
    def __init__(self, recordings, font):
        self.typeface = font
        self.wind = json.loads((recordings / "qa-turn.json").read_text())["results"]
        self.pull = json.loads((recordings / "qa-hem.json").read_text())["results"]
        self.coords = np.fromfile(recordings / "qa-hem.raw", "<f4").reshape(
            len(self.pull), -1, 3
        )
        self.fonts = {}

    def font(self, size):
        if size not in self.fonts:
            self.fonts[size] = ImageFont.truetype(
                str(self.typeface),
                size,
                index=2 if self.typeface.name == "Avenir Next.ttc" else 0,
            )
        return self.fonts[size]

    def label(self, im, index, i):
        key, title, n = SHOTS[index]
        w, h = im.size
        # Supersample the small captions for clean edges. Rendered frames and
        # the underlying simulation are always shown at their original aspect.
        S = 2
        ratio = w / 1440 * S
        layer = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        green = (16, 53, 44, 242)
        soft = (253, 252, 245, 235)
        warm = (203, 220, 204, 255)
        ink = (24, 46, 37, 255)

        def r(x):
            return round(x * ratio)

        def capsule(x, y, left, right="", light=False, align="left"):
            label, detail = self.font(r(24)), self.font(r(19))
            l = round(d.textlength(left, font=label))
            q = round(d.textlength(right, font=detail)) if right else 0
            span = l + q + r(40 if not right else 75)
            a = r(x)
            if align == "center":
                a -= span // 2
            if align == "right":
                a -= span
            b = r(y)
            z = r(50)
            edge = green if not light else soft
            d.rounded_rectangle((a, b, a + span, b + z), radius=z // 2, fill=edge)
            d.text(
                (a + r(20), b + z // 2),
                left,
                font=label,
                anchor="lm",
                fill=ink if light else soft,
            )
            if right:
                e = a + r(37) + l
                d.line(
                    (e, b + r(13), e, b + z - r(13)),
                    fill=(123, 155, 142, 200),
                    width=max(1, r(1)),
                )
                d.text(
                    (a + span - r(20), b + z // 2),
                    right,
                    font=detail,
                    anchor="rm",
                    fill=green if light else warm,
                )

        if key == "drop":
            capsule(360, 18, "Air on", light=True, align="center")
            capsule(1080, 18, "Air off", light=True, align="center")
            capsule(
                720, 819, "2.20 m drop", f"{i/72:.2f} s   ·   0.42×", align="center"
            )
        else:
            suffix = {
                "detail": "0.5×",
                "pull": "Still air",
            }.get(key, "")
            capsule(
                1407 if key == "detail" else 33,
                30,
                title,
                suffix,
                align="right" if key == "detail" else "left",
            )
        if key == "wind":
            t = i / 30
            _, speed, _, _, _, _, _, azimuth = min(
                self.wind, key=lambda e: abs(e[0] - t)
            )
            if speed > 0.1:
                direction = [
                    "To the right",
                    "To the back",
                    "To the left",
                    "To the front",
                ][int(round(azimuth / (math.pi * 0.5))) % 4]
                capsule(
                    1407, 30, f"{speed:.1f} m/s", direction, light=True, align="right"
                )
        if key == "pull" and i > 0:
            held = self.pull[i - 1][5]
            if held >= 0:
                x, y = project(self.coords[i - 1, held], w, h)
                for radius, fill in [(10, green), (7, soft), (3, green)]:
                    a, b = x * S, y * S
                    d.ellipse(
                        (a - r(radius), b - r(radius), a + r(radius), b + r(radius)),
                        fill=fill,
                    )
        box = layer.getbbox()
        if box:
            box = (
                max(0, box[0] // S - 3),
                max(0, box[1] // S - 3),
                min(w, box[2] // S + 4),
                min(h, box[3] // S + 4),
            )
            art = layer.crop(tuple(v * S for v in box)).resize(
                (box[2] - box[0], box[3] - box[1]), Image.Resampling.LANCZOS
            )
            im.paste(art, box, art)
        return im


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("frames", type=Path)
    parser.add_argument("recordings", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument(
        "--font", type=Path, default=Path("/System/Library/Fonts/Avenir Next.ttc")
    )
    args = parser.parse_args()
    path = args.output
    if path.exists() or path.suffix.lower() != ".mp4":
        raise ValueError("Choose a new MP4 file")
    graphics = Graphics(args.recordings, args.font)
    movieFrames = []
    for k, (key, title, n) in enumerate(SHOTS):
        for i in range(n):
            frame = args.frames / key / f"{i:03d}.jpg"
            if not frame.is_file():
                raise FileNotFoundError(frame)
            movieFrames.append((k, i, frame))
    w, h = Image.open(movieFrames[0][2]).size
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    tmp = path.with_suffix(".encoding.mp4")
    if tmp.exists():
        raise FileExistsError(tmp)
    cmd = [
        ff,
        "-nostdin",
        "-loglevel",
        "error",
        "-n",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{w}x{h}",
        "-framerate",
        "30",
        "-i",
        "-",
        "-vf",
        "scale=out_color_matrix=bt709,format=yuv420p",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-colorspace",
        "bt709",
        "-vcodec",
        "libx264",
        "-threads",
        "3",
        "-preset",
        "medium",
        "-crf",
        "15",
        "-movflags",
        "+faststart",
        "-an",
        str(tmp),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        for k, i, frame in movieFrames:
            with Image.open(frame) as image:
                if image.size != (w, h):
                    raise ValueError("Mismatched render size")
                im = graphics.label(image.convert("RGB"), k, i)
                proc.stdin.write(im.tobytes())
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError("Encoding failed")
    result = subprocess.check_output(
        [ff, "-v", "error", "-i", str(tmp), "-f", "framemd5", "-"]
    )
    hashes = [
        line.split(b",")[-1] for line in result.splitlines() if line.startswith(b"0,")
    ]
    if len(hashes) != len(movieFrames):
        raise ValueError("Decoded frame count differs")
    print(len(hashes), "decoded frames,", len(set(hashes)), "distinct,", w, h)
    tmp.rename(path)


if __name__ == "__main__":
    main()
