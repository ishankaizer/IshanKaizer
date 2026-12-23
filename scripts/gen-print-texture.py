"""Bakes the printed-paper surface that every section of the site shares.

    python3 scripts/gen-print-texture.py

Writes public/print/ink.webp: a seamless transparent tile that sits on top of a
flat colour and makes it look like cheap litho ink on rough paper. White flecks
are where the ink missed, dark ones where it pooled.
Needs numpy, scipy and Pillow.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

SIZE = 512
OUT = Path(__file__).resolve().parent.parent / "public" / "print" / "ink.webp"
rng = np.random.default_rng(7)


def noise(sigma, stretch=1.0):
    """Blurred noise that wraps at the edges, scaled to unit deviation."""
    n = gaussian_filter(rng.standard_normal((SIZE, SIZE)), (sigma, sigma * stretch), mode="wrap")
    return (n - n.mean()) / n.std()


mottle = noise(38) * 0.6 + noise(14) * 0.4
tooth = noise(1.0) * 0.75 + noise(2.4) * 0.45
fibre = noise(0.6, 9) * 0.5 + noise(0.6, 4) * 0.3

# Ink misses the high spots of the paper, and more of them where it ran thin.
missed = np.clip((tooth + mottle * 0.45 - 2.0) * 1.5, 0, 1)
pooled = np.clip((-tooth - mottle * 0.4 - 1.9) * 1.2, 0, 1)
shade = np.clip(0.035 + mottle * 0.022 + fibre * 0.018, 0, 0.12)

alpha = np.maximum(missed * 0.62, np.maximum(pooled * 0.3, shade))
light = missed * 0.62 >= np.maximum(pooled * 0.3, shade)
image = np.zeros((SIZE, SIZE, 4), np.uint8)
image[..., :3] = np.where(light[..., None], (255, 250, 240), (30, 20, 34))
image[..., 3] = (np.round(alpha * 24) / 24 * 255).astype(np.uint8)

OUT.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(image, "RGBA").save(OUT, quality=55, alpha_quality=70, method=6)
print(OUT, OUT.stat().st_size // 1024, "KB")
