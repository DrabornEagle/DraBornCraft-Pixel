"""Açılış ekranının logosu: launcher'daki voksel harflerden düz bir WebP üretir (game/public/art/logo.webp)."""
import os, re
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game'); s = open(os.path.join(R, 'src', 'launcher', 'logo.js'), encoding='utf8').read()
L = {m[0]: re.findall(r"'([01.]+)'", m[1]) for m in re.findall(r"([A-Z]): \[((?:'[01.]+'(?:, )?)+)\]", s)}
G = {k: [int(x, 16) for x in v.split(', ')] for k, v in re.findall(r"([abc]): \[((?:0x[0-9a-f]{6}(?:, )?)+)\]", s)}
rgb = lambda c: (c >> 16, c >> 8 & 255, c & 255); mul = lambda c, k: tuple(min(255, int(v * k)) for v in c)
U = 12; W, H = 62 * U, 31 * U; im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im); cells = []
def word(t, y, ramp, u, big=True):
    w = sum(len(L[c][0]) + 1 for c in t) - 1; x = (W / U / u - w) / 2
    for c in t:
        M = L[c]
        for r, row in enumerate(M):
            for q, v in enumerate(row):
                if v == '1': cells.append(((x + q) * u * U, y * U + r * u * U, u * U, rgb(ramp[min(len(ramp) - 1, r)])))
        x += len(M[0]) + 1
word('DRABORN', 1, G['a'], 1.14); word('CRAFT', 12.6, G['b'], 1.14)
F = dict(L); word('PIXEL', 24.2, G['c'], 1.05); D = 9
for x, y, u, c in cells: d.rectangle([x - 5, y - 5, x + u + 4, y + u + D + 4], fill=(9, 22, 28, 255))
for x, y, u, c in cells: d.rectangle([x, y + 3, x + u - 1, y + u + D - 1], fill=mul(c, .42) + (255,))
for x, y, u, c in cells: d.rectangle([x, y, x + u - 1, y + u - 1], fill=c + (255,)); d.rectangle([x, y, x + u - 1, y + 1.5], fill=mul(c, 1.16) + (255,)); d.rectangle([x, y, x + 1.5, y + u - 1], fill=mul(c, 1.1) + (255,)); d.rectangle([x + u - 2.5, y, x + u - 1, y + u - 1], fill=mul(c, .86) + (255,))
im = im.crop(im.getbbox()); im.save(os.path.join(R, 'public', 'art', 'logo.webp'), quality=92, method=6); print(im.size, os.path.getsize(os.path.join(R, 'public', 'art', 'logo.webp')))
