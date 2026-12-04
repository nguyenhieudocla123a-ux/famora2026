"""
Renders the dark theme's backdrop (src/assets/sky/spotlight.png): warm light falling from above the top of
the screen in soft rays, like a lamp over an ancestral altar, fading transparently into the app background.
Uses RGBA PNG (no JPEG 4:2:0 chroma banding) with subtle dithering so Android never shows gradient bands.

    python scripts/gen-spotlight.py      (from mobile/; needs numpy and Pillow)
"""
import os

import numpy as np
from PIL import Image, ImageFilter

W, H = 1080, 1400
LIGHT = np.array([1.00, 0.82, 0.56], np.float32)  # warm champagne-gold
OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "sky")
rng = np.random.default_rng(1204)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
sx, sy = W * 0.5, -H * 0.12  # the lamp, just above the screen
dx, dy = xx - sx, yy - sy
dist = np.hypot(dx, dy)
ang = np.arctan2(dx, dy)  # 0 = straight down

# wider, softer cone so edges fade smoothly before reaching screen sides
cone = np.exp(-(ang / 0.52) ** 2)

# rays: soft beams plus fine streaks, varying with angle
rays = np.zeros_like(ang)
for _ in range(16):
    a = rng.normal(0, 0.30)
    w = rng.uniform(0.02, 0.07)
    rays += rng.uniform(0.25, 1.0) * np.exp(-((ang - a) / w) ** 2)
streak_angles = np.linspace(-1.3, 1.3, 2400)
streaks = np.interp(ang, streak_angles, np.convolve(rng.random(2400), np.ones(15) / 15, mode="same"))
rays = rays / rays.max() * 0.50 + (streaks - 0.5) * 0.28 + 0.45

# smooth vertical and radial falloff, plus soft top glow
fall = np.clip(1 - (dist - H * 0.08) / (H * 0.82), 0, 1) ** 2.1
edge_fade = np.clip(1 - (np.abs(xx - W * 0.5) / (W * 0.5)) ** 2.4, 0, 1)
glow = np.exp(-((dist - H * 0.07) / (H * 0.18)) ** 2) * np.exp(-(ang / 0.95) ** 2)

alpha = (cone * fall * np.clip(rays, 0, None) * 0.52 + glow * 0.32) * edge_fade
alpha = np.asarray(
    Image.fromarray(np.clip(alpha * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4)),
    np.float32,
) / 255.0

# subtle dither on alpha to eliminate 8-bit banding on dark screens
alpha = np.clip(alpha + (rng.random(alpha.shape).astype(np.float32) - 0.5) / 255.0 * 1.5, 0, 1)
# zero out negligible alpha so edges are 100% clean
alpha[alpha < (0.5 / 255.0)] = 0.0

rgba = np.zeros((H, W, 4), dtype=np.uint8)
rgba[..., :3] = np.clip(LIGHT * 255, 0, 255).astype(np.uint8)
rgba[..., 3] = np.clip(alpha * 255, 0, 255).astype(np.uint8)

os.makedirs(OUT, exist_ok=True)
path = os.path.join(OUT, "spotlight.png")
Image.fromarray(rgba, mode="RGBA").save(path, optimize=True)
print("ok", os.path.getsize(path))
