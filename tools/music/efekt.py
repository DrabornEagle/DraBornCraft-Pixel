"""Oyunun ses efektleri. Hepsi burada sıfırdan üretilir, tek dosyaya dizilir.

    python3 efekt.py [klasör]   ->  efekt.mp3 ve yerlerini anlatan efekt.json
"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, istft, sosfilt, stft

SR = 32000
G = np.random.default_rng(11)


def T(s):
    return np.arange(int(s * SR)) / SR


def noise(s):
    return G.standard_normal(int(s * SR))


def bp(x, lo, hi):
    if hi >= SR / 2:
        return sosfilt(butter(2, lo, 'high', fs=SR, output='sos'), x)
    return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)


def lp(x, f):
    return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)


def mix(*l):
    """(başlangıç, ses, düzey) parçalarını üst üste koyar"""
    n = max(int(a * SR) + len(x) for a, x, _ in l)
    o = np.zeros(n)
    for a, x, g in l:
        i = int(a * SR)
        o[i:i + len(x)] += x * g
    return o


def modes(fs, ds, gs, sec, jit=.03):
    """Vurulan cismin titreşimleri: tahta kısa ve boğuk, taş kuru, maden uzun"""
    t = T(sec)
    return sum(g * np.sin(2 * np.pi * f * (1 + G.normal(0, jit)) * t + G.uniform(0, 1)) * np.exp(-t / d) for f, d, g in zip(fs, ds, gs))


def click(sec, lo, hi, d):
    return bp(noise(sec), lo, hi) * np.exp(-T(sec) / d)


def grains(sec, n, lo, hi, d=.006, shape=2.0):
    """Dökülen parçacıklar"""
    o = np.zeros(int(sec * SR))
    for _ in range(n):
        a = G.random() ** shape * (sec - .04)
        x = click(.04, lo * G.uniform(.7, 1), hi * G.uniform(.7, 1), d * G.uniform(.5, 1.6)) * G.uniform(.2, 1)
        i = int(a * SR)
        o[i:i + len(x)] += x[:len(o) - i]
    return o


def thump(sec, f0, f1, d, k=25):
    t = T(sec)
    return np.sin(2 * np.pi * (f1 * t + (f0 - f1) * (1 - np.exp(-t * k)) / k)) * np.exp(-t / d)


def env(x, a, r, hold=0):
    n = len(x)
    e = np.ones(n)
    A, R = max(1, int(a * SR)), max(1, int(r * SR))
    e[:A] = np.linspace(0, 1, A) ** 1.5
    e[-R:] *= np.linspace(1, 0, R) ** 1.6
    return x * e


def curve(pts, n):
    x = np.linspace(0, 1, n)
    return np.interp(x, [p[0] for p in pts], [p[1] for p in pts])


def shape(x, F):
    """Zamanla değişen ünlü rezonansları. F: [(an, [(frekans, genişlik, güç), ...]), ...]"""
    f, t, Z = stft(x, SR, nperseg=1024, noverlap=768)
    H = np.array([sum(g / (1 + ((f - c) / b) ** 2) for c, b, g in v) for _, v in F])
    k = np.linspace(0, 1, Z.shape[1])
    ks = [a for a, _ in F]
    W = np.array([np.interp(k, ks, H[:, i]) for i in range(len(f))])
    y = istft(Z * (W + .015), SR, nperseg=1024, noverlap=768)[1]
    return np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]


def throat(sec, pitch, rough=.5, breath=.3, sub=.5, jit=.02, rr=31):
    """Gırtlak: titrek perde, alt ses ve hırıltı"""
    n = int(sec * SR)
    f = curve(pitch, n) * (1 + jit * lp(G.standard_normal(n), 18) * 18)
    ph = np.cumsum(f) / SR
    saw = lambda p: 2 * (p % 1) - 1
    y = saw(ph) + sub * saw(ph / 2 + .3) + .5 * saw(ph * 1.007 + .1)
    r = lp(G.standard_normal(n), rr) * 14
    y = y * (1 - rough + rough * np.abs(r) * 1.4)
    return y + breath * G.standard_normal(n) * 1.6


def drive(x, k):
    x = x / (np.abs(x).max() + 1e-9)
    return np.tanh(x * k)


AH = [(620, 160, 1), (1080, 210, .7), (2450, 400, .3)]
OH = [(380, 120, 1), (760, 170, .6), (2300, 400, .15)]
GR = [(230, 110, 1), (540, 170, .6), (1500, 500, .2)]
EE = [(330, 110, .8), (2100, 300, .9), (3000, 400, .6)]
S = {}

# ---- oyuncu ----
WOOD = [168, 372, 655, 1040, 1690, 2480]


def chop(p, big=1.0):
    m = modes([f * p for f in WOOD], [.075, .055, .035, .022, .013, .008], [1, .9, .65, .5, .35, .25], .42)
    return mix((0, m, 1), (0, click(.05, 900, 7500, .004), 1.6), (0, thump(.2, 170, 78, .045), 1.1 * big), (.012, grains(.3, 9, 1400, 6500, .004), .5))


S['adim_cim'] = [mix((0, env(bp(noise(.16), 380, 3600), .02, .11) * (.6 + .4 * np.abs(lp(noise(.16), 60) * 9)), .6), (0, thump(.12, 120, 65, .03), .5)) for _ in range(3)]
S['adim_tas'] = [mix((0, click(.12, 700, 5200, .012), 1), (0, modes([640, 1180, 2100], [.018, .012, .008], [.8, .6, .4], .12), .7), (.03, click(.08, 1500, 7000, .008), .4)) for _ in range(3)]
S['adim_tahta'] = [mix((0, modes([142, 290, 520, 930], [.05, .035, .02, .012], [1, .8, .5, .3], .2), 1), (0, click(.04, 500, 3500, .006), .7)) for _ in range(3)]
S['adim_kum'] = [env(bp(noise(.2), 900, 6500), .03, .15) * (.5 + .5 * np.abs(lp(noise(.2), 90) * 8)) for _ in range(3)]
S['adim_kar'] = [mix((0, env(bp(noise(.19), 1300, 7000), .02, .1) * (np.abs(lp(noise(.19), 140) * 6) > .5), .7), (0, env(bp(noise(.17), 250, 900), .03, .1), .6)) for _ in range(3)]
S['vur_tahta'] = [chop(p) for p in (.94, 1.0, 1.07, .88)]
S['vur_tas'] = [mix((0, modes([860, 1540, 2380, 3450], [.022, .016, .012, .01], [1, .8, .6, .5], .3), 1), (0, modes([2730 * p, 4150 * p, 6100 * p], [.11, .08, .05], [.5, .35, .2], .4, .01), .6), (0, click(.05, 1500, 9000, .005), 1.5), (0, thump(.15, 190, 90, .03), .8), (.03, grains(.33, 14, 1800, 8000, .004), .7)) for p in (.95, 1.0, 1.06, .9)]
S['vur_toprak'] = [mix((0, click(.2, 180, 1500, .035), 1.6), (0, thump(.18, 150, 62, .045), 1.3), (.02, grains(.28, 16, 500, 3500, .006), .8)) for _ in range(3)]
S['vur_kum'] = [mix((0, env(bp(noise(.3), 1000, 7500), .012, .26), 1), (0, thump(.12, 140, 70, .03), .8)) for _ in range(2)]
S['vur_kar'] = [mix((0, env(bp(noise(.26), 700, 5000), .01, .22) * (.4 + .6 * np.abs(lp(noise(.26), 110) * 8)), 1), (0, thump(.14, 130, 60, .04), .8)) for _ in range(2)]
S['vur_yaprak'] = [mix((0, grains(.32, 40, 2200, 9500, .008, 1.2), 1), (0, env(bp(noise(.28), 1800, 8000), .03, .2), .3)) for _ in range(3)]
S['vur_cam'] = [mix((0, modes([1870 * p, 2960 * p, 4420 * p, 6350 * p], [.16, .12, .08, .05], [.8, .7, .5, .4], .5, .015), .8), (0, click(.04, 3000, 12000, .004), 1.3)) for p in (.92, 1.0, 1.1)]
S['kir_tahta'] = [mix((0, chop(.8, 1.3), 1), (.05, chop(1.15), .8), (.09, grains(.5, 26, 900, 6000, .009), 1), (.03, click(.2, 400, 2600, .05), 1)) for _ in range(2)]
S['kir_tas'] = [mix((0, S['vur_tas'][1], 1), (0, thump(.35, 130, 45, .09), 1.4), (.02, click(.4, 300, 3200, .09), 1.3), (.05, grains(.62, 46, 700, 6500, .009, 1.4), 1.3)) for _ in range(2)]
S['kir_toprak'] = [mix((0, S['vur_toprak'][0], 1), (.05, S['vur_toprak'][1], .8), (.04, grains(.45, 34, 350, 2800, .01), 1.2)) for _ in range(2)]
S['kir_yaprak'] = [mix((0, grains(.5, 80, 1800, 9000, .009, 1.3), 1.1), (.02, modes([420, 910], [.02, .012], [.6, .5], .1), .6))]
S['kir_cam'] = [mix((0, click(.1, 2000, 12000, .012), 1.5), *[(G.uniform(0, .4) ** 1.3, modes([G.uniform(1700, 3200), G.uniform(3500, 6500), G.uniform(6500, 9500)], [.12, .08, .05], [.6, .5, .3], .35), G.uniform(.2, .8)) for _ in range(14)])]


def treefall():
    n = T(1.15)
    cr = np.zeros(len(n))
    t = 0
    while t < 1.05:                       # gövde önce gıcırdar, sonra sıklaşıp kopar
        i = int(t * SR)
        x = modes([310 * G.uniform(.9, 1.1), 720, 1350, 2300], [.02, .015, .01, .006], [1, .8, .6, .4], .08)
        cr[i:i + len(x)] += x[:len(cr) - i] * (.25 + .6 * t)
        t += .075 * (1 - t / 1.15) + .012
    air = env(bp(noise(1.2), 300, 4200), .9, .2) * curve([(0, .1), (.8, 1), (1, .6)], int(1.2 * SR))
    hit = mix((0, thump(1.1, 105, 34, .24, 14), 2.4), (0, click(.7, 120, 1800, .16), 1.6), (0, chop(.6, 1.6), 1), (.03, grains(1.1, 120, 900, 8000, .012, 1.6), 1.2), (.1, chop(.75), .6), (.23, chop(.9), .35))
    return mix((0, cr, .7), (.95, click(.12, 500, 7000, .02), 1.6), (.85, air, .45), (1.75, hit, 1))


S['agac_devril'] = [treefall()]
S['savur'] = [env(bp(noise(d), 100, 9000), .3 * d, .55 * d) * 0 + env(shape(noise(d), [(0, [(c * .5, c * .16, 1)]), (.45, [(c, c * .2, 1), (c * 2.3, c * .4, .3)]), (1, [(c * .45, c * .16, .8)])]), .35 * d, .5 * d) for d, c in ((.24, 1500), (.24, 1900), (.27, 1650), (.36, 950))]
S['isabet'] = [mix((0, click(.12, 260, 2400, .025), 1.7), (0, thump(.2, 175, 58, .05), 1.8), (0, click(.03, 2500, 9000, .004), 1), (.015, env(bp(noise(.14), 700, 3500), .01, .12), .5)) for _ in range(3)]
S['kritik'] = [mix((0, S['isabet'][0], 1), (0, thump(.4, 130, 38, .12), 1.6), (0, modes([2150, 3270, 4890], [.16, .12, .07], [.6, .5, .3], .45), .55), (.02, click(.2, 900, 6000, .04), .8))]
S['zirh'] = [mix((0, modes([1130 * p, 1760 * p, 2840 * p, 4310 * p, 5980 * p], [.2, .17, .12, .08, .05], [.9, .8, .6, .5, .4], .55, .01), .8), (0, click(.03, 2500, 11000, .004), 1.2)) for p in (1, 1.13)]
S['can_yan'] = [mix((0, shape(throat(.3, [(0, 185), (.25, 225), (1, 120)], .25, .5, .2), [(0, AH), (1, OH)]) * np.exp(-T(.3) * 7), 1.4), (0, thump(.2, 150, 55, .05), .5), (0, click(.1, 300, 2500, .02), .5)), mix((0, shape(throat(.26, [(0, 210), (.2, 240), (1, 140)], .25, .5, .2), [(0, AH), (1, AH)]) * np.exp(-T(.26) * 8), 1.4), (0, thump(.2, 160, 60, .05), .5), (0, click(.1, 300, 2500, .02), .5))]
S['yuvarlan'] = [mix((0, env(shape(noise(.36), [(0, [(500, 160, 1)]), (.5, [(1300, 350, 1)]), (1, [(420, 160, .7)])]), .1, .22), 1), (.17, click(.12, 150, 900, .03), .8))]
S['yay'] = [mix((0, modes([182, 366, 550, 742], [.12, .08, .05, .03], [1, .6, .5, .3], .35, .005), .9), (0, click(.05, 900, 6000, .008), 1), (.02, env(shape(noise(.3), [(0, [(2600, 500, 1)]), (1, [(1100, 400, .6)])]), .03, .25), .6))]

# ---- ortak ağır efektler ----
S['ates'] = [mix((0, env(shape(noise(.8), [(0, [(300, 150, 1)]), (.25, [(900, 500, 1)]), (1, [(260, 160, .8)])]), .05, .6) * (.6 + .4 * np.abs(lp(noise(.8), 24) * 14)), 1.2), (0, thump(.4, 140, 50, .12), .7), (.05, grains(.7, 30, 1200, 7000, .005), .6))]
S['buzul'] = [mix((0, S['kir_cam'][0], .9), (0, env(bp(noise(.5), 4000, 13000), .01, .45), .35), (0, thump(.3, 190, 70, .06), .8))]
S['patla'] = [mix((0, thump(1.5, 125, 27, .38, 11), 2.6), (0, lp(noise(1.5), 900) * np.exp(-T(1.5) / .24), 2.4), (0, click(.1, 1200, 9000, .012), 1.4), (.06, bp(noise(1.4), 90, 700) * np.exp(-T(1.4) / .42) * (.6 + .5 * np.abs(lp(noise(1.4), 16) * 16)), 1.3), (.1, grains(1.2, 60, 500, 5000, .014, 1.5), .9))]
S['carp'] = [mix((0, thump(1.1, 118, 31, .26, 15), 2.6), (0, lp(noise(.8), 1100) * np.exp(-T(.8) / .1), 2), (0, click(.05, 900, 6000, .008), 1.1), (.05, grains(.9, 55, 400, 4500, .012, 1.6), 1)), mix((0, thump(1.1, 100, 28, .3, 13), 2.7), (0, lp(noise(.8), 800) * np.exp(-T(.8) / .13), 2), (.04, grains(.9, 45, 300, 3500, .014, 1.6), 1.1))]
S['gerilim'] = [env(mix((0, np.sin(2 * np.pi * np.cumsum(curve([(0, 55), (1, 240)], int(1.15 * SR))) / SR) * (.55 + .45 * np.sin(2 * np.pi * np.cumsum(curve([(0, 6), (1, 34)], int(1.15 * SR))) / SR)), 1), (0, shape(noise(1.15), [(0, [(300, 90, 1)]), (1, [(3400, 700, 1.2)])]) * curve([(0, .1), (1, 1)], int(1.15 * SR)), .8)), .5, .08)]
_b = T(1.5)
S['isin'] = [env(drive(sum(np.sin(2 * np.pi * f * _b + 2.2 * np.sin(2 * np.pi * f * 1.5 * _b)) for f in (92, 138.6, 184.9)) * (.7 + .3 * np.sign(np.sin(2 * np.pi * 47 * _b))), 1.6) * .7 + bp(noise(1.5), 2500, 9000) * .16, .06, .35)]
S['savrul'] = [env(shape(noise(.9), [(0, [(140, 60, 1)]), (.5, [(620, 220, 1.2), (1500, 500, .3)]), (1, [(170, 70, .8)])]), .38, .42) * 1.4]
S['yirtil'] = [mix((0, grains(.75, 210, 1500, 9500, .005, .9) * curve([(0, .4), (.4, 1), (1, .5)], int(.75 * SR)), 1.3), (0, env(bp(noise(.75), 700, 5000), .05, .4) * (.4 + .6 * np.abs(lp(noise(.75), 70) * 10)), .7), (0, thump(.4, 150, 45, .1), .9))]

# ---- boss darbeleri: her diyarın kendi maddesi ----
E = {}
E['yggrath'] = mix((0, chop(.55, 1.8), 1.1), (.05, chop(.7, 1.3), .8), (.11, chop(.5, 1.2), .7), (.02, grains(.9, 70, 700, 5500, .011, 1.5), 1.1), (0, thump(.8, 95, 34, .2), 1.4))
E['sarhazar'] = mix((0, env(bp(noise(1.1), 700, 8000), .015, 1.0) * np.exp(-T(1.1) * 2.4), 1.3), (0, thump(.8, 90, 30, .22), 1.9), (.05, grains(1.0, 150, 1800, 9000, .004, 1.3), .9))
E['vhalgrim'] = mix((0, S['kir_cam'][0], 1.1), (.07, S['kir_cam'][0][::1] * .9, .6), (0, thump(.7, 130, 42, .15), 1.5), (.02, env(bp(noise(.9), 3500, 13000), .02, .8), .35))
E['morvenna'] = mix(*[(G.uniform(0, .5), thump(.16, G.uniform(260, 620), G.uniform(90, 200), .04, -9), G.uniform(.3, .9)) for _ in range(11)], (0, click(.5, 200, 1500, .11), 1.4), (0, thump(.6, 110, 40, .14), 1.4))
E['ignarok'] = mix((0, S['patla'][0][:int(1.1 * SR)] * np.exp(-T(1.1) * 1.4), .9), (.03, grains(1.0, 60, 900, 7000, .008, 1.2), 1), (0, env(bp(noise(1.1), 60, 420), .02, .9) * (.5 + .6 * np.abs(lp(noise(1.1), 14) * 18)), 1.5))
E['nyxaal'] = mix((0, S['yirtil'][0], 1), (.02, thump(.9, 210, 36, .25, 7), 1.5), (.1, env(lp(noise(.7), 700), .05, .6), .7))
E['oktaron'] = mix((0, modes([523, 784, 1245, 1866, 2960, 4186], [.45, .4, .3, .22, .14, .09], [.8, .7, .6, .5, .4, .3], 1.0, .002), .9), (0, click(.05, 2000, 12000, .005), 1.2), (0, thump(.6, 140, 55, .14), 1.4), (.09, modes([1568, 2489, 3729], [.2, .16, .1], [.4, .4, .3], .5, .002), .7))
E['umbrax'] = mix((0, thump(1.4, 88, 22, .45, 8), 2.4), (0, lp(noise(1.2), 600) * np.exp(-T(1.2) / .25), 1.7), (.0, env(shape(noise(1.3), [(0, [(1800, 400, .4)]), (1, [(120, 60, 1)])]), .05, .8), 1), (.05, grains(1.1, 40, 300, 3000, .018, 1.3), 1.1))
E['gulyabani'] = mix((0, modes([211, 437, 633, 902, 1330, 2110], [.7, .5, .45, .3, .2, .12], [.8, .7, .7, .6, .5, .3], 1.2, .004), .7), (0, thump(.8, 92, 33, .2), 1.9), (.08, grains(.7, 24, 1800, 6500, .02, 1.2), .9))
E['sahmeran'] = mix((0, env(bp(noise(.9), 3200, 11000), .03, .8) * (.35 + .65 * (np.sin(2 * np.pi * 27 * T(.9)) > 0)), .8), (0, thump(.5, 150, 48, .1), 1.4), (0, click(.2, 500, 3500, .035), 1.2))
E['tengiz'] = mix((0, env(bp(noise(1.3), 350, 6500), .03, 1.2) * np.exp(-T(1.3) * 1.7), 1.5), (0, thump(1.0, 92, 28, .28), 1.9), (.15, sum(np.pad(thump(.12, G.uniform(380, 900), 240, .03, -10), (int(o * SR), int((1.0 - o) * SR))) for o in G.uniform(0, 1, 12))[:int(1.1 * SR)], .35))

# ---- boss sesleri: k kükreme, a kısa saldırı, b uzun saldırı ----
def yggrath(d, p, r):
    v = shape(throat(d, [(0, 62 * p), (.25, 84 * p), (1, 44 * p)], .55 * r, .25, .8), [(0, GR), (.3, OH), (1, GR)])
    c, t = np.zeros(int(d * SR)), 0.0
    while t < d - .1:
        i = int(t * SR); x = modes([240 * p, 610, 1130], [.025, .015, .01], [1, .7, .4], .09); c[i:i + len(x)] += x[:len(c) - i]; t += G.uniform(.018, .06)
    return drive(v, 2.4) + drive(c, 1.2) * .35
def sarhazar(d, p, r):
    n = int(d * SR); v = shape(throat(d, [(0, 70 * p), (.2, 120 * p), (1, 50 * p)], .8, .9, .6, .05, 60), [(0, GR), (.25, [(900, 260, 1), (1900, 420, .7), (300, 100, .8)]), (1, GR)])
    return drive(v * (.55 + .45 * (np.sin(2 * np.pi * np.cumsum(curve([(0, 24), (.4, 41), (1, 17)], n)) / SR) > -.2)), 2.2) + bp(noise(d), 2500, 9500) * .12
def vhalgrim(d, p, r):
    v = shape(throat(d, [(0, 120 * p), (.18, 410 * p), (.45, 350 * p), (1, 95 * p)], .35, .5, .6, .03, 45), [(0, GR), (.2, [(850, 200, 1), (1750, 300, .9), (3400, 500, .6)]), (.6, AH), (1, GR)])
    low = shape(throat(d, [(0, 60 * p), (.3, 96 * p), (1, 46 * p)], .6, .3, .7), [(0, GR), (1, GR)])
    return drive(v, 2) + drive(low, 2) * .6 + bp(noise(d), 4500, 13000) * .1
def morvenna(d, p, r):
    n = int(d * SR); f = np.cumsum(curve([(0, 21), (.35, 33), (1, 16)], n) * p) / SR
    pulse = np.exp(-((f % 1) * 7)); v = shape(throat(d, [(0, 118 * p), (.4, 160 * p), (1, 88 * p)], .2, .2, .7) * pulse, [(0, [(420, 90, 1), (980, 150, .9)]), (.5, [(620, 110, 1), (1350, 190, .8)]), (1, [(380, 90, 1), (820, 140, .7)])])
    w = shape(noise(d), [(0, EE), (.5, AH), (1, EE)]) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 5.5 * T(d))))
    return drive(v, 2.2) + drive(w, 1) * .28
def ignarok(d, p, r):
    v = shape(throat(d, [(0, 44 * p), (.25, 63 * p), (1, 33 * p)], .7, .35, .9, .03, 22), [(0, GR), (.35, [(420, 150, 1), (900, 240, .7), (1900, 500, .25)]), (1, GR)])
    return drive(v, 3.2) + env(lp(noise(d), 160), .2, .4) * 1.2 + grains(d, int(34 * d), 900, 6500, .007, 1) * .22
def nyxaal(d, p, r):
    n = int(d * SR); t = T(d); v = shape(throat(d, [(0, 72 * p), (.6, 132 * p), (.75, 190 * p), (1, 52 * p)], .45, .6, .8, .04), [(0, OH), (.6, AH), (.8, EE), (1, OH)])
    v = v * np.sin(2 * np.pi * (67 * t + 9 * np.sin(2 * np.pi * 1.7 * t)))
    return drive(v * curve([(0, .1), (.55, 1), (.8, 1), (1, .4)], n), 2.4) + env(bp(noise(d), 1500, 7000), .6 * d, .1) * .12
def oktaron(d, p, r):
    t = T(d); o = 0
    for f, m in ((110, 1.414), (165, 2.76), (233, 1.189), (466, 3.01)):
        k = curve([(0, 7), (.3, 4), (1, .8)], len(t)); o = o + np.sin(2 * np.pi * f * p * t + k * np.sin(2 * np.pi * f * p * m * t)) / (1 + f / 260)
    st = np.floor(t * 14 * p); o = o * (.55 + .45 * np.interp(t, np.arange(0, d + .1, 1 / 14), np.random.default_rng(4).random(len(np.arange(0, d + .1, 1 / 14)))))
    return drive(o, 2) + modes([1244 * p, 1864 * p, 2793 * p], [.5, .4, .3], [.3, .3, .2], d, .002) * .8
def umbrax(d, p, r):
    a = shape(throat(d, [(0, 58 * p), (.15, 92 * p), (1, 24 * p)], .7, .4, 1, .03, 18), [(0, GR), (.25, AH), (1, GR)])
    b = shape(throat(d, [(0, 260 * p), (.2, 520 * p), (1, 130 * p)], .5, .7, .5, .05, 50), [(0, AH), (.4, [(1100, 250, 1), (2600, 420, .8)]), (1, OH)])
    c = sum(shape(throat(d, [(0, f * p), (1, f * p * .62)], .1, .1, .1), [(0, OH), (1, OH)]) for f in (98, 104, 139))
    return drive(a, 3) + drive(b, 1.6) * .4 + drive(c, 1.2) * .35
def gulyabani(d, p, r):
    n = int(d * SR); pit = curve([(0, 66), (.3, 98), (.7, 90), (1, 58)], n) * p * (1 + .025 * np.sin(2 * np.pi * 4.6 * T(d)))
    v = shape(throat(d, [(i / 60, pit[min(n - 1, int(i / 60 * n))]) for i in range(61)], .3, .35, .6), [(0, OH), (.35, AH), (.75, OH), (1, OH)])
    return drive(v, 2.1)
def sahmeran(d, p, r):
    n = int(d * SR); t = T(d); h = bp(noise(d), 2800, 12000) * (.45 + .55 * np.abs(np.sin(2 * np.pi * np.cumsum(curve([(0, 14), (.5, 30), (1, 11)], n)) / SR)))
    v = shape(throat(d, [(0, 220 * p), (.3, 330 * p), (.6, 294 * p), (1, 175 * p)], .15, .4, .3), [(0, OH), (.4, AH), (1, EE)])
    low = shape(throat(d, [(0, 82 * p), (.4, 110 * p), (1, 62 * p)], .6, .2, .7), [(0, GR), (1, GR)])
    return h * .55 + drive(v, 1.7) * .55 + drive(low, 2) * .55
def tengiz(d, p, r):
    n = int(d * SR); f = curve([(0, 95), (.22, 330), (.5, 210), (.72, 280), (1, 70)], n) * p; ph = 2 * np.pi * np.cumsum(f) / SR
    w = sum(np.sin(ph * k + .4 * np.sin(ph * .5)) / k ** 1.1 for k in range(1, 8))
    low = shape(throat(d, [(0, 50 * p), (.3, 74 * p), (1, 38 * p)], .6, .5, .9), [(0, GR), (.4, AH), (1, GR)])
    return drive(w, 1.4) * .9 + drive(low, 2.6) * .6 + env(bp(noise(d), 300, 2600), .3, .5) * .12


V = dict(yggrath=yggrath, sarhazar=sarhazar, vhalgrim=vhalgrim, morvenna=morvenna, ignarok=ignarok, nyxaal=nyxaal, oktaron=oktaron, umbrax=umbrax, gulyabani=gulyabani, sahmeran=sahmeran, tengiz=tengiz)
for k, f in V.items():
    S['k_' + k] = [env(f(2.1, 1, 1), .07, .8)]
    S['a_' + k] = [env(f(.62, 1.22, 1), .02, .34)]
    S['b_' + k] = [env(f(1.15, 1.08, .9), .12, .5)]
    S['e_' + k] = [E[k]]

LOUD = {'adim': .30, 'vur_': .62, 'kir_': .72, 'savu': .5, 'k_': .95, 'a_': .85, 'b_': .8, 'e_': .85, 'patl': .95, 'carp': .92, 'agac': .9}


def main(out):
    os.makedirs(out, exist_ok=True)
    mark = np.zeros(int(.25 * SR))
    mark[int(.1 * SR):int(.1 * SR) + 40] = .98     # çözücünün başa eklediği boşluğu oyun bu tıktan ölçer
    buf, pos, idx = [mark], len(mark), {}
    for name, l in S.items():
        idx[name] = []
        for x in l:
            x = bp(np.asarray(x, float), 24, 20000) if len(x) > 200 else x
            pk = np.abs(x).max() + 1e-9
            rms = np.sqrt(np.convolve(x ** 2, np.ones(1600) / 1600, 'same').max())
            goal = next((v for p, v in LOUD.items() if name.startswith(p)), .7)
            x = np.tanh(x * min(goal / pk * 1.5, goal * .42 / rms) * 1.0) * .97
            q = int(.012 * SR)
            x[-q:] *= np.linspace(1, 0, q)
            idx[name].append([round(pos / SR, 4), round(len(x) / SR, 3)])
            g = np.zeros(int(.05 * SR))
            buf += [x, g]
            pos += len(x) + len(g)
    y = np.concatenate(buf)
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k', '-metadata', 'title=DraBornCraft Pixel: efektler', out + '/efekt.mp3'], stdin=subprocess.PIPE)
    p.communicate((np.clip(y, -1, 1) * 32000).astype(np.int16).tobytes())
    json.dump({'tik': .1, 's': idx}, open(out + '/efekt.json', 'w'), separators=(',', ':'))
    print(f'{len(idx)} ses, {pos / SR:.0f} sn, {os.path.getsize(out + "/efekt.mp3") // 1024} KB')


if __name__ == '__main__':
    main((sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game/public/audio')).rstrip('/'))
