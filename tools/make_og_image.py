#!/usr/bin/env python3
"""Generate docs/og-image.png (1200x630 link-preview image). Uses made-up text only. Needs Pillow."""
import pathlib, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
import make_icons  # reuses the app icon artwork

def font(names, size, bold=False):
    for n in names:
        for p in pathlib.Path('/usr/share/fonts').rglob(n):
            return ImageFont.truetype(str(p), size)
    return ImageFont.load_default()

W, H = 1200, 630
BG, HEAD, TEAL, TXT, SUB = (11, 20, 26), (32, 44, 51), (0, 168, 132), (233, 237, 239), (134, 150, 160)
im = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(im)
# faint chat-wallpaper dots
for y in range(0, H, 48):
    for x in range((y // 48 % 2) * 24, W, 48):
        d.ellipse((x, y, x + 4, y + 4), fill=(20, 32, 40))
d.rectangle((0, H - 14, W, H), fill=TEAL)

icon = make_icons.art(0.62, True).resize((250, 250), Image.LANCZOS)
shadow = Image.new('RGBA', icon.size, (0, 0, 0, 0))
shadow.putalpha(icon.split()[3].point(lambda a: a // 2))
shadow = shadow.filter(ImageFilter.GaussianBlur(14))
im.paste(shadow, (96, 196), shadow)
im.paste(icon, (88, 184), icon)

f_title = font(['DejaVuSans-Bold.ttf'], 78)
f_tag = font(['DejaVuSans.ttf'], 40)
f_small = font(['DejaVuSans.ttf'], 30)
x = 390
d.text((x, 196), 'Chat Export', font=f_title, fill=TXT)
d.text((x, 286), 'Viewer', font=f_title, fill=TXT)
d.text((x, 408), 'View WhatsApp chat exports offline.', font=f_tag, fill=TEAL)
d.text((x, 462), 'Nothing is uploaded.', font=f_tag, fill=TXT)
url = 'me-rk.github.io/chat-export-viewer'
tw = d.textlength(url, font=f_small)
d.rounded_rectangle((x, 530, x + tw + 36, 578), radius=24, fill=HEAD)
d.text((x + 18, 538), url, font=f_small, fill=SUB)
out = ROOT / 'docs' / 'og-image.png'
im.save(out, optimize=True)
print('wrote', out, out.stat().st_size, 'bytes')
