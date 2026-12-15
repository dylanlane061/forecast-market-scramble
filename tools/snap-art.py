"""Turn the painted concept art in docs/concept-art into game-size backgrounds in public/art.

Each picture is shrunk to the game's 270-pixel width with a box filter, then every pixel is
snapped to the nearest colour in src/art/palette.ts, so the paintings sit in the same palette
as the code-drawn sprites. Run from the repo root:  python3 tools/snap-art.py   (needs Pillow, NumPy)
"""
import re
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs' / 'concept-art'
OUT = ROOT / 'public' / 'art'
PAL = np.array(
    [[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h in re.findall(r"'#([0-9a-f]{6})'", (ROOT / 'src' / 'art' / 'palette.ts').read_text())],
    float,
)


def snap(im: Image.Image) -> Image.Image:
    a = np.asarray(im.convert('RGB'), float)
    d = ((a.reshape(-1, 1, 3) - PAL[None]) ** 2).sum(-1)
    return Image.fromarray(PAL[d.argmin(1)].reshape(a.shape).astype(np.uint8))


def cover(im: Image.Image, w: int, h: int) -> Image.Image:
    """Scale to fill w x h, then crop the middle."""
    iw, ih = im.size
    sc = max(w / iw, h / ih)
    nw, nh = round(iw * sc), round(ih * sc)
    im = im.resize((nw, nh), Image.BOX)
    l, t = (nw - w) // 2, (nh - h) // 2
    return im.crop((l, t, l + w, t + h))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    load = lambda f: Image.open(SRC / f).convert('RGB')
    # Title: the whole painting, logo and START button included.
    snap(load('01-title.jpg').resize((270, 480), Image.BOX)).save(OUT / 'title.png')
    intro = load('02-intro.jpg')
    # Intro, top panel: the living room and the TV, inside its comic-panel border.
    snap(intro.crop((15, 15, 741, 598)).resize((270, 217), Image.BOX)).save(OUT / 'intro-tv.png')
    # Intro, bottom panel: the parking lot, cropped to fill the screen.
    snap(cover(intro.crop((15, 742, 741, 1330)), 270, 480)).save(OUT / 'intro-lot.png')
    print('wrote', ', '.join(p.name for p in sorted(OUT.glob('*.png'))))


if __name__ == '__main__':
    main()
