#!/usr/bin/env python3
"""Generate the app icons in icons/ (original chat-bubble motif). Needs Pillow:  pip install pillow"""
import pathlib
from PIL import Image, ImageDraw
OUT = pathlib.Path(__file__).resolve().parent.parent / 'icons'
OUT.mkdir(exist_ok=True)
TEAL, DARK, WHITE = (0, 168, 132, 255), (32, 44, 51, 255), (255, 255, 255, 255)
S = 2048  # draw big, then shrink for smooth edges

def art(scale, rounded):
    """scale = how much of the canvas the bubble motif may use (maskable keeps it inside the safe zone)."""
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if rounded: d.rounded_rectangle((0, 0, S - 1, S - 1), radius=int(S * 0.22), fill=TEAL)
    else: d.rectangle((0, 0, S, S), fill=TEAL)
    w = S * scale; h = w * 0.68
    x0 = (S - w) / 2; y0 = (S - h) / 2 - S * 0.03 * scale
    d.rounded_rectangle((x0, y0, x0 + w, y0 + h), radius=h * 0.26, fill=WHITE)
    tx = x0 + w * 0.18  # tail, bottom-left
    d.polygon([(tx, y0 + h - 4), (tx + w * 0.16, y0 + h - 4), (tx - w * 0.04, y0 + h + h * 0.24)], fill=WHITE)
    # three message lines + small bar-chart accent (stats) inside the bubble
    lx, lw, lh = x0 + w * 0.12, w * 0.5, h * 0.09
    for i, f in enumerate((1.0, 0.78, 0.55)):
        y = y0 + h * 0.22 + i * h * 0.2
        d.rounded_rectangle((lx, y, lx + lw * f, y + lh), radius=lh / 2, fill=DARK if i == 0 else TEAL)
    bx = x0 + w * 0.70; base = y0 + h * 0.76
    for i, bh in enumerate((0.22, 0.36, 0.5)):
        d.rounded_rectangle((bx + i * w * 0.075, base - h * bh, bx + i * w * 0.075 + w * 0.05, base), radius=w * 0.012, fill=TEAL)
    return im

def save(im, size, name): im.resize((size, size), Image.LANCZOS).save(OUT / name, optimize=True)
def main():
    any_ = art(0.62, True)
    save(any_, 192, 'icon-192.png'); save(any_, 512, 'icon-512.png')
    save(art(0.50, False), 512, 'icon-maskable-512.png')      # full-bleed, motif inside the 80% safe zone
    flat = art(0.58, False).convert('RGB'); flat.resize((180, 180), Image.LANCZOS).save(OUT / 'apple-touch-icon.png', optimize=True)

if __name__ == '__main__':
    main()
