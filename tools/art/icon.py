"""Uygulama simgesi: çatlamış üç yüzlü prizma. Tüm boyutları tek 48 piksellik çizimden üretir."""
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); N = 48
def mix(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def hx(s): return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
def rnd(x, y, s=0): return ((x * 374761393 ^ y * 668265263 ^ s * 1274126177) * 1103515245 >> 7 & 1023) / 1023
def prism(im, cx, cy, R):
    H = R; line = hx('0a1a1f'); px = im.load(); face = {}
    for y in range(N):
        for x in range(N):
            u, v = x + .5 - cx, y + .5 - cy
            top = abs(u) / R + abs(v + H * .5) / (R * .5)
            if top <= 1: face[x, y] = ('t', 1 - top, (v + H) / R)
            elif abs(u) <= R and v + H * .5 >= -abs(u) * .5 + R * .5 - .01 and v <= H - abs(u) * .5 + .01:
                face[x, y] = ('l' if u < 0 else 'r', min(1 - abs(u) / R, 1), (v + abs(u) * .5) / H)
    C = {'t': ('fff0b8', 'ffc552', 'ff9232'), 'l': ('b6ffd0', '5fe3a1', '1f8c7c'), 'r': ('b8ecff', '4bb4e8', '22619f')}
    crack = set()
    x, y = cx - 1, cy - H * .52
    for i in range(60):
        crack.add((int(x), int(y))); y += .62; x += [-.7, .9, -.35, 1.1, -.9, .2][i // 4 % 6] * .62
        if y > cy + H * .62: break
    for (x, y), (f, e, d) in face.items():
        a, b, c = map(hx, C[f]); t = max(0, min(1, d)); col = mix(a, b, min(1, t * 2.2)) if t < .45 else mix(b, c, (t - .45) / .55)
        col = mix(col, (255, 255, 255) if rnd(x, y) > .5 else line, .05 + .05 * rnd(x, y, 2))
        if (x, y) in crack: col = hx('fffdf0')
        elif (x + 1, y) in crack or (x - 1, y) in crack: col = mix(col, line, .55)
        px[x, y] = col + (255,)
    for x, y in list(face):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in face and 0 <= q[0] < N and 0 <= q[1] < N: px[q] = line + (255,)
    for x, y in face:  # yüzlerin kenar ışığı
        f = face[x, y][0]
        if (x, y - 1) not in face or (f != 't' and face.get((x, y - 1), ('',))[0] == 't'): px[x, y] = mix(px[x, y][:3], (255, 255, 255), .6) + (255,)
def ground(im):
    px = im.load()
    for y in range(N):
        for x in range(N):
            t = y / N; c = mix(hx('2b7f86'), hx('123640'), t); hill = 34 + round(3 * ((x * 7 // 9) % 5 - 2) * .5 + 2.2 * (((x // 5) * 37 % 7) / 3 - 1))
            if y > hill: c = mix(hx('59b765'), hx('1c5a4a'), min(1, (y - hill) / 9))
            if y == hill: c = hx('a5ee8c')
            if y < 28 and rnd(x, y, 7) > .985: c = hx('fff0b8')
            px[x, y] = c + (255,)
def shards(im, S):
    px = im.load()
    for x, y, c in S:
        for dx, dy, k in ((0, 0, 0), (1, 0, .25), (0, 1, .25), (1, 1, .45), (0, -1, -.4)):
            px[x + dx, y + dy] = mix(hx(c), (255, 255, 255) if k < 0 else hx('0a1a1f'), abs(k)) + (255,)
S = [(7, 12, 'ffc552'), (39, 9, '5cc8ff'), (41, 30, '5fe3a1'), (5, 31, '5cc8ff'), (33, 5, 'ffc552')]
full = Image.new('RGBA', (N, N)); ground(full); prism(full, 24, 24.5, 15); shards(full, S)
fg = Image.new('RGBA', (N, N)); prism(fg, 24, 24, 10.5); shards(fg, [(11, 15, 'ffc552'), (35, 14, '5cc8ff'), (35, 31, '5fe3a1')])
bg = Image.new('RGBA', (N, N)); ground(bg)
def save(im, n, p):
    os.makedirs(os.path.dirname(p), exist_ok=True); k = -(-n // N); im.resize((N * k, N * k), 0).resize((n, n), Image.BOX if n < N * k else 0).save(p, optimize=True)
W = os.path.join(ROOT, 'game/public/icons')
for n in (32, 180, 192, 512): save(full, n, f'{W}/icon-{n}.png')
A = os.path.join(ROOT, 'android/app/src/main/res')
for d, n in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
    save(full, n, f'{A}/mipmap-{d}/ic_launcher.png'); save(fg, round(n * 2.25), f'{A}/mipmap-{d}/ic_fg.png'); save(bg, round(n * 2.25), f'{A}/mipmap-{d}/ic_bg.png')
