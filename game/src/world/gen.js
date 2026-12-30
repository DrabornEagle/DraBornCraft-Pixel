// Belirlenimci dünya üretimi. Aynı tohum her cihazda aynı dünyayı verir; ağda yalnızca değişiklikler taşınır.
import { Noise } from '../core/noise.js';
import { clamp, lerp, sstep, rng, hash2, hash3, TAU } from '../core/util.js';
import { B, isSolid } from './blocks.js';
import { CS, H, SEA, REALM, BIOMES, idx, WORLD_R } from './const.js';

const W = new Float64Array(5);

export class Gen {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.a = new Noise(seed ^ 0x1111); this.b = new Noise(seed ^ 0x2222); this.c = new Noise(seed ^ 0x3333); this.d = new Noise(seed ^ 0x4444);
    const r = rng(seed ^ 0xabcdef); const a0 = r() * TAU; const order = [1, 2, 3, 4];
    for (let i = 3; i > 0; i--) { const j = (r() * (i + 1)) | 0;[order[i], order[j]] = [order[j], order[i]]; }
    this.centers = [{ x: 0, z: 0 }];
    order.forEach((b, i) => { const a = a0 + i * TAU / 4 + (r() - 0.5) * 0.35, d = 335 + r() * 30; this.centers[b] = { x: Math.cos(a) * d, z: Math.sin(a) * d, a }; });
    this.volcano = { x: this.centers[4].x + Math.cos(this.centers[4].a) * 70, z: this.centers[4].z + Math.sin(this.centers[4].a) * 70 };
    this.pois = [[], [], []];
    this.flat = [];
    this._layout(r);
  }

  // ---- biyom ağırlıkları ----
  weights(x, z) {
    const wx = x + this.a.fbm(x / 130, z / 130, 3) * 70, wz = z + this.b.fbm(x / 130 + 9, z / 130, 3) * 70;
    let s = 0;
    for (let i = 0; i < 5; i++) { const c = this.centers[i]; const d = Math.hypot(wx - c.x, wz - c.z) * (i === 0 ? 1.0 : 1.02); W[i] = d; s = i === 0 ? d : Math.min(s, d); }
    let t = 0; for (let i = 0; i < 5; i++) { W[i] = Math.exp(-(W[i] - s) / 13); t += W[i]; }
    for (let i = 0; i < 5; i++) W[i] /= t;
    return W;
  }
  shore(x, z) { return Math.hypot(x, z) + this.c.fbm(x / 120, z / 120, 4) * 95; }
  biome(x, z, realm = 0) {
    if (realm === REALM.INK) return 6; if (realm === REALM.ISLES) return 7;
    if (this.shore(x, z) > 520) return 5;
    const w = this.weights(x, z); let m = 0; for (let i = 1; i < 5; i++) if (w[i] > w[m]) m = i; return m;
  }
  rawHeight(x, z) {
    const w = this.weights(x, z); const w0 = w[0], w1 = w[1], w2 = w[2], w3 = w[3], w4 = w[4];
    let hh = 0;
    if (w0 > 0.004) { let e = 35 + this.a.fbm(x / 95, z / 95, 4) * 9 + sstep(0.1, 0.6, this.b.fbm(x / 150, z / 150, 3)) * 14; const rv = Math.abs(this.c.fbm(x / 170 + 5, z / 170, 3)); e = lerp(27, e, sstep(0.012, 0.075, rv)); hh += w0 * e; }
    if (w1 > 0.004) { const du = this.a.n2(x / 46 + z / 90, z / 38); let e = 36 + (1 - Math.abs(du)) * 7 + this.b.fbm(x / 60, z / 60, 2) * 3; const m = sstep(0.22, 0.3, this.c.fbm(x / 85, z / 85, 3)); e += m * 13 + sstep(0.4, 0.46, this.c.fbm(x / 85, z / 85, 3)) * 9; hh += w1 * e; }
    if (w2 > 0.004) { const e = 40 + Math.pow(this.a.ridge(x / 135, z / 135, 4), 2) * 46 + this.b.fbm(x / 40, z / 40, 3) * 4; hh += w2 * e; }
    if (w3 > 0.004) { const e = 31.2 + this.a.fbm(x / 34, z / 34, 3) * 4.4; hh += w3 * e; }
    if (w4 > 0.004) { let e = 37 + this.a.fbm(x / 55, z / 55, 4) * 9; const v = Math.hypot(x - this.volcano.x, z - this.volcano.z) + this.c.n2(x / 18, z / 18) * 5; const cone = 82 - v * 0.62; if (cone > e) e = v < 15 ? 60 + v * 0.8 : cone; e += this.b.ridge(x / 26, z / 26, 2) * 3; hh += w4 * e; }
    const s = this.shore(x, z); hh = lerp(hh, 16, sstep(470, 545, s));
    return hh;
  }
  height(x, z) {
    let hh = this.rawHeight(x, z);
    for (const f of this.flat) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r + f.b) hh = lerp(f.y, hh, sstep(f.r, f.r + f.b, d)); }
    return clamp(Math.floor(hh), 6, H - 10);
  }

  // ---- sabit yerler ----
  _find(cx, cz, r, spread, ok) {
    for (let i = 0; i < 60; i++) { const a = r() * TAU, d = r() * spread * (0.4 + i / 60); const x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d); if (ok(x, z)) return { x, z }; }
    return { x: Math.round(cx), z: Math.round(cz) };
  }
  _layout(r) {
    const P = this.pois[0]; const dry = (x, z) => { const y = this.rawHeight(x, z); return y > SEA + 2 && y < 70; };
    const far = (x, z, m) => P.every((p) => Math.hypot(p.x - x, p.z - z) > m);
    const add = (type, p, o = {}) => { const fr = o.fr ?? 0; const y = Math.max(SEA + 2, Math.floor(this.rawHeight(p.x, p.z))); const e = { type, x: p.x, z: p.z, y, realm: 0, ...o }; if (fr) this.flat.push({ x: p.x, z: p.z, r: fr, b: o.fb ?? 12, y }); P.push(e); return e; };
    add('crown', { x: 0, z: 0 }, { fr: 24, fb: 26, name: 'Kırık Taç', boss: 'umbrax', id: 'crown' });
    P[0].y = this.flat[0].y = Math.max(36, P[0].y);
    // muhafız sunakları
    const valeA = r() * TAU;
    const altars = [[0, this._find(Math.cos(valeA) * 118, Math.sin(valeA) * 118, r, 26, dry)]];
    for (let b = 1; b < 5; b++) altars.push([b, this._find(this.centers[b].x * 0.93, this.centers[b].z * 0.93, r, 40, (x, z) => dry(x, z) && (b !== 4 || Math.hypot(x - this.volcano.x, z - this.volcano.z) > 75))]);
    for (const [b, p] of altars) {
      add('altar', p, { fr: 27, fb: 16, boss: BIOMES[b].boss, biome: b, id: 'altar' + b, name: BIOMES[b].name + ' Sunağı' });
      const a = r() * TAU; const q = { x: Math.round(p.x + Math.cos(a) * 36), z: Math.round(p.z + Math.sin(a) * 36) }; add('waystone', q, { fr: 3, fb: 5, name: BIOMES[b].name, id: 'way' + b });
    }
    add('waystone', { x: 12, z: 12 }, { name: 'Kırık Taç', id: 'way_home' }).y = P[0].y;
    // boyut geçitleri
    const pa = valeA + 1.9; add('portal', this._find(Math.cos(pa) * 80, Math.sin(pa) * 80, r, 20, (x, z) => dry(x, z) && far(x, z, 40)), { fr: 7, fb: 9, to: REALM.INK, name: 'Mürekkep Geçidi', id: 'portal_ink' });
    const pb = valeA - 1.9; add('portal', this._find(Math.cos(pb) * 88, Math.sin(pb) * 88, r, 20, (x, z) => dry(x, z) && far(x, z, 40)), { fr: 7, fb: 9, to: REALM.ISLES, name: 'Eğik Geçit', id: 'portal_isles' });
    // boyut kemerleri: içinden geçince dünya o biyomda boyut değiştirir
    [[1, 'd2'], [2, 'iso'], [3, 'd2'], [4, 'iso']].forEach(([b, mode]) => { const c = this.centers[b]; const p = this._find(c.x * 0.68, c.z * 0.68, r, 34, (x, z) => dry(x, z) && far(x, z, 34)); add('arch', p, { fr: 5, fb: 8, mode, biome: b, id: 'arch' + b, name: (mode === 'd2' ? 'Düzlem' : 'Eğik') + ' Kemeri' }); });
    // kamplar, kuleler, harabeler
    const place = (type, n, m, opts) => { for (let i = 0, t = 0; i < n && t < 400; t++) { const a = r() * TAU, d = 45 + Math.sqrt(r()) * 400; const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d); if (!dry(x, z) || !far(x, z, m)) continue; add(type, { x, z }, { ...opts, rot: (r() * 4) | 0, id: type + i, biome: this.biome(x, z) }); i++; } };
    place('camp', 9, 46, { fr: 7, fb: 7, name: 'Terk Edilmiş Kamp' });
    place('tower', 7, 44, { fr: 5, fb: 6, name: 'Gözcü Kulesi' });
    place('ruin', 16, 30, { fr: 6, fb: 5, name: 'Harabe' });
    place('waystone', 4, 90, { fr: 3, fb: 4, name: 'Eski Yol Taşı' });
    P.filter((p) => p.type === 'waystone' && p.id.startsWith('waystone')).forEach((p, i) => { p.name = ['Doğu Rüzgârı', 'Kayıp Yol', 'Yalnız Taş', 'Sessiz Eşik'][i % 4]; });

    // Mürekkep Diyarı (x ekseni boyunca uzanan 2B dünya)
    const I = this.pois[1];
    I.push({ type: 'portal', x: 0, z: 0, y: 44, to: 0, realm: 1, name: 'Dönüş Geçidi', id: 'ink_back' }, { type: 'waystone', x: 9, z: 0, y: 44, realm: 1, name: 'İlk Satır', id: 'way_ink' },
      { type: 'altar', x: 210, z: 0, y: 46, realm: 1, boss: 'nyxaal', biome: 6, name: 'Mürekkep Sunağı', id: 'altar6' }, { type: 'waystone', x: 168, z: 0, y: 46, realm: 1, name: 'Son Satır', id: 'way_ink2' });
    for (let i = 0; i < 7; i++) { const x = Math.round(-190 + i * 62 + (r() - 0.5) * 20); if (Math.abs(x) < 24 || x > 160) continue; I.push({ type: 'inkruin', x, z: 0, y: 0, realm: 1, name: 'Yarım Kalmış Cümle', id: 'inkruin' + i }); }
    // Eğik Adalar
    const S = this.pois[2]; this.isles = [];
    const isl = (x, z, rad, y, o = {}) => { const e = { x, z, r: rad, y, ...o }; this.isles.push(e); return e; };
    isl(0, 0, 21, 46); const ring = 6; const a1 = r() * TAU;
    for (let i = 0; i < ring; i++) { const a = a1 + i * TAU / ring; isl(Math.round(Math.cos(a) * 66), Math.round(Math.sin(a) * 66), 15 + r() * 7, 42 + ((r() * 5) | 0) * 3, { a, link: 0 }); }
    for (let i = 0; i < 9; i++) { const a = a1 + i * TAU / 9 + 0.2; const k = 1 + Math.round(((a - a1) / TAU) * ring) % ring; isl(Math.round(Math.cos(a) * 132), Math.round(Math.sin(a) * 132), 14 + r() * 10, 40 + ((r() * 7) | 0) * 3, { a, link: k }); }
    const bossI = isl(Math.round(Math.cos(a1 + 0.5) * 212), Math.round(Math.sin(a1 + 0.5) * 212), 33, 49, { link: 7 + 0, big: true });
    this.isles.forEach((e, i) => { if (e.link === undefined || i === 0) return; let best = 0, bd = 1e9; this.isles.forEach((o, j) => { if (j >= i || o === bossI) return; const d = Math.hypot(o.x - e.x, o.z - e.z); if (d < bd) { bd = d; best = j; } }); e.link = best; });
    S.push({ type: 'portal', x: -8, z: 0, y: 46, to: 0, realm: 2, name: 'Dönüş Geçidi', id: 'isles_back' }, { type: 'waystone', x: 6, z: 6, y: 46, realm: 2, name: 'Köken Adası', id: 'way_isles' },
      { type: 'altar', x: bossI.x, z: bossI.z, y: bossI.y, realm: 2, boss: 'oktaron', biome: 7, name: 'Prizma Sunağı', id: 'altar7' });
    this.isles.forEach((e, i) => { if (i > 0 && !e.big && i % 2 === 0) S.push({ type: 'islechest', x: e.x, z: e.z, y: e.y, realm: 2, name: 'Gök Hazinesi', id: 'islechest' + i }); });
    this._kadim(P, add);
  }
  /** Kadimlerin yerleri. Kendi rastgele dizisini kullanır: eski yerlerin hiçbiri kaymaz. */
  _kadim(P, add) {
    const r = rng((this.seed ^ 0x6b41d1) >>> 0); const pick = (f, m0) => { let best = null, bs = -1; for (let i = 0; i < 500; i++) { const [x, z] = f(i).map(Math.round); const y = this.rawHeight(x, z); let d = 1e9; for (const p of P) d = Math.min(d, Math.hypot(p.x - x, p.z - z) - (p.boss ? 26 : p.type === 'waystone' ? 4 : 8)); const s = Math.min(d, m0) + r() * 4; const ok = Math.hypot(x, z) < 596 && this.kad(x, z, y); if (ok && s > bs) { bs = s; best = { x, z }; } } return best; };
    const put = (p, o) => p && add('altar', p, { fr: 27, fb: 14, ...o });
    this.kad = (x, z, y) => this.biome(x, z) === 0 && y > SEA + 3 && y < 58; put(pick(() => { const a = r() * TAU, d = 70 + r() * 150; return [Math.cos(a) * d, Math.sin(a) * d]; }, 34), { boss: 'gulyabani', biome: 0, look: 'mezar', id: 'altar8', name: 'Eski Mezarlık' });
    const c = this.centers[1]; this.kad = (x, z, y) => this.biome(x, z) === 1 && y > SEA + 3 && y < 60; put(pick(() => { const a = r() * TAU, d = 40 + r() * 120; return [c.x + Math.cos(a) * d, c.z + Math.sin(a) * d]; }, 38), { boss: 'sahmeran', biome: 1, look: 'bahce', id: 'altar9', name: 'Yılan Bahçesi' });
    this.kad = (x, z) => { const s = this.shore(x, z); return s > 556 && s < 585; }; const q = pick(() => { const a = r() * TAU, d = 480 + r() * 116; return [Math.cos(a) * d, Math.sin(a) * d]; }, 60);
    if (q) { const L = Math.hypot(q.x, q.z); let br = 30; while (br < 130 && this.rawHeight(q.x - q.x / L * br, q.z - q.z / L * br) < SEA + 1) br += 2; put(q, { boss: 'tengiz', biome: 5, look: 'ada', br: br + 5, id: 'altar10', name: 'Kırık Deniz Adası' }); }
    delete this.kad;
  }

  // ---- sütun yüzeyleri ----
  surface(bi, x, z, y) {
    switch (bi) {
      case 1: { const m = this.c.fbm(x / 85, z / 85, 3); return m > 0.24 ? [B.REDROCK, B.REDROCK, B.REDROCK] : [B.SAND, B.SAND, B.SANDSTONE]; }
      case 2: return y > 66 ? [B.SNOW, B.SNOW, B.STONE] : y > 60 && hash2(x, z, 3) < 0.5 ? [B.STONE, B.STONE, B.STONE] : [B.SNOW_GRASS, B.DIRT, B.STONE];
      case 3: return y < SEA + 1 ? [B.MUD, B.MUD, B.CLAY] : [B.SWAMP_GRASS, B.MUD, B.STONE];
      case 4: { const v = this.c.fbm(x / 30, z / 30, 3); return v > 0.28 ? [B.MAGMA, B.BASALT, B.BASALT] : v < -0.2 ? [B.BASALT, B.BASALT, B.BASALT] : [B.ASH, B.ASH, B.BASALT]; }
      case 5: return [B.SAND, B.SAND, B.STONE];
      default: return y <= SEA + 1 ? [B.SAND, B.SAND, B.STONE] : y > 58 ? [B.STONE, B.STONE, B.STONE] : [B.GRASS, B.DIRT, B.STONE];
    }
  }

  chunk(realm, cx, cz) {
    const out = new Uint8Array(CS * CS * H);
    if (realm === REALM.INK) this._ink(out, cx, cz); else if (realm === REALM.ISLES) this._isles(out, cx, cz); else this._over(out, cx, cz);
    const ox = cx * CS, oz = cz * CS;
    const set = (x, y, z, id, soft) => { x = Math.round(x) - ox; z = Math.round(z) - oz; if (x < 0 || z < 0 || x >= CS || z >= CS || y < 0 || y >= H) return; const i = idx(x, y | 0, z); if (soft && out[i] !== 0 && !(out[i] >= 40 && out[i] <= 50)) return; out[i] = id; };
    const reach = 34;
    for (const p of this.pois[realm]) if (p.x + reach + (p.br || 0) >= ox && p.x - reach - (p.br || 0) < ox + CS && p.z + reach + (p.br || 0) >= oz && p.z - reach - (p.br || 0) < oz + CS) this._build(p, set, out, ox, oz);
    return out;
  }

  _over(out, cx, cz) {
    const ox = cx * CS, oz = cz * CS; const hs = new Int16Array(256), bs = new Uint8Array(256);
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const wx = ox + x, wz = oz + z; const y = this.height(wx, wz), bi = this.biome(wx, wz); hs[z << 4 | x] = y; bs[z << 4 | x] = bi;
      const [top, mid, deep] = this.surface(bi, wx, wz, y);
      const base = bi === 4 ? B.BASALT : bi === 1 && deep === B.REDROCK ? B.REDROCK : B.STONE;
      for (let k = 0; k <= y; k++) out[idx(x, k, z)] = k === 0 || (k < 3 && hash3(wx, k, wz) < 0.5) ? B.BEDROCK : k === y ? top : k > y - 4 ? mid : k > y - 9 ? deep : base;
      if (y < SEA) { for (let k = y + 1; k <= SEA; k++) out[idx(x, k, z)] = B.WATER; if (bi === 2) out[idx(x, SEA, z)] = B.ICE; }
      if (bi === 4) { const v = Math.hypot(wx - this.volcano.x, wz - this.volcano.z); if (v < 17) for (let k = y + 1; k <= 66; k++) out[idx(x, k, z)] = B.LAVA; }
    }
    // mağaralar
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const y0 = hs[z << 4 | x], wx = ox + x, wz = oz + z; const wet = y0 <= SEA + 1; const top = wet ? Math.min(y0 - 6, 24) : y0;
      if (this.flat.some((f) => Math.hypot(wx - f.x, wz - f.z) < f.r + 3)) { if (top > 14) { /* yapı altı sağlam kalsın */ } }
      const safe = this.flat.some((f) => Math.abs(wx - f.x) < f.r + 4 && Math.abs(wz - f.z) < f.r + 4) ? 9 : 0;
      for (let k = 4; k <= top - safe; k++) {
        const n = this.a.n3(wx / 26, k / 15, wz / 26); if (Math.abs(n) > 0.085 && k > 22) continue;
        const m = this.b.n3(wx / 26 + 40, k / 15, wz / 26);
        const cav = k < 24 ? this.c.n3(wx / 34, k / 13, wz / 34) : -1;
        if ((Math.abs(n) < 0.075 && Math.abs(m) < 0.09) || cav > 0.36) { const i = idx(x, k, z); if (out[i] !== B.BEDROCK && out[i] !== B.WATER && out[i] !== B.LAVA) out[i] = k < 8 ? (bs[z << 4 | x] === 2 ? B.ICE : B.LAVA) : 0; }
      }
    }
    // madenler
    const r = rng((Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ this.seed) >>> 0);
    const vein = (id, tries, y0, y1, size, chance = 1) => { for (let t = 0; t < tries; t++) { if (r() > chance) { r(); continue; } let x = (r() * 16) | 0, y = (y0 + r() * (y1 - y0)) | 0, z = (r() * 16) | 0; for (let s = 0; s < size; s++) { if (x >= 0 && z >= 0 && x < 16 && z < 16 && y > 1 && y < H) { const i = idx(x, y, z); const b = out[i]; if (b === B.STONE || b === B.BASALT || b === B.REDROCK || b === B.SANDSTONE) out[i] = id; } const q = (r() * 6) | 0; if (q === 0) x++; else if (q === 1) x--; else if (q === 2) y++; else if (q === 3) y--; else if (q === 4) z++; else z--; } } };
    const bi = bs[136];
    vein(B.COAL_ORE, 9, 12, 70, 12); vein(B.COPPER_ORE, 8, 10, 56, 9); vein(B.IRON_ORE, 8, 5, bi === 2 ? 70 : 38, 7); vein(B.CRYSTAL_ORE, bi === 2 ? 5 : 2, 4, bi === 2 ? 40 : 18, 6); vein(B.PRISM_ORE, 1, 3, 11, 5, 0.6); vein(B.GRAVEL, 2, 8, 40, 20); vein(B.CLAY, 1, 20, 34, 18);
    if (bi === 4) vein(B.EMBER_ORE, 9, 6, 60, 8); if (bi === 4) vein(B.OBSIDIAN, 2, 5, 30, 12);
    // mağara fener mantarları
    for (let t = 0; t < 26; t++) { const x = (r() * 16) | 0, z = (r() * 16) | 0, y = 8 + ((r() * 26) | 0); const i = idx(x, y, z); if (out[i] === 0 && isSolid[out[i - 256]] && y < hs[z << 4 | x] - 4) out[i] = B.GLOWSHROOM; }
    this._flora(out, cx, cz, hs, bs);
    this._trees(out, cx, cz);
  }

  _flora(out, cx, cz, hs, bs) {
    const ox = cx * CS, oz = cz * CS;
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const y = hs[z << 4 | x]; if (y < SEA || y > H - 4) continue; const i = idx(x, y + 1, z); if (out[i] !== 0) continue; const g = out[idx(x, y, z)]; if (!isSolid[g]) continue;
      const wx = ox + x, wz = oz + z; if (this._cleared(wx, wz)) continue; const q = hash2(wx, wz, 77), n = this.d.fbm(wx / 22, wz / 22, 2); let f = 0;
      switch (bs[z << 4 | x]) {
        case 0: if (g !== B.GRASS) break; if (q < 0.2 + n * 0.25) f = B.TALLGRASS; else if (q > 0.965) f = n > 0.05 ? B.FLOWER_RED : B.FLOWER_YELLOW; else if (q > 0.945) f = B.FLOWER_BLUE; else if (q > 0.937) f = B.BERRYBUSH; else if (n > 0.25 && q > 0.86) f = B.FERN; break;
        case 1: if (g === B.SAND) { if (q < 0.008) f = B.DEADBUSH; else if (q > 0.9955) { const hh = 2 + ((q * 1e4) % 3 | 0); for (let k = 1; k <= hh; k++) out[idx(x, y + k, z)] = B.CACTUS; } } break;
        case 2: if (g === B.SNOW_GRASS && q < 0.022) f = B.SNOWBERRY; else if (q > 0.985) f = B.DEADBUSH; break;
        case 3: if (g === B.SWAMP_GRASS) { if (q < 0.3 + n * 0.3) f = B.SWAMPGRASS_T; else if (q > 0.965) f = B.GLOWSHROOM; else if (y === SEA + 1 && q > 0.8) f = B.REEDS; } break;
        case 4: if (g === B.ASH) { if (q < 0.012) f = B.EMBERFLOWER; else if (q > 0.985) f = B.DEADBUSH; } break;
      }
      if (f) out[i] = f;
    }
  }
  _cleared(x, z) { for (const f of this.flat) if (Math.abs(x - f.x) < f.r && Math.abs(z - f.z) < f.r && Math.hypot(x - f.x, z - f.z) < f.r - 1) return true; return false; }

  _trees(out, cx, cz) {
    const G = 5, ox = cx * CS, oz = cz * CS;
    const set = (x, y, z, id, soft) => { x -= ox; z -= oz; if (x < 0 || z < 0 || x >= CS || z >= CS || y < 0 || y >= H) return; const i = idx(x, y, z); const c = out[i]; if (soft && c !== 0 && !(c >= 40 && c <= 50) && c !== 110) return; out[i] = id; };
    for (let gz = Math.floor((oz - 7) / G); gz <= Math.floor((oz + CS + 7) / G); gz++) for (let gx = Math.floor((ox - 7) / G); gx <= Math.floor((ox + CS + 7) / G); gx++) {
      const q = hash2(gx, gz, this.seed ^ 5); const x = gx * G + ((hash2(gx, gz, 11) * G) | 0), z = gz * G + ((hash2(gx, gz, 12) * G) | 0); const bi = this.biome(x, z);
      const den = this.d.fbm(x / 60, z / 60, 2); const p = [0.16 + den * 0.55, 0.018, 0.2 + den * 0.45, 0.24 + den * 0.4, 0.09, 0][bi]; if (q > p) continue;
      if (this._cleared(x, z)) continue; const y = this.height(x, z); if (y <= SEA || y > 72) continue; const s = hash2(gx, gz, 13);
      this._tree(set, bi, x, y + 1, z, s, q / Math.max(p, 0.01));
    }
  }
  _blob(set, x, y, z, rx, ry, id, s, id2) { for (let dy = -Math.ceil(ry); dy <= Math.ceil(ry); dy++) for (let dz = -Math.ceil(rx); dz <= Math.ceil(rx); dz++) for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) { const d = (dx * dx + dz * dz) / (rx * rx) + (dy * dy) / (ry * ry); if (d < 1.05 - hash3(x + dx, y + dy, z + dz, 3) * 0.35) set(x + dx, y + dy, z + dz, id2 && hash3(x + dx, y + dy, z + dz, 9) < 0.3 ? id2 : id, true); } }
  _tree(set, bi, x, y, z, s, k) {
    if (bi === 0) {
      if (s > 0.93) { const t = 11 + ((k * 4) | 0); for (let i = -1; i < t; i++) { set(x, y + i, z, B.OAK_LOG); set(x + 1, y + i, z, B.OAK_LOG); set(x, y + i, z + 1, B.OAK_LOG); set(x + 1, y + i, z + 1, B.OAK_LOG); } this._blob(set, x, y + t, z, 5.2, 3.2, B.OAK_LEAVES, s); this._blob(set, x + 3, y + t - 3, z - 2, 3.2, 2, B.OAK_LEAVES, s); this._blob(set, x - 3, y + t - 4, z + 2, 3, 2, B.OAK_LEAVES, s); return; }
      const t = 4 + ((k * 3) | 0); const lf = s > 0.72 ? B.BLOSSOM_LEAVES : B.OAK_LEAVES; const log = s > 0.6 && s < 0.72 ? B.BIRCH_LOG : B.OAK_LOG; for (let i = 0; i < t; i++) set(x, y + i, z, log); this._blob(set, x, y + t, z, 2.6, 2.1, lf, s); if (s > 0.35) this._blob(set, x + (s > 0.5 ? 1 : -1), y + t + 1, z, 1.8, 1.6, lf, s);
    } else if (bi === 2) {
      const t = 7 + ((k * 6) | 0); for (let i = 0; i < t; i++) set(x, y + i, z, B.PINE_LOG); for (let i = 2; i <= t + 1; i++) { const f = (t + 1 - i); const r = Math.min(3, (f % 3) * 0.9 + f * 0.17 + 0.4); for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dz) <= r && (dx || dz || i >= t)) set(x + dx, y + i, z + dz, s > 0.3 ? B.SNOW_LEAVES : B.PINE_LEAVES, true); } set(x, y + t + 2, z, B.SNOW_LEAVES, true);
    } else if (bi === 3) {
      if (s < 0.38) { const t = 4 + ((k * 7) | 0); for (let i = 0; i < t; i++) set(x, y + i, z, B.SHROOM_STEM); const r = 2 + ((k * 2.4) | 0); for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const d = Math.hypot(dx, dz); if (d <= r + 0.3) set(x + dx, y + t - (d > r - 0.8 ? 1 : 0), z + dz, B.SHROOM_CAP, true); if (d <= r - 1.3) set(x + dx, y + t + 1, z + dz, B.SHROOM_CAP, true); } return; }
      const t = 6 + ((k * 5) | 0); for (let i = 0; i < t; i++) set(x, y + i, z, B.SWAMP_LOG); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { set(x + dx, y - 1, z + dz, B.SWAMP_LOG); if (hash2(x + dx, z + dz, 4) < 0.6) set(x + dx, y, z + dz, B.SWAMP_LOG); } this._blob(set, x, y + t, z, 3.6, 1.8, B.SWAMP_LEAVES, s); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + s * 6; const vx = Math.round(x + Math.cos(a) * 3), vz = Math.round(z + Math.sin(a) * 3); for (let i = 0; i < 1 + ((hash2(vx, vz, 2) * 4) | 0); i++) set(vx, y + t - 1 - i, vz, B.SWAMP_LEAVES, true); }
    } else if (bi === 4) {
      const t = 4 + ((k * 4) | 0); for (let i = 0; i < t; i++) set(x, y + i, z, B.BURNT_LOG); set(x + 1, y + t - 2, z, B.BURNT_LOG); set(x + 2, y + t - 1, z, B.BURNT_LOG); set(x, y + t - 1, z - 1, B.BURNT_LOG); if (s > 0.45) this._blob(set, x, y + t, z, 2.1, 1.3, B.EMBER_LEAVES, s);
    } else if (bi === 1) { // vaha palmiyesi yerine fosil kaburga
      for (let j = 0; j < 4; j++) for (const sd of [-1, 1]) { const hh = 4 - Math.abs(j - 1.5) | 0; for (let i = 0; i < hh; i++) set(x + j * 2, y + i, z + sd * 2, B.BONE); set(x + j * 2, y + hh, z + sd, B.BONE); } for (let j = -1; j < 8; j++) set(x + j, y - 1, z, B.BONE);
    }
  }

  // ---- 2B Mürekkep Diyarı ----
  inkHeight(x, z) { let hh = 40 + this.a.fbm(x / 60, 3.3, 3) * 15 + this.b.fbm(x / 22, z / 30, 2) * 3; for (const p of this.pois[1]) { if (p.type === 'inkruin') continue; const r = p.type === 'altar' ? 27 : 8; const d = Math.abs(x - p.x); if (d < r + 12) hh = lerp(p.y, hh, sstep(r, r + 12, d)); } return Math.floor(hh); }
  _ink(out, cx, cz) {
    const ox = cx * CS, oz = cz * CS;
    for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const wx = ox + x, wz = oz + z; const edge = Math.max(0, (Math.abs(wz) - 22) / 14, (Math.abs(wx) - 280) / 20); if (edge > 1) continue;
      const y0 = this.inkHeight(wx, wz) - Math.floor(edge * edge * 24);
      const arena = this.pois[1].some((p) => p.type !== 'inkruin' && Math.abs(wx - p.x) < (p.type === 'altar' ? 30 : 9));
      const bot = 6 + Math.floor(edge * 24 + this.c.n2(wx / 13, wz / 13) * 5);
      for (let k = Math.max(0, bot); k <= y0; k++) {
        let id = k === y0 ? B.INK_GRASS : k > y0 - 3 ? B.PAPER : B.INKSTONE;
        const n = this.a.n3(wx / 24, k / 13, wz / 50); const m = this.b.n3(wx / 24, k / 13, wz / 50);
        if (!(arena && k > y0 - 8) && k > bot + 2 && (Math.abs(n) < 0.13 && Math.abs(m) < 0.2 || this.c.n3(wx / 30, k / 12, wz / 60) > 0.3)) id = 0;
        else if (id === B.INKSTONE) { const q = hash3(wx, k, wz, 5); const v = this.d.n3(wx / 6, k / 6, wz / 6); if (v > 0.52) id = q < 0.6 ? (k < 20 ? B.PRISM_ORE : k < 32 ? B.CRYSTAL_ORE : B.IRON_ORE) : id; else if (v < -0.55) id = B.INK_LAMP; }
        if (id) out[idx(x, k, z)] = id;
      }
      // süzülen kâğıt adalar
      const f = this.c.n2(wx / 20, Math.floor(wx / 50) * 7.7) + this.d.n2(wx / 9, wz / 14) * 0.25; const fy = 58 + Math.round(this.a.n2(Math.floor(wx / 24) * 3.1, 8.8) * 13);
      if (f > 0.24 && !arena && Math.abs(wz) < 11) { const th = Math.ceil((f - 0.24) * 14); for (let k = 0; k < Math.min(5, th); k++) out[idx(x, fy - k, z)] = k === 0 ? B.INK_GRASS : k < 2 ? B.PAPER : B.INKSTONE; }
      const g = y0 + 1; if (out[idx(x, y0, z)] === B.INK_GRASS && !arena && out[idx(x, g, z)] === 0) { const q = hash2(wx, wz, 21); if (q < 0.18) out[idx(x, g, z)] = B.INKGRASS_T; else if (q > 0.975) out[idx(x, g, z)] = B.INKFLOWER; }
    }
    const set = (x, y, z, id, soft) => { x -= ox; z -= oz; if (x < 0 || z < 0 || x >= CS || z >= CS || y < 0 || y >= H) return; const i = idx(x, y, z); if (soft && out[i] !== 0 && out[i] !== B.INKGRASS_T) return; out[i] = id; };
    for (let gx = Math.floor((ox - 8) / 9); gx <= Math.floor((ox + 24) / 9); gx++) for (let gz = -2; gz <= 2; gz++) {
      const q = hash2(gx, gz, 31); if (q > 0.42) continue; const x = gx * 9 + ((hash2(gx, gz, 32) * 8) | 0), z = gz * 8 + ((hash2(gx, gz, 33) * 5) | 0) - 2; if (Math.abs(z) > 17 || this.pois[1].some((p) => Math.abs(x - p.x) < (p.type === 'altar' ? 27 : 8))) continue;
      const y = this.inkHeight(x, z) + 1; const lx = x - ox, lz = z - oz; if (lx >= 0 && lz >= 0 && lx < 16 && lz < 16 && !isSolid[out[idx(lx, y - 1, lz)]]) continue;
      const t = 6 + ((q * 16) | 0); let tx = x; for (let i = 0; i < t; i++) { if (i === 3 || i === 6) tx += q > 0.2 ? 1 : -1; set(tx, y + i, z, B.INK_LOG); if (i === 3 || i === 6) set(tx - (q > 0.2 ? 1 : -1), y + i, z, B.INK_LOG); }
      this._blob(set, tx, y + t, z, 3.4, 1.5, B.INK_LEAVES, q); this._blob(set, tx - 3, y + t - 2, z, 2, 1, B.INK_LEAVES, q); if (q < 0.16) set(tx + 2, y + t - 2, z, B.INK_LAMP, true);
    }
  }

  // ---- izometrik Eğik Adalar ----
  _isles(out, cx, cz) {
    const ox = cx * CS, oz = cz * CS;
    const near = this.isles.filter((e) => Math.abs(e.x - ox - 8) < e.r + 16 && Math.abs(e.z - oz - 8) < e.r + 16);
    for (const e of near) for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
      const wx = ox + x, wz = oz + z; const d = Math.hypot(wx - e.x, wz - e.z) + this.a.n2(wx / 9, wz / 9) * 3.2; if (d > e.r) continue;
      const f = 1 - d / e.r; let y = e.y; const core = e.big || e === this.isles[0]; if (!core) { const s = this.b.n2(wx / 13, wz / 13); if (s > 0.18 && f > 0.15) y += 3; if (s > 0.42 && f > 0.25) y += 3; if (s < -0.4 && f > 0.2) y -= 2; }
      const depth = Math.floor(Math.pow(f, 0.7) * (e.big ? 26 : 17) + this.c.n2(wx / 4, wz / 4) * 3) + 1;
      for (let k = 0; k <= depth && y - k > 1; k++) { let id = k === 0 ? B.SKY_GRASS : B.CLOUDSTONE; if (k > 3) { const v = this.d.n3(wx / 5, (y - k) / 5, wz / 5); if (v > 0.55) id = B.CRYSTAL_ORE; else if (v < -0.6) id = B.PRISM_ORE; } out[idx(x, y - k, z)] = id; }
      const q = hash2(wx, wz, 41); const i = idx(x, y + 1, z); const clear = core && Math.hypot(wx - e.x, wz - e.z) < (e.big ? 26 : 13);
      if (!clear && out[i] === 0) { if (q < 0.16) out[i] = B.SKYGRASS_T; else if (q > 0.975) out[i] = B.SKYFLOWER; }
    }
    const set = (x, y, z, id, soft) => { x = Math.round(x) - ox; z = Math.round(z) - oz; if (x < 0 || z < 0 || x >= CS || z >= CS || y < 0 || y >= H) return; const i = idx(x, y | 0, z); if (soft && out[i] !== 0) return; out[i] = id; };
    // prizma köprüleri (basamaklı)
    this.isles.forEach((e, n) => {
      if (e.link === undefined) return; const o = this.isles[e.link]; const L = Math.hypot(o.x - e.x, o.z - e.z); if (Math.max(e.x, o.x) + 4 < ox || Math.min(e.x, o.x) - 4 > ox + CS || Math.max(e.z, o.z) + 4 < oz || Math.min(e.z, o.z) - 4 > oz + CS) return;
      const ux = (o.x - e.x) / L, uz = (o.z - e.z) / L; const tile = [B.PRISM_AMBER, B.PRISM_MINT, B.PRISM_BLUE][n % 3];
      for (let s = e.r * 0.8; s < L - o.r * 0.8; s += 0.4) { const t = clamp((s - e.r) / Math.max(1, L - e.r - o.r)); const y = Math.round(lerp(e.y, o.y, t)); for (let w = -1.5; w <= 1.5; w += 0.5) { const bx = e.x + ux * s - uz * w, bz = e.z + uz * s + ux * w; set(bx, y, bz, Math.abs(w) > 1.2 ? B.GOLD_TRIM : tile, true); } }
    });
    for (const e of near) { if (e.big) continue; const n = e === this.isles[0] ? 3 : 5; for (let j = 0; j < n; j++) { const a = hash2(e.x, e.z, j) * TAU, d = e.r * (e === this.isles[0] ? 0.74 : 0.3 + hash2(e.x, e.z, j + 9) * 0.4); const x = Math.round(e.x + Math.cos(a) * d), z = Math.round(e.z + Math.sin(a) * d); let y = e.y; const s = this.b.n2(x / 13, z / 13); const core = e === this.isles[0]; const f = 1 - (d + this.a.n2(x / 9, z / 9) * 3.2) / e.r; if (!core) { if (s > 0.18 && f > 0.15) y += 3; if (s > 0.42 && f > 0.25) y += 3; if (s < -0.4 && f > 0.2) y -= 2; } const t = 4 + ((hash2(x, z, 3) * 3) | 0); for (let i = 1; i <= t; i++) set(x, y + i, z, B.BIRCH_LOG); this._blob((a1, b1, c1, d1, s1) => set(a1, b1, c1, d1, s1), x, y + t + 1, z, 2.6, 1.9, B.CORAL_LEAVES, 0); } }
  }

  // ---- kadimlerin yerleri ----
  _look(p, set, disc, clear) {
    const { x, y, z } = p; const M = { mezar: [B.MOSSY_BRICK, B.GRASS, B.COBBLE], bahce: [B.MARBLE, B.GRASS, B.GOLD_TRIM], ada: [B.MOSS_STONE, B.SAND, B.MARBLE] }[p.look]; const L = p.look; clear(26.5, 30); const ring = (n, R, f, o = 0) => { for (let i = 0; i < n; i++) { const a = (i + o) / n * TAU; f(Math.round(x + Math.cos(a) * R), Math.round(z + Math.sin(a) * R), a, i); } };
    disc(y, 26.5, (a, b, c, d, an) => { const n = hash2(a, c, 5); let id = M[1]; if (L === 'mezar') id = d > 25 ? B.COBBLE : d < 6 || Math.abs(Math.sin(an * 2)) * d < 1.4 ? (n < 0.3 ? B.GRAVEL : B.MOSSY_BRICK) : n < 0.14 ? B.DIRT : B.GRASS; else if (L === 'bahce') id = d > 25 ? B.GOLD_TRIM : d < 6.4 ? (Math.abs(d - 5) < 0.6 ? B.GOLD_TRIM : B.MARBLE) : Math.abs(Math.sin(an * 3 + d * 0.16)) * d < 1.5 ? (n < 0.5 ? B.PRISM_MINT : B.MARBLE) : Math.abs(d - 16) < 0.6 ? B.MARBLE : B.GRASS; else id = d > 24.5 ? B.COBBLE : d < 7 ? (Math.abs(d - 5.4) < 0.6 ? B.PRISM_BLUE : B.MARBLE) : Math.abs(d - 15) < 0.7 || Math.abs(Math.sin(an * 4)) * d < 1 ? (n < 0.25 ? B.SAND : B.MARBLE) : n < 0.2 ? B.GRAVEL : B.SAND; set(a, y, c, id); if (d < 25) for (let k = 1; k < 5; k++) set(a, y - k, c, k < 3 ? (L === 'ada' ? B.SAND : B.DIRT) : B.STONE); });
    disc(y + 1, 3.4, (a, b, c) => set(a, y + 1, c, M[0])); disc(y + 2, 1.6, (a, b, c) => set(a, y + 2, c, B.RUNE_BRICK)); set(x, y + 3, z, B.ALTAR);
    if (L === 'mezar') {
      ring(26, 23.5, (a, c, an, i) => { if (i % 13 < 1 || hash2(i, x) < 0.2) return; const hh = 1 + (hash2(i, z) < 0.55 ? 1 : 0); for (let k = 1; k <= hh; k++) set(a, y + k, c, hash2(a, c) < 0.5 ? B.MOSSY_BRICK : B.STONE_BRICK); if (hh === 2 && i % 5 === 2) { set(a, y + 3, c, B.STONE_BRICK); } if (i % 6 === 3) set(a, y + hh + 1, c, B.LANTERN); });
      ring(4, 29, (a, c, an, i) => { const t = 7 + ((hash2(i, x, 3) * 4) | 0); let u = a, w = c; for (let k = 1; k <= t; k++) { set(u, y + k, w, B.BURNT_LOG); if (k > 3 && k % 2) { const q = an + k * 1.9; for (let j = 1; j < 4; j++) set(u + Math.cos(q) * j, y + k + (j > 1 ? 1 : 0), w + Math.sin(q) * j, B.BURNT_LOG); } if (k === 4) u += i % 2 ? 1 : -1; } }, 0.5);
      for (let u = -3; u <= 3; u++) for (let w = 0; w <= 5; w++) for (let k = 0; k <= 6; k++) { const e = Math.abs(u) === 3 || w === 5 || w === 0, roof = k > 3 && Math.abs(u) <= 6 - k + 0.5; if (k > 3 ? roof : e && !(w === 0 && Math.abs(u) < 2 && k < 3 && k > 0)) set(x + u, y + k, z - 32 + 5 - w, k > 3 ? B.ROOF_TEAL : hash3(u, k, w) < 0.3 ? B.MOSSY_BRICK : B.STONE_BRICK); else if (k > 0) set(x + u, y + k, z - 32 + 5 - w, 0); } set(x, y + 1, z - 31, B.CHEST); set(x - 2, y + 1, z - 30, B.TORCH);
    } else if (L === 'bahce') {
      ring(10, 25.4, (a, c, an, i) => { const hh = [7, 7, 4, 7, 7, 3, 7, 7, 5, 7][i]; for (let k = 1; k <= hh; k++) set(a, y + k, c, k === 1 || k === hh ? B.GOLD_TRIM : B.MARBLE); if (hh === 7) { set(a, y + 8, c, B.LANTERN); for (const [q, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(a + q, y + 7, c + w, B.MARBLE); } });
      ring(7, 29.5, (a, c, an, i) => { const t = 5 + (i % 3); for (let k = 0; k <= t; k++) set(a, y + k, c, B.BIRCH_LOG); this._blob(set, a, y + t + 1, c, 3.3, 2.2, i % 2 ? B.BLOSSOM_LEAVES : B.CORAL_LEAVES, hash2(a, c)); }, 0.5);
      ring(5, 21.5, (a, c, an, i) => { for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) { set(a + u, y, c + w, B.WATER); set(a + u, y - 1, c + w, B.PRISM_MINT); } if (i % 2) set(a, y, c, B.PRISM_AMBER); }, 0.3); ring(24, 19, (a, c, an, i) => { set(a, y + 1, c, [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE][i % 3], true); });
    } else {
      ring(9, 24.6, (a, c, an, i) => { const hh = [6, 2, 8, 4, 1, 7, 3, 8, 5][i]; for (let k = 1; k <= hh; k++) set(a, y + k, c, k % 4 === 0 ? B.PRISM_BLUE : B.MARBLE); if (hh > 5) set(a, y + hh + 1, c, B.LANTERN); });
      // karaya vurmuş gemi
      const D = Math.hypot(x, z), ux = x / D, uz = z / D; const at = (f, s, k, id) => set(x + ux * f - uz * s, y + k, z + uz * f + ux * s, id); for (let s = -8; s <= 8; s += 0.5) { const w = 3.2 * Math.sqrt(1 - (s / 9) ** 2); for (let f = -w; f <= w; f += 0.5) { const e = Math.abs(f) > w - 0.8; for (let k = -2; k <= (e ? 2 : -2); k++) if (hash3(Math.round(s), k, Math.round(f)) > 0.16) at(30 + f, s, k, k === 2 ? B.OAK_LOG : B.PLANKS); } } for (let k = -1; k < 9; k++) at(30 + k * 0.25, 1, k, B.OAK_LOG); for (let s = -2; s <= 3; s++) for (let k = 4; k < 8; k++) if (hash2(s, k, 4) > 0.25) at(31.6, s, k, B.WOOL_WHITE); at(30, -4, -1, B.CHEST);
      // yıkık köprü
      for (let t = 26; t < p.br; t += 0.5) { const s = Math.floor(t / 5), gap = hash2(s, x, 7) < 0.3 && t > 31 && t < p.br - 8; const yy = Math.round(lerp(y, SEA + 1, clamp((t - 26) / 14))); for (let w = -1.5; w <= 1.5; w += 0.5) { if (gap && t % 5 > 1.4 && t % 5 < 4.2) continue; at(-t, w, yy - y, Math.abs(w) > 1.2 ? B.COBBLE : hash2(Math.round(t), Math.round(w * 2), 3) < 0.35 ? B.MOSS_STONE : B.STONE_BRICK); } if (Math.abs(t % 10) < 0.3) { for (let k = 1; k < 16; k++) for (const w of [-2, 2]) at(-t, w, yy - y - k, B.STONE_BRICK); for (const w of [-2, 2]) { at(-t, w, yy - y + 1, B.STONE_BRICK); if (t % 20 < 1) at(-t, w, yy - y + 2, B.LANTERN); } } }
    }
  }

  // ---- yapılar ----
  _build(p, set, out, ox, oz) {
    const { x, y, z } = p; const r = rng(((x * 7349) ^ (z * 9151) ^ this.seed) >>> 0);
    const disc = (cy, rad, f) => { for (let dz = -Math.ceil(rad); dz <= rad; dz++) for (let dx = -Math.ceil(rad); dx <= rad; dx++) { const d = Math.hypot(dx, dz); if (d <= rad) f(x + dx, cy, z + dz, d, Math.atan2(dz, dx)); } };
    const clear = (rad, h1) => disc(0, rad, (a, _, c) => { for (let k = 1; k <= h1; k++) set(a, y + k, c, 0); });
    switch (p.type) {
      case 'crown': {
        clear(23, 26);
        disc(y, 23, (a, b, c, d, an) => set(a, y, c, d > 21.5 ? B.STONE_BRICK : d > 14 ? (hash2(a, c) < 0.3 ? B.GRASS : B.MOSSY_BRICK) : Math.abs(d - 9) < 0.8 ? B.PRISM_MINT : Math.abs(d - 5) < 0.6 ? B.PRISM_AMBER : (Math.abs(Math.cos(an * 3)) > 0.97 ? B.PRISM_BLUE : B.MARBLE)));
        set(x, y + 1, z, B.ALTAR);
        for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; const px = x + Math.cos(a) * 18, pz = z + Math.sin(a) * 18; const hh = [13, 6, 15, 9, 3, 14, 11, 5, 16][i]; for (let k = 1; k <= hh; k++) { const lean = k * k * 0.028; for (const [q, w] of [[0, 0], [1, 0], [0, 1], [1, 1]]) set(px - Math.cos(a) * lean + q, y + k, pz - Math.sin(a) * lean + w, k === hh ? [B.PRISM_AMBER, B.PRISM_MINT, B.PRISM_BLUE][i % 3] : k % 5 === 0 ? B.RUNE_BRICK : hash3(px, k, pz) < 0.2 ? B.MOSSY_BRICK : B.STONE_BRICK); } }
        for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; set(x + Math.cos(a) * 12, y + 1, z + Math.sin(a) * 12, B.STONE_BRICK); set(x + Math.cos(a) * 12, y + 2, z + Math.sin(a) * 12, B.LANTERN); }
        break;
      }
      case 'altar': {
        if (p.look) { this._look(p, set, disc, clear); break; }
        const M = [[B.MOSSY_BRICK, B.GRASS, B.OAK_LOG, B.LANTERN], [B.SAND_BRICK, B.SAND, B.BONE, B.LANTERN], [B.ICE_BRICK, B.SNOW, B.ICE, B.CRYSTAL_BLOCK], [B.MOSS_STONE, B.SWAMP_GRASS, B.SHROOM_STEM, B.SHROOM_CAP], [B.BASALT_BRICK, B.ASH, B.OBSIDIAN, B.MAGMA], 0, [B.INK_BRICK, B.INK_GRASS, B.INKSTONE, B.INK_LAMP], [B.CLOUDSTONE, B.SKY_GRASS, B.MARBLE, B.PRISM_MINT]][p.biome];
        if (p.realm !== 1) { clear(26, 30); disc(y, 26, (a, b, c, d, an) => set(a, y, c, d > 24.4 ? M[0] : d < 7 ? M[0] : Math.abs(d - 15) < 0.7 || (Math.abs(Math.sin(an * 4)) < 0.09 && d < 24) ? M[0] : M[1])); }
        disc(y + 1, 3.4, (a, b, c, d) => { if (d < 3.4) set(a, y + 1, c, M[0]); }); disc(y + 2, 1.6, (a, b, c) => set(a, y + 2, c, B.RUNE_BRICK)); set(x, y + 3, z, B.ALTAR);
        const n = 8; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; const R = p.realm === 1 ? 24 : 25; const px = x + Math.cos(a) * R, pz = z + Math.sin(a) * (p.realm === 1 ? 14 : R); const hh = 5 + ((hash2(i, x) * 6) | 0); for (let k = 1; k <= hh; k++) { set(px, y + k, pz, M[2]); if (k < 3) for (const [q, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(px + q, y + k, pz + w, M[0]); } set(px, y + hh + 1, pz, M[3]); }
        break;
      }
      case 'waystone': { disc(y, 2.6, (a, b, c) => set(a, y, c, B.MARBLE)); clear(2.6, 7); set(x, y + 1, z, B.RUNE_BRICK); set(x, y + 2, z, B.WAYSTONE); set(x, y + 3, z, B.WAYSTONE); set(x, y + 4, z, B.PRISM_BLUE); break; }
      case 'portal': {
        const brick = p.to === 1 || p.realm === 1 ? B.INK_BRICK : B.CLOUDSTONE, lamp = p.to === 1 || p.realm === 1 ? B.INK_LAMP : B.PRISM_MINT; const alongX = p.realm !== 1;
        const put = (u, k, w, id) => (alongX ? set(x + u, y + k, z + w, id) : set(x + w, y + k, z + u, id));
        for (let u = -5; u <= 5; u++) for (let w = -4; w <= 4; w++) { if (Math.abs(u) + Math.abs(w) < 8) put(u, 0, w, (u + w) & 1 ? brick : B.RUNE_BRICK); for (let k = 1; k < 10; k++) put(u, k, w, 0); }
        for (let k = 1; k <= 8; k++) for (let u = -3; u <= 3; u++) { const e = Math.hypot(u / 3, (k - 4) / 4.2); if (e > 0.98 && e < 1.45) put(u, k, 0, k % 3 === 0 ? B.RUNE_BRICK : brick); else if (e <= 0.98) put(u, k, 0, B.PORTAL); }
        put(-4, 1, 3, brick); put(-4, 2, 3, lamp); put(4, 1, 3, brick); put(4, 2, 3, lamp); put(-4, 1, -3, brick); put(-4, 2, -3, lamp); put(4, 1, -3, brick); put(4, 2, -3, lamp); break;
      }
      case 'arch': {
        clear(5, 10); disc(y, 5, (a, b, c, d) => set(a, y, c, d > 3.6 ? B.STONE_BRICK : B.RUNE_BRICK)); const gem = p.mode === 'd2' ? B.PRISM_AMBER : B.PRISM_MINT;
        for (let k = 1; k <= 7; k++) for (const s of [-3, 3]) { set(x + s, y + k, z, k % 3 ? B.RUNE_BRICK : gem); } for (let s = -3; s <= 3; s++) set(x + s, y + 8, z, s === 0 ? gem : B.RUNE_BRICK); set(x - 4, y + 8, z, B.GOLD_TRIM); set(x + 4, y + 8, z, B.GOLD_TRIM); set(x, y + 9, z, gem); break;
      }
      case 'camp': {
        clear(6, 6); const cl = [B.WOOL_GREEN, B.WOOL_GOLD, B.WOOL_BLUE, B.WOOL_BLACK, B.WOOL_RED][p.biome] ?? B.WOOL_RED;
        for (let k = 0; k < 4; k++) for (let w = -2; w <= 2; w++) { set(x - 3 + k, y + 1 + k, z + w, k === 3 ? B.OAK_LOG : cl); set(x + 3 - k, y + 1 + k, z + w, k === 3 ? B.OAK_LOG : cl); }
        set(x, y + 1, z + 4, B.COBBLE); set(x + 1, y + 1, z + 4, B.COBBLE); set(x - 1, y + 1, z + 4, B.COBBLE); set(x, y + 1, z + 5, B.TORCH); set(x - 1, y + 1, z - 1, B.CHEST); set(x + 1, y + 1, z - 1, B.BED); set(x + 5, y + 1, z + 2, B.HAY); set(x + 5, y + 1, z + 3, B.HAY); set(x + 5, y + 2, z + 2, B.HAY); break;
      }
      case 'tower': {
        const W1 = p.biome === 1 ? B.SAND_BRICK : p.biome === 2 ? B.ICE_BRICK : p.biome === 4 ? B.BASALT_BRICK : B.STONE_BRICK; clear(5, 18);
        for (let k = -3; k <= 13; k++) disc(0, 4.3, (a, b, c, d) => { if (d > 3.3 || k === 0 || k === 7 || k === 13) { if (k > 0 && k < 3 && Math.abs(c - z) < 1 && a > x) return; if (k > 9 && hash3(a, k, c, 6) < 0.25) return; set(a, y + k, c, hash3(a, k, c) < 0.25 ? B.MOSSY_BRICK : W1); } });
        for (let k = 1; k <= 13; k++) { const a = k * 0.75; const sx = x + Math.cos(a) * 2.4, sz = z + Math.sin(a) * 2.4; set(sx, y + k, sz, B.PLANKS); for (let q = 1; q < 4; q++) if (k === 7 || k === 13 || k + q === 7 || k + q === 13) set(sx, y + k + q, sz, 0); }
        set(x, y + 8, z, B.CHEST); set(x, y + 1, z, B.LANTERN); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; set(x + Math.cos(a) * 4, y + 14, z + Math.sin(a) * 4, W1); } set(x, y + 14, z, B.LANTERN); break;
      }
      case 'ruin': {
        const W1 = [B.MOSSY_BRICK, B.SAND_BRICK, B.STONE_BRICK, B.MOSS_STONE, B.BASALT_BRICK][p.biome] ?? B.STONE_BRICK; clear(5, 7);
        for (let u = -4; u <= 4; u++) for (let w = -3; w <= 3; w++) { if (hash2(x + u, z + w, 8) < 0.7) set(x + u, y, z + w, W1); const wall = Math.abs(u) === 4 || Math.abs(w) === 3; if (wall) { const hh = (hash2(x + (u >> 1), z + (w >> 1), 9) * 5) | 0; for (let k = 1; k <= hh; k++) if (!(w === 3 && Math.abs(u) < 2)) set(x + u, y + k, z + w, hash3(x + u, k, z + w) < 0.3 ? B.COBBLE : W1); } }
        set(x - 2, y + 1, z - 1, B.CHEST); set(x + 2, y + 1, z - 2, B.TORCH);
        // mahzen
        for (let u = -3; u <= 3; u++) for (let w = -2; w <= 2; w++) for (let k = -6; k <= -1; k++) { const e = Math.abs(u) === 3 || Math.abs(w) === 2 || k === -6 || k === -1; set(x + u, y + k, z + w, e ? W1 : 0); } for (let k = -5; k <= 0; k++) set(x + 1, y + k, z, 0); set(x + 1, y - 5, z, B.HAY); set(x - 2, y - 5, z, B.CHEST); set(x - 2, y - 5, z + 1, B.TORCH); break;
      }
      case 'inkruin': { const y1 = this.inkHeight(x, 0); for (let u = -4; u <= 4; u++) for (let w = -2; w <= 2; w++) { set(x + u, y1, w, B.INK_BRICK); for (let k = 1; k < 7; k++) set(x + u, y1 + k, w, 0); if (Math.abs(u) === 4 && w !== 0) for (let k = 1; k < 4 + (u > 0 ? 2 : 0); k++) set(x + u, y1 + k, w, B.INK_BRICK); } set(x, y1 + 1, 0, B.CHEST); set(x - 2, y1 + 1, 1, B.INK_LAMP); p.y = y1; break; }
      case 'islechest': { set(x, y + 1, z, 0); let ty = y; for (let k = 8; k >= -3; k--) { const lx = x - ox, lz = z - oz; if (lx >= 0 && lz >= 0 && lx < 16 && lz < 16 && isSolid[out[idx(lx, y + k, lz)]] && out[idx(lx, y + k, lz)] !== B.CORAL_LEAVES) { ty = y + k; break; } } set(x, ty + 1, z, B.CHEST); set(x + 1, ty + 1, z, B.LANTERN); break; }
    }
  }

  /** Uzak görünüm ve harita için kaba yüzey örneği: [yükseklik, renkBlokId] */
  sample(realm, x, z) {
    if (realm === REALM.OVER) { const y = this.height(x, z); const bi = this.biome(x, z); if (y < SEA) return [SEA, bi === 2 ? B.ICE : B.WATER, bi]; if (bi === 4 && Math.hypot(x - this.volcano.x, z - this.volcano.z) < 15) return [66, B.LAVA, bi]; return [y, this.surface(bi, x, z, y)[0], bi]; }
    if (realm === REALM.INK) { if (Math.abs(z) > 36 || Math.abs(x) > 300) return [0, 0, 6]; return [this.inkHeight(x, z), B.INK_GRASS, 6]; }
    for (const e of this.isles) { const d = Math.hypot(x - e.x, z - e.z) + this.a.n2(x / 9, z / 9) * 3.2; if (d < e.r) { let y = e.y; if (!e.big && e !== this.isles[0]) { const s = this.b.n2(x / 13, z / 13), f = 1 - d / e.r; if (s > 0.18 && f > 0.15) y += 3; if (s > 0.42 && f > 0.25) y += 3; } return [y, B.SKY_GRASS, 7]; } }
    return [0, 0, 7];
  }
  spawn(realm = 0) { if (realm === REALM.OVER) return { x: 6.5, y: this.pois[0][0].y + 1.01, z: 9.5 }; if (realm === REALM.INK) return { x: 3.5, y: 45.01, z: 0.5 }; return { x: -4.5, y: 47.01, z: 3.5 }; }
}
