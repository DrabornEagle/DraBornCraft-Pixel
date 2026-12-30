"""Küçük bir besteleme motoru: akor, ezgi ve ritim satırlarını MIDI'ye, oradan FluidSynth ve numpy ile MP3'e çevirir."""
import os, random, subprocess, sys, tempfile, wave
import numpy as np
from mido import Message, MetaMessage, MidiFile, MidiTrack, bpm2tempo
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
SF2 = os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2')
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
QUAL = {'': (0, 4, 7), 'm': (0, 3, 7), 'dim': (0, 3, 6), 'aug': (0, 4, 8), 'sus4': (0, 5, 7), 'sus2': (0, 2, 7), '5': (0, 7, 12), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), 'add9': (0, 4, 7, 14), 'madd9': (0, 3, 7, 14), 'm6': (0, 3, 7, 9)}
# GM ses adları
I = dict(piano=0, epiano=4, celesta=8, glock=9, musicbox=10, vibes=11, marimba=12, xylo=13, bells=14, dulcimer=15, organ=19, reed=20, nylon=24, steel=25, overdrive=29, dist=30, bass=33, violin=40, viola=41, cello=42, contra=43, trem=44, pizz=45, harp=46, timp=47, strings=48, slow=49, synstr=50, choir=52, ooh=53, synvox=54, hit=55, trumpet=56, trombone=57, tuba=58, horn=60, brass=61, oboe=68, english=69, bassoon=70, clarinet=71, piccolo=72, flute=73, recorder=74, pan=75, shaku=77, ocarina=79, square=80, saw=81, pad=88, warm=89, poly=90, choirpad=91, bowed=92, metal=93, halo=94, sweep=95, crystal=98, atmos=99, goblin=101, echo=102, sitar=104, koto=107, shami=106, kalimba=108, shanai=111, taiko=116, tom=117, rev=119)
BUS = {'lead': 0.28, 'orch': 0.34, 'low': 0.14, 'perc': 0.2, 'far': 0.6, 'epic': 0.5}


def pc(s):
    v = PC[s[0]]
    for c in s[1:]:
        v += 1 if c == '#' else -1 if c == 'b' else 0
    return v


def note(s):
    i = 1
    while s[i] in '#b':
        i += 1
    return pc(s[:i]) + 12 * (int(s[i:]) + 1)


def chord(s):
    s, _, slash = s.partition('/')
    i = 2 if len(s) > 1 and s[1] in '#b' else 1
    r = pc(s[:i]) % 12
    return r, QUAL[s[i:]], (pc(slash) % 12 if slash else r)


class Track:
    def __init__(self, name, bpm, bar=4, seed=1):
        self.name, self.bpm, self.bar, self.t = name, bpm, bar, 0.0
        self.n = {}
        self.fx = []
        self.secs = []
        self.big = False
        self.r = random.Random(seed)
        self.tempo = [(0.0, bpm)]

    def add(self, bus, prog, t, d, p, v, pan=64, drum=False):
        self.n.setdefault(bus, []).append((t, d, int(p), v, prog, pan, drum))

    def sec(self, chords, cb=None):
        """Bölüm açar. chords: 'Dm Bb F C', cb: akor başına vuruş"""
        return Sec(self, [chord(c) for c in chords.split()], cb or self.bar)

    def set_tempo(self, bpm):
        self.tempo.append((self.t, bpm))

    def sec_at(self, b):
        s, lt, lb = 0.0, 0.0, self.tempo[0][1]
        for t, q in self.tempo:
            if t >= b:
                break
            s += (t - lt) * 60 / lb
            lt, lb = t, q
        return s + (b - lt) * 60 / lb


class Sec:
    def __init__(self, tr, ch, cb):
        self.T, self.ch, self.cb, self.t0 = tr, ch, cb, tr.t
        self.len = len(ch) * cb
        tr.t += self.len
        tr.secs.append(self)

    def pad(self, prog, v=62, lo=48, hi=72, bus='orch', n=3, pan=64, swell=0, dbl=False, hold=1.0):
        prev = None
        for k, (r, q, _) in enumerate(self.ch):
            pool = [m for m in range(lo, hi + 1) if (m - r) % 12 in {x % 12 for x in q}]
            if prev is None:
                c = lo + (hi - lo) / 2
                pick = sorted(sorted(pool, key=lambda m: abs(m - c))[:n])
            else:
                pick, left = [], pool[:]
                for p in prev:
                    if left:
                        b = min(left, key=lambda m: abs(m - p))
                        pick.append(b)
                        left.remove(b)
                pick.sort()
            prev = pick
            vv = v + (swell * k / max(1, len(self.ch) - 1))
            for j, p in enumerate(pick):
                self.T.add(bus, prog, self.t0 + k * self.cb, self.cb * hold * 1.03, p, vv, pan + (j - 1) * 9)
                if dbl:
                    self.T.add(bus, prog, self.t0 + k * self.cb, self.cb * hold * 1.03, p + 12, vv - 10, pan - (j - 1) * 9)
        return self

    def ost(self, prog, pat, step=0.5, v=66, base=48, bus='orch', acc=None, gate=0.85, pan=64, swell=0):
        """Akor içi dizi: '0 1 2 3' akor sesleri, '.' sus"""
        P = pat.split()
        n = int(round(self.cb / step))
        tot = n * len(self.ch)
        i = 0
        for k, (r, q, _) in enumerate(self.ch):
            root = base + (r - base) % 12
            for s in range(n):
                x = P[i % len(P)] if len(P) > n else P[s % len(P)]
                i += 1
                if x == '.':
                    continue
                oc, d = divmod(int(x), len(q))
                a = acc[s % len(acc)] if acc else (8 if s % 4 == 0 else 0)
                self.T.add(bus, prog, self.t0 + k * self.cb + s * step, step * gate, root + q[d] + 12 * oc, v + a + swell * i / tot, pan)
        return self

    def bass(self, prog, pat='0:0:1', v=78, base=28, bus='low', pan=64):
        """pat: 'vuruş:aralık:süre …' akor başına"""
        P = [tuple(map(float, x.split(':'))) for x in pat.split()]
        for k, (_, _, b) in enumerate(self.ch):
            root = base + (b - base) % 12
            for t, iv, d in P:
                if t < self.cb:
                    self.T.add(bus, prog, self.t0 + k * self.cb + t, min(d, self.cb - t) * 0.97, root + iv, v + (6 if t == 0 else 0), pan)
        return self

    def mel(self, prog, s, v=84, tr=0, bus='lead', at=0, pan=64, leg=1.02, harm=0):
        """Ezgi: 'D4:1 A4:.5 -:1'. harm: altına o anki akorun en yakın sesini ekler"""
        t = self.t0 + at
        for x in s.replace('|', ' ').split():
            nm, d = x.split(':')
            d = float(d)
            if nm != '-':
                p = note(nm) + tr
                self.T.add(bus, prog, t, d * leg, p, v + (4 if (t - self.t0) % self.T.bar == 0 else 0), pan)
                if harm:
                    r, q0, _ = self.ch[min(len(self.ch) - 1, max(0, int((t - self.t0 + 1e-6) // self.cb)))]
                    S = {(r + z) % 12 for z in q0}
                    q = p - 3
                    while q % 12 not in S:
                        q -= 1
                    self.T.add(bus, prog, t, d * leg, q, v - 14, pan + 12)
            t += d
        return self

    def dr(self, grid, step=0.25, v=88, bus='perc', loops=None):
        """Vurmalılar: {'T': 'X..x..x.'} X güçlü, x orta, o hafif"""
        GM = {'B': 36, 'S': 38, 'c': 49, 'C': 52, 'r': 51, 'h': 42, 'H': 46, 's': 82, 'm': 70, 'w': 76, 'W': 77, 'b': 60, 'g': 61, 'k': 63, 'K': 64, 'f': 43, 'F': 47, 'j': 54, 'i': 81, 'a': 56, 'l': 53, 'e': 75}
        for key, pat in grid.items():
            pat = pat.replace(' ', '')
            total = int(round(self.len / step))
            for i in range(total):
                ch = pat[i % len(pat)]
                if ch == '.':
                    continue
                vv = v + {'X': 16, 'x': 0, 'o': -26}[ch]
                t = self.t0 + i * step
                if key == 'T':
                    self.T.add(bus, I['taiko'], t, 1.2, 38, vv + 6, 58)
                elif key == 't':
                    self.T.add(bus, I['taiko'], t, 0.8, 50, vv, 74)
                elif key == 'M':
                    self.T.add(bus, I['tom'], t, 0.8, 41, vv, 50)
                elif key == 'P':
                    r = self.ch[min(len(self.ch) - 1, int(i * step // self.cb))][0]
                    self.T.add(bus, I['timp'], t, 1.4, 36 + r if r < 9 else 24 + r, vv, 64)
                else:
                    self.T.add(bus, 0, t, 0.4, GM[key], vv, 64, True)
        return self

    def roll(self, beats=2, v0=30, v1=100, key='S', step=0.125):
        """Bölüm sonuna yükselen dolgu"""
        n = int(beats / step)
        for i in range(n):
            v = v0 + (v1 - v0) * i / n
            t = self.t0 + self.len - beats + i * step
            if key == 'P':
                r = self.ch[-1][0]
                self.T.add('perc', I['timp'], t, 0.3, 36 + r if r < 9 else 24 + r, v)
            elif key == 'T':
                self.T.add('perc', I['taiko'], t, 0.5, 44, v)
            else:
                self.T.add('perc', 0, t, 0.2, 38, v, 64, True)
        return self

    def boom(self, *beats, g=1.0):
        for b in beats:
            self.T.fx.append(('boom', self.t0 + b, g))
        return self

    def rise(self, beats=4, g=1.0):
        self.T.fx.append(('rise', self.t0 + self.len - beats, g, beats))
        return self

    def wind(self, g=0.5, f=500):
        self.T.fx.append(('wind', self.t0, g, self.len, f))
        return self

    def epic(self, lv=2):
        """Destan katmanı: 1 pes koro ve bakır patlaması, 2 dolu koro ve kornolar, 3 final"""
        n = len(self.ch)
        for k, (r, q, b) in enumerate(self.ch):
            t = self.t0 + k * self.cb
            if k % (4 if lv < 3 else 2) == 0:
                self.T.fx.append(('braam', t, (0.55, 0.7, 0.9)[lv - 1], 24 + (b - 24) % 12, min(self.cb, 4) if lv < 3 else self.cb))
            lo = 43 + (r - 43) % 12
            tones = [lo, lo + (q[2] % 12)] if lv == 1 else [lo, lo + q[1] % 12 + 12, lo + (q[2] % 12), lo + 12]
            if lv == 3:
                tones.append(lo + 24)
            self.T.fx.append(('vox', t, (0.5, 0.62, 0.85)[lv - 1], self.cb, tones, lv > 1))
            for p in tones[:3]:
                self.T.add('epic', I['choir'], t, self.cb * 1.03, p, 58 + lv * 9, 64)
            if lv > 1:
                for p, pan in ((lo, 44), (lo + q[2] % 12, 84)):
                    self.T.add('epic', I['horn'], t, self.cb * 0.98, p, 70 + lv * 6, pan)
                self.T.add('epic', I['trem'], t, self.cb * 1.02, lo + 24 + q[1] % 12, 50 + lv * 6 + 10 * k / n, 30)
        return self

    def heart(self, every=2, g=0.8):
        for i in range(int(self.len / every)):
            self.T.fx.append(('boom', self.t0 + i * every, g))
            self.T.fx.append(('boom', self.t0 + i * every + 0.42, g * 0.6))
        return self


DRUMS = (I['taiko'], I['tom'])


def finale(T, lift=3):
    """Boss parçasını destana çevirir: katmanları ekler, kapanıştan önce son doruğu daha yüksek tondan bir kez daha çalar."""
    T.big = True
    S = T.secs
    full = [s for s in S[1:-1] if any(s.t0 - .01 <= n[0] < s.t0 + s.len - .01 for n in T.n.get('lead', []) if n[4] == I['brass'])]
    last, out = full[-1], S[-1]
    bridge = last.cb * 2
    add, at = bridge + last.len, out.t0
    src = [(b, n) for b, l in T.n.items() for n in l if last.t0 - .05 <= n[0] < last.t0 + last.len - .05]
    fx = [f for f in T.fx if last.t0 - .01 <= f[1] < last.t0 + last.len - .01]
    for b in T.n:
        T.n[b] = [(n[0] + add, *n[1:]) if n[0] >= at - .05 else n for n in T.n[b]]
    T.fx = [(f[0], f[1] + add, *f[2:]) if f[1] >= at - .01 else f for f in T.fx]
    T.tempo = [(t + add, q) if t >= at and t > 0 else (t, q) for t, q in T.tempo]
    out.t0 += add
    T.t += add
    end = T.t
    r = (last.ch[0][0] + lift + 7) % 12
    T.t = at
    br = Sec(T, [(r, QUAL['sus4'], r), (r, QUAL[''], r)], last.cb)
    br.pad(I['trem'], 60, 50, 76, swell=34).pad(I['choir'], 70, 55, 77, 'far', swell=20).bass(I['contra'], '0:0:9', 84).roll(bridge * .9, 18, 116, 'P').roll(last.cb, 24, 112, 'S').rise(bridge, 1.5).boom(0)
    top = Sec(T, [((c + lift) % 12, q, (b + lift) % 12) for c, q, b in last.ch], last.cb)
    d = top.t0 - last.t0
    for b, (t, dur, p, v, prog, pan, drum) in src:
        if not drum and prog not in DRUMS:
            p += lift
            if p > 98:
                p -= 12
        T.n[b].append((t + d, dur, p, v + 3, prog, pan, drum))
    T.fx += [(f[0], f[1] + d, *f[2:]) for f in fx]
    T.t = end
    S[0].epic(1)
    for s in full:
        s.epic(2)
    top.epic(3)
    out.epic(1)


def midi(tr, notes, path):
    mf = MidiFile(ticks_per_beat=480)
    main = MidiTrack()
    mf.tracks.append(main)
    ev = [(int(t * 480), 0, MetaMessage('set_tempo', tempo=bpm2tempo(b))) for t, b in tr.tempo]
    chans, free = {}, [c for c in range(16) if c != 9]
    r = random.Random(len(notes))
    for t, d, p, v, prog, pan, drum in notes:
        if drum:
            c = 9
        else:
            k = (prog, round(pan / 10))
            if k not in chans:
                if free:
                    chans[k] = free.pop(0)
                    ev += [(0, 1, Message('program_change', channel=chans[k], program=prog)), (0, 1, Message('control_change', channel=chans[k], control=10, value=max(4, min(123, pan)))), (0, 1, Message('control_change', channel=chans[k], control=91, value=0)), (0, 1, Message('control_change', channel=chans[k], control=93, value=0))]
                else:
                    chans[k] = next(x for q, x in chans.items() if q[0] == prog) if any(q[0] == prog for q in chans) else min(chans.values())
            c = chans[k]
        a = max(0, int((t + r.uniform(-0.012, 0.014)) * 480))
        vv = max(1, min(127, int(v + r.uniform(-5, 5))))
        p = max(0, min(127, p))
        ev += [(a, 3, Message('note_on', channel=c, note=p, velocity=vv)), (a + max(20, int(d * 480)), 2, Message('note_off', channel=c, note=p, velocity=0))]
    ev.sort(key=lambda x: (x[0], x[1]))
    last = 0
    for t, _, m in ev:
        main.append(m.copy(time=t - last))
        last = t
    mf.save(path)


def render(tr, notes, n):
    with tempfile.TemporaryDirectory() as d:
        midi(tr, notes, d + '/a.mid')
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.55', '-r', str(SR), '-R', '0', '-C', '0', '-F', d + '/a.wav', SF2, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        with wave.open(d + '/a.wav') as w:
            a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768
    o = np.zeros((n, 2), np.float32)
    m = min(n, len(a))
    o[:m] = a[:m]
    return o


def ir(sec=2.6, dark=5200, seed=3):
    g = np.random.default_rng(seed)
    n = int(sec * SR)
    t = np.arange(n) / SR
    x = g.standard_normal((n, 2)) * np.exp(-t * 6.9 / sec)[:, None]
    x[: int(0.018 * SR)] *= 0.05
    x = sosfilt(butter(2, [180, dark], 'band', fs=SR, output='sos'), x, axis=0)
    return (x / np.sqrt((x ** 2).sum(0))).astype(np.float32)


def eq(x, lo=None, hi=None):
    if lo:
        x = sosfilt(butter(2, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi:
        x = sosfilt(butter(2, hi, 'low', fs=SR, output='sos'), x, axis=0)
    return x


def braam(m, sec, seed=0):
    """Derin bakır patlaması: açılıp kapanan harmonikler"""
    n = int((sec + 1.1) * SR)
    t = np.arange(n) / SR
    g = np.random.default_rng(seed)
    fc = 160 + 1500 * np.minimum(1, t / 0.16) * np.exp(-t * 1.5 / max(.8, sec)) 
    e = np.minimum(1, t / 0.05) * np.where(t < sec, 1, np.exp(-(t - sec) * 5)) * np.exp(-t * .45)
    o = np.zeros((n, 2))
    f0 = 440 * 2 ** ((m - 69) / 12)
    for f, a, side in ((f0, 1, 0), (f0 * 1.004, .8, 1), (f0 * 2 * .997, .7, 0), (f0 * 2 * 1.003, .7, 1), (f0 * 2.997, .4, 0), (f0 * 4.01, .35, 1)):
        ph = g.uniform(0, 6)
        for k in range(1, int(2600 / f) + 1):
            o[:, side] += a / k * np.exp(-k * f / fc) * np.sin(2 * np.pi * k * f * t + ph * k)
    o = o + o[:, ::-1] * .45
    return np.tanh(o * 1.3) * e[:, None] * .24


def vox(ps, sec, bright, seed=0):
    """Çok sesli insan korosu: her sese dört şarkıcı, titreşim ve ünlü rezonansları"""
    n = int((sec + .5) * SR)
    t = np.arange(n) / SR
    g = np.random.default_rng(seed)
    F = ((720, 130, 1), (1180, 170, .6), (2650, 260, .32), (3350, 320, .2)) if bright else ((430, 110, 1), (820, 150, .5), (2500, 260, .14))
    o = np.zeros((n, 2))
    for p in ps:
        for v in range(4):
            f = 440 * 2 ** ((p - 69) / 12) * 2 ** (g.normal(0, 7) / 1200)
            vib = .0065 * np.sin(2 * np.pi * g.uniform(4.7, 5.9) * t + g.uniform(0, 6)) * np.minimum(1, t / .5)
            ph = 2 * np.pi * np.cumsum(f * (1 + vib)) / SR
            y = np.zeros(n)
            for k in range(1, int(4200 / f) + 1):
                a = sum(w / (1 + ((k * f - c) / b) ** 2) for c, b, w in F) + .03
                y += a / k ** .35 * np.sin(k * ph + g.uniform(0, 6))
            d = g.uniform(0, .05)
            y *= np.clip((t - d) / .13, 0, 1) * np.where(t < sec, 1, np.exp(-(t - sec) * 9))
            w = g.uniform(.15, .85)
            o[:, 0] += y * (1 - w)
            o[:, 1] += y * w
    return o * .12 / len(ps) ** .5


def warband(g):
    """Beş davulcunun aynı anda vurduğu büyük davul"""
    n = int(1.5 * SR)
    t = np.arange(n) / SR
    o = np.zeros((n, 2))
    for _ in range(5):
        d, f, w = int(g.uniform(0, .016) * SR), g.uniform(50, 66), g.uniform(.1, .9)
        y = np.sin(2 * np.pi * (f * t + f * 1.1 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * g.uniform(4.5, 6.5))
        y += .35 * np.sin(2 * np.pi * f * 1.59 * t) * np.exp(-t * 11) + eq(g.standard_normal(n), 300, 2600) * np.exp(-t * 55) * .7
        y = np.concatenate([np.zeros(d), y[:n - d]])
        o[:, 0] += y * (1 - w)
        o[:, 1] += y * w
    return np.tanh(o * .8) * .34


def export(tr, out, gains=None, rev=2.6, tail=2.2, kbps=112, loud=-15.0):
    gains = gains or {}
    if tr.big:
        gains = {b: gains.get(b, 1) * k for b, k in {'lead': 1.3, 'orch': 1.35, 'low': 1, 'perc': .78, 'far': 1.1, 'epic': 1}.items()}
    dur = tr.sec_at(tr.t) + tail
    n = int(dur * SR)
    mix = np.zeros((n, 2), np.float32)
    wet = np.zeros((n, 2), np.float32)
    for bus, notes in tr.n.items():
        a = render(tr, notes, n) * gains.get(bus, 1.0)
        a = eq(a, *{'lead': (160, None), 'orch': (110, None), 'low': (28, 3800), 'perc': (30, None), 'far': (220, 7000), 'epic': (90, 9500)}[bus])
        mix += a
        wet += a * BUS[bus]
    g = np.random.default_rng(5)
    for f in tr.fx:
        i = int(tr.sec_at(f[1]) * SR)
        if f[0] == 'boom':
            t = np.arange(int(1.5 * SR)) / SR
            s = np.sin(2 * np.pi * (34 * t + 46 * (1 - np.exp(-t * 16)) / 16)) * np.exp(-t * 3.4) * 0.5
            s += eq(g.standard_normal(len(t)), 60, 900) * np.exp(-t * 26) * 0.35
            y = np.stack([s, s], 1) * f[2]
        elif f[0] == 'rise':
            L = int((tr.sec_at(f[1] + f[3]) - tr.sec_at(f[1])) * SR)
            t = np.linspace(0, 1, L)
            s = g.standard_normal((L, 2))
            y = (eq(s, 900, 8500) * (t ** 3)[:, None] * 0.1 + eq(s, 250, 1200) * (t ** 2)[:, None] * 0.07) * f[2]
        elif f[0] in ('braam', 'vox'):
            q = tr.sec_at(f[1] + (f[4] if f[0] == 'braam' else f[3])) - tr.sec_at(f[1])
            y = (braam(f[3], q, i) if f[0] == 'braam' else vox(f[4], q, f[5], i)) * f[2]
            wet[i:i + len(y)] += y[:max(0, n - i)] * (.25 if f[0] == 'braam' else .55)
        else:
            L = int((tr.sec_at(f[1] + f[3]) - tr.sec_at(f[1])) * SR)
            t = np.arange(L) / SR
            s = eq(g.standard_normal((L, 2)), f[4] * 0.5, f[4] * 2)
            e = np.minimum(1, np.minimum(t, t[::-1]) / 3)
            y = s * ((0.55 + 0.45 * np.sin(t * 0.7) * np.sin(t * 0.23 + 1)) * e)[:, None] * 0.07 * f[2]
        m = min(len(y), n - i)
        if m > 0:
            mix[i:i + m] += y[:m]
            wet[i:i + m] += y[:m] * 0.2
    if tr.big:
        shots = [warband(g) for _ in range(3)]
        for j, nt in enumerate(x for x in tr.n.get('perc', []) if x[4] == I['taiko'] and not x[6] and x[3] >= 100):
            y = shots[j % 3] * min(1.2, (nt[3] - 88) / 20)
            i = int(tr.sec_at(nt[0]) * SR)
            m = min(len(y), n - i)
            if m > 0:
                mix[i:i + m] += y[:m]
                wet[i:i + m] += y[:m] * .3
    R = ir(rev)
    w = np.stack([fftconvolve(wet[:, c], R[:, c])[:n] for c in (0, 1)], 1) * 2.4
    x = mix + w
    x = eq(x, 26)
    if tr.big:
        side = eq((x[:, :1] - x[:, 1:]) * .5, 220)
        x = x + np.concatenate([side, -side], 1) * .08 + eq(x, 4200) * .8
    rms = np.sqrt((x ** 2).reshape(-1).mean()) + 1e-9
    x = x * (10 ** (loud / 20) / rms)
    # yumuşak sınırlayıcı
    p = np.abs(x).max(1)
    win = int(0.012 * SR)
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    env = uniform_filter1d(maximum_filter1d(p, win * 2), win * 3)
    x = x * np.minimum(1, 0.82 / np.maximum(env, 1e-6))[:, None]
    x = np.tanh(x * 1.12) / np.tanh(1.12)
    k = int(0.02 * SR)
    x[:k] *= np.linspace(0, 1, k)[:, None]
    f = int(1.2 * SR)
    x[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    os.makedirs(os.path.dirname(out), exist_ok=True)
    pr = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-metadata', f'title=DraBornCraft Pixel: {tr.name}', out], stdin=subprocess.PIPE)
    pr.communicate((np.clip(x, -1, 1) * 32000).astype(np.int16).tobytes())
    sys.stdout.write(f'{os.path.basename(out)} {dur:.0f} sn, tepe {np.abs(x).max():.2f}, {os.path.getsize(out) // 1024} KB\n')
