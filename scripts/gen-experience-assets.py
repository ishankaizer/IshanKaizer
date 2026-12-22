"""Bakes the receipt's paper: a till roll that has been folded up in a pocket.

Run: python3 scripts/gen-experience-assets.py   (needs numpy, scipy, Pillow)

A height field of folds, crinkles and fibre is lit once from the top left, so
the page only has to show pictures. Everything wraps vertically, because the
receipt grows when a line is opened.

  paper.webp   the lit sheet
  wear.webp    bare paper to lay over the print, where the folds have worn it off
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

OUT = Path(__file__).resolve().parent.parent / 'public/experience'
W, H = 1280, 3200
PAPER = np.array([240, 237, 229], np.float32)
rng = np.random.default_rng(11)


def noise(sy, sx, seed):
    """Smooth noise, one standard deviation tall, that wraps top to bottom."""
    n = np.random.default_rng(seed).standard_normal((H, W)).astype(np.float32)
    n = gaussian_filter(n, (sy, sx), mode=('wrap', 'reflect'))
    return n / n.std()


# Folds wander a little, the way paper does.
wob = noise(60, 60, 1) * 2.2 + noise(9, 9, 2) * 0.5
height = np.zeros((H, W), np.float32)
worn = np.zeros((H, W), np.float32)


def crease(cx, cy, angle, length, depth, width, wear):
    """A ridge (or valley) with a sharp spine and slopes that ease out."""
    c, s = np.cos(angle), np.sin(angle)
    reach = int(min(H / 2, abs(s) * length * 0.63 + width * 6 + 40))
    dy = np.arange(-reach, reach, dtype=np.float32)[:, None]
    rows = (int(cy) + np.arange(-reach, reach)) % H
    dx = np.arange(W, dtype=np.float32)[None, :] - cx
    along = dx * c + dy * s
    off = -dx * s + dy * c + wob[rows]
    ends = np.clip(1.25 - np.abs(along) / (length / 2), 0, 1) ** 0.8
    height[rows] += depth * ends * np.exp(-np.abs(off) / width)
    worn[rows] += wear * ends * np.exp(-((off / 1.7) ** 2))


# Folded in four, then once down the middle.
for i, y in enumerate((380, 1190, 1985, 2790)):
    crease(W / 2, y, rng.normal(0, 0.006), W * 2.4, (1 if i % 2 else -1) * 15, 62, 0.95)
for y, d in ((790, 9), (2390, -8)):
    crease(W * 0.52, y, np.pi / 2 + 0.012, 1500, d, 48, 0.55)
# Crinkles: thicker near the folds and the edges, where a hand would have been.
for _ in range(150):
    near = rng.random() < 0.55
    y = rng.choice((380, 1190, 1985, 2790)) + rng.normal(0, 85) if near else rng.uniform(0, H)
    x = rng.uniform(0, W) if rng.random() < 0.55 else rng.choice((0, W)) + rng.normal(0, 130)
    crease(x, y % H, rng.uniform(0, np.pi), rng.uniform(70, 420), rng.choice((-1, 1)) * rng.uniform(1.2, 4.6), rng.uniform(9, 26), rng.uniform(0, 0.35))

height = gaussian_filter(height, 0.9, mode=('wrap', 'reflect'))
height += noise(230, 420, 3) * 9 + noise(40, 55, 4) * 0.75
gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / 2
gx = np.gradient(height, axis=1)
slope = gx * 0.62 + gy * 0.78
shade = np.tanh(slope * 0.95) * 0.23
# Valleys keep a little less light than ridges.
shade += np.clip((height - gaussian_filter(height, 26, mode=('wrap', 'reflect'))) * 0.011, -0.085, 0.035)

fibre = noise(0.5, 1.5, 5) * 0.6 + noise(1.6, 0.6, 6) * 0.4 + noise(4, 4, 7) * 0.35
shade += fibre * 0.017
tone = noise(150, 180, 8)[..., None] * np.array([0.4, 0.0, -1.1], np.float32)

lit = PAPER * (1 + shade[..., None]) + tone
Image.fromarray(np.clip(lit, 0, 255).astype(np.uint8)).save(OUT / 'paper.webp', quality=80, method=6)

# Print flakes off along the folds, and in specks everywhere else.
flake = noise(0.8, 0.8, 9)
alpha = np.clip(worn, 0, 1) * np.clip(0.62 + flake * 0.42, 0, 1)
alpha = np.maximum(alpha, np.clip(noise(1.0, 1.0, 10) - 2.35, 0, 1) * 0.8)
half = Image.fromarray((np.clip(alpha, 0, 0.92) * 255).astype(np.uint8)).resize((W * 3 // 4, H * 3 // 4), Image.Resampling.LANCZOS)
wear = Image.merge('RGBA', [Image.new('L', half.size, int(v)) for v in PAPER] + [half])
wear.save(OUT / 'wear.webp', quality=40, alpha_quality=55, method=6)
for f in ('paper.webp', 'wear.webp'):
    print(f, (OUT / f).stat().st_size // 1024, 'KB')
