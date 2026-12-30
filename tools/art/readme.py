"""README'deki hareketli SVG'ler. Yazılar yola çevrilir, böylece her cihazda aynı görünür."""
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); OUT = os.path.join(ROOT, 'docs/img'); F = os.path.join(ROOT, 'game/node_modules/@fontsource')
class Font:
    def __init__(s, name, w): s.f = [TTFont(f'{F}/{name}/files/{name}-{k}-{w}-normal.woff2') for k in ('latin', 'latin-ext')]
    def text(s, t, x, y, size, fill, anchor='start', extra=''):
        run, adv = [], 0
        for ch in t:
            f = next(f for f in s.f if ord(ch) in f.getBestCmap()); k = size / f['head'].unitsPerEm; g = f.getBestCmap()[ord(ch)]; run.append((f, g, adv, k)); adv += f['hmtx'][g][0] * k
        x -= adv / 2 if anchor == 'middle' else adv if anchor == 'end' else 0; d = ''
        for f, g, a, k in run: p = SVGPathPen(f.getGlyphSet(), lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); f.getGlyphSet()[g].draw(TransformPen(p, (k, 0, 0, -k, x + a, y))); d += p.getCommands()
        return f'<path fill="{fill}" {extra} d="{d}"/>'
J, B = Font('jersey-10', 400), Font('barlow-semi-condensed', 600)
C = {'d2': '#ffb648', 'iso': '#5fe3a1', 'd3': '#5cc8ff'}; RM = '@media(prefers-reduced-motion:reduce){*{animation:none!important}}'
def save(n, w, h, body, css='', title=''):
    os.makedirs(OUT, exist_ok=True); s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="{title}"><style>{css}{RM}</style>{body}</svg>'; open(f'{OUT}/{n}.svg', 'w').write(s); print(n, len(s) // 1024, 'KB')
def cube(x, y, r, c=('#ffd98a', '#5fe3a1', '#5cc8ff'), cls=''): return f'<g class="{cls}"><path fill="{c[0]}" d="M{x} {y-r}l{r} {r*.55}l{-r} {r*.55}l{-r} {-r*.55}z"/><path fill="{c[1]}" d="M{x-r} {y-r*.42}l{r*.96} {r*.53}v{r*.98}l{-r*.96} {-r*.53}z"/><path fill="{c[2]}" d="M{x+r} {y-r*.42}l{-r*.96} {r*.53}v{r*.98}l{r*.96} {-r*.53}z"/></g>'
def button(n, label, a, b, dark, icon):
    w, h = 330, 84; css = '.s{animation:s 3.4s steps(18) infinite}@keyframes s{0%,55%{transform:translateX(-90px)}100%{transform:translateX(360px)}}.i{animation:i 1.7s infinite}@keyframes i{0%,70%,100%{transform:none}35%{transform:translateY(-5px)}}'
    body = f'<rect width="{w}" height="{h}" fill="#0b2229"/><rect x="4" y="4" width="{w-8}" height="{h-8}" fill="{a}"/><rect x="4" y="4" width="{w-8}" height="6" fill="#fff" opacity=".45"/><rect x="4" y="{h-18}" width="{w-8}" height="14" fill="{b}"/><clipPath id="c"><rect x="4" y="4" width="{w-8}" height="{h-22}"/></clipPath><g clip-path="url(#c)"><path class="s" fill="#fff" opacity=".35" d="M0 90L40 0h26L26 90z"/></g><g class="i">{icon}</g>' + J.text(label, 86, 51, 38, dark)
    save(n, w, h, body, css, label)
button('oyna', 'Tarayıcıda oyna', '#ff9f3a', '#c4521a', '#2a1206', cube(48, 38, 20))
px = ['..1..1..', '...11...', '..1111..', '.1.11.1.', '.111111.', '........', '1.1111.1', '1.1111.1', '1.1111.1', '..1..1..']
button('apk', 'Android APK indir', '#5bbf66', '#2c7a48', '#07210f', ''.join(f'<rect x="{32+i*4}" y="{17+j*4}" width="4.2" height="4.2" fill="#07210f"/>' for j, r in enumerate(px) for i, c in enumerate(r) if c == '1'))
# üç renkli piksel şerit
n = 75; save('serit', 1200, 20, ''.join(f'<rect class="b" style="animation-delay:{i*.045:.2f}s" x="{i*16}" y="4" width="16.5" height="12" fill="{[C["d2"], C["iso"], C["d3"]][i*3//n]}"/>' for i in range(n)), '.b{animation:b 3.4s infinite}@keyframes b{0%,18%,100%{transform:none;opacity:.8}9%{transform:translateY(-4px);opacity:1}}', 'ayraç')
# güncelleme akışı
def box(x, y, w, t, sub, c): return f'<rect x="{x}" y="{y}" width="{w}" height="104" fill="#0b2229"/><rect x="{x+4}" y="{y+4}" width="{w-8}" height="96" fill="#17434c"/><rect x="{x+4}" y="{y+4}" width="{w-8}" height="7" fill="{c}"/>' + J.text(t, x + w / 2, y + 52, 33, '#ffe9bd', 'middle') + B.text(sub, x + w / 2, y + 80, 17, '#c9dfd8', 'middle')
def pipe(x1, y1, x2, y2, c, i): return f'<path d="M{x1} {y1}H{(x1+x2)/2}V{y2}H{x2}" fill="none" stroke="#2a5f69" stroke-width="6"/><path class="p" style="animation-delay:{i*.5}s" d="M{x1} {y1}H{(x1+x2)/2}V{y2}H{x2}" fill="none" stroke="{c}" stroke-width="6" stroke-dasharray="10 18"/>'
flow = '<rect width="1000" height="330" fill="#102f37"/>' + ''.join(f'<rect x="{x}" y="{y}" width="5" height="5" fill="#fff" opacity=".12"/>' for x, y in [(60, 40), (330, 290), (520, 30), (760, 300), (940, 40), (200, 300), (640, 160), (470, 296)])
flow += pipe(236, 165, 292, 165, C['d2'], 0) + pipe(502, 165, 558, 165, C['iso'], 1) + pipe(748, 165, 790, 86, C['d3'], 2) + pipe(748, 165, 790, 244, C['d3'], 2) + box(26, 113, 210, 'Kodu gönder', 'telefondan ya da PC’den', C['d2']) + box(292, 113, 210, 'GitHub Actions', 'test eder ve derler', C['iso']) + box(558, 113, 190, 'Yayın', 'özetiyle doğrulanır', C['d3']) + box(790, 34, 190, 'Android', 'launcher yamalar', '#ff8a6a') + box(790, 192, 190, 'Web', 'site eşitlenir', '#ff8a6a')
save('guncelleme', 1000, 330, flow, '.p{animation:p .8s linear infinite}@keyframes p{from{stroke-dashoffset:28}to{stroke-dashoffset:0}}', 'Kod gönderilir, GitHub Actions derler, yayın oluşur, Android ve web güncellenir')
# ekolayzır: ana motifin notaları
notes = [62, 69, 74, 74, 77, 76, 74, 72, 72, 74, 69, 69, 67, 69, 72, 67, 64, 62, 69, 74, 74, 79, 77, 74, 70, 77, 76, 74, 72, 70, 69, 73]; bars = ''
for i, m in enumerate(notes):
    h = (m - 58) * 5.2; c = [C['d2'], C['iso'], C['d3']][i * 3 // len(notes)]; bars += f'<g class="e" style="animation-delay:{-(i*.37)%1.6:.2f}s;transform-origin:0 128px">' + ''.join(f'<rect x="{26+i*29.7:.1f}" y="{128-k*10-8:.0f}" width="22" height="8" fill="{c}" opacity="{.45+.55*k*10/h:.2f}"/>' for k in range(int(h // 10) + 1)) + '</g>'
save('muzik', 1000, 150, f'<rect width="1000" height="150" fill="#102f37"/>{bars}<rect x="20" y="130" width="960" height="5" fill="#2a5f69"/>', '.e{animation:e 1.6s ease-in-out infinite alternate}@keyframes e{0%{transform:scaleY(.35)}40%{transform:scaleY(1)}70%{transform:scaleY(.6)}100%{transform:scaleY(.9)}}', 'Ana temanın notaları')
