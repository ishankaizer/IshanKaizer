"""Builds the textures the 3D scenes use, from artwork that is already in the repo.

Run: python3 scripts/gen-3d-textures.py [person-mask.png]

Screens and box faces are lifted out of the project decks and squared up with a
perspective transform, so the 3D objects carry the real designs rather than
stand-ins. The optional mask (a greyscale cut-out of the person in
resources/originals/hero-fig-01.jpg, made with rembg's u2net_human_seg model) splits the hero
photo into two layers so the 3D print has depth.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

PUB = Path(__file__).resolve().parent.parent / 'public'
OUT = PUB / '3d'


def lift(src, corners, size, out, quality=84):
    """Square up the quad `corners` (TL, TR, BR, BL in source pixels)."""
    w, h = size
    dst = [(0, 0), (w, 0), (w, h), (0, h)]
    rows, rhs = [], []
    for (x, y), (u, v) in zip(dst, corners):
        rows.append([x, y, 1, 0, 0, 0, -u * x, -u * y])
        rows.append([0, 0, 0, x, y, 1, -v * x, -v * y])
        rhs += [u, v]
    coeffs = np.linalg.solve(np.array(rows, float), np.array(rhs, float))
    im = Image.open(PUB / src).convert('RGB')
    im.transform(size, Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BICUBIC).save(
        OUT / out, quality=quality, method=6
    )


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def scaled(points, k):
    return [(x * k, y * k) for x, y in points]


def screens():
    p = 'projects/park-it/slides/'
    lift(p + '07.webp', rect(667, 1429, 980, 2108), (472, 1024), 'park-it-map.webp')
    lift(p + '07.webp', rect(1058, 1431, 1372, 2110), (472, 1024), 'park-it-route.webp')
    k = 1500 / 900
    lift(
        p + '09.webp',
        [(x * k, y * k + 1496) for x, y in rect(299, 330, 488, 740)],
        (472, 1024),
        'park-it-booked.webp',
    )
    lift('projects/soul-ai/slides/34.webp', rect(608, 1137, 941, 1799), (512, 1018), 'soul-ai-screen.webp')
    k = 1500 / 1300
    lift(
        'projects/materia/slides/08.webp',
        scaled([(965, 126), (1226, 131), (1221, 653), (958, 643)], k),
        (512, 1024),
        'materia-search.webp',
    )


def box():
    k = 1500 / 1200
    src = 'projects/miscellaneous/slides/05.webp'
    lift(src, scaled([(515, 440), (988, 329), (971, 814), (520, 946)], k), (640, 640), 'box-front.webp')
    lift(src, scaled([(254, 259), (511, 437), (516, 945), (270, 733)], k), (640, 640), 'box-side.webp')
    lift(src, scaled([(256, 257), (702, 167), (986, 326), (515, 434)], k), (640, 640), 'box-top.webp')


def hero(mask_path):
    w, h = 900, 1183
    photo = Image.open(PUB.parent / 'resources/originals/hero-fig-01.jpg').convert('RGB').resize((w, h), Image.Resampling.LANCZOS)
    mask = Image.open(mask_path).convert('L').resize((w, h), Image.Resampling.LANCZOS)
    # A friend's arm rests on his shoulder: it belongs to the background layer.
    k = w / 700
    ImageDraw.Draw(mask).polygon(
        scaled([(401, 470), (388, 540), (366, 585), (346, 606), (349, 624), (437, 674), (528, 838), (700, 838), (700, 470)], k),
        fill=0,
    )
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    person = photo.copy()
    person.putalpha(mask)
    person.save(OUT / 'hero-person.webp', quality=86, method=6)
    # Behind him, smear the surrounding room inwards so the parallax gap never
    # shows a second copy of his outline.
    hole = mask.point(lambda v: 255 if v > 8 else 0).filter(ImageFilter.MaxFilter(15))
    keep = ImageChops.invert(hole)
    fill = photo
    for radius in (90, 40, 18):
        num = Image.composite(photo, Image.new('RGB', (w, h)), keep).filter(ImageFilter.GaussianBlur(radius))
        den = np.asarray(keep.filter(ImageFilter.GaussianBlur(radius)), np.float32)[..., None] / 255
        est = np.clip(np.asarray(num, np.float32) / np.maximum(den, 0.02), 0, 255).astype(np.uint8)
        trust = Image.fromarray((np.clip(den[..., 0] * 6, 0, 1) * 255).astype(np.uint8))
        fill = Image.composite(Image.fromarray(est), fill if radius != 90 else Image.fromarray(est), trust)
    Image.composite(photo, fill, keep).save(OUT / 'hero-room.webp', quality=80, method=6)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    screens()
    box()
    if len(sys.argv) > 1:
        hero(sys.argv[1])
