import { Gen } from './gen.js';
import { meshChunk } from './mesher.js';
import { CS, H, ckey, SEA, REALM } from './const.js';
import { BLOCKS } from './blocks.js';
import { reliefArrays } from './relief.js';

let gen; const cache = new Map(); const edits = new Map(); // edits: "realm:cx,cz" -> Map(idx,id)
const key = (r, cx, cz) => r + ':' + ckey(cx, cz);
function chunk(r, cx, cz) {
  const k = key(r, cx, cz); let c = cache.get(k); if (c) { cache.delete(k); cache.set(k, c); return c; }
  c = gen.chunk(r, cx, cz); const e = edits.get(k); if (e) for (const [i, id] of e) c[i] = id;
  cache.set(k, c); if (cache.size > 700) cache.delete(cache.keys().next().value); return c;
}
const jobs = {
  init({ seed }) { gen = new Gen(seed); cache.clear(); edits.clear(); },
  edit({ list }) { for (const [r, cx, cz, i, id] of list) { const k = key(r, cx, cz); if (!edits.has(k)) edits.set(k, new Map()); edits.get(k).set(i, id); const c = cache.get(k); if (c) c[i] = id; } },
  reset({ realm }) { for (const k of [...cache.keys()]) if (k.startsWith(realm + ':')) cache.delete(k); for (const k of [...edits.keys()]) if (k.startsWith(realm + ':')) edits.delete(k); },
  mesh({ realm, cx, cz, ver }) {
    const m = meshChunk((dx, dz) => chunk(realm, cx + dx, cz + dz)); const blocks = chunk(realm, cx, cz).slice(); const tr = [blocks.buffer, m.light.buffer];
    for (const k of ['land', 'water']) if (m[k]) tr.push(m[k].pos.buffer, m[k].info.buffer);
    postMessage({ t: 'mesh', realm, cx, cz, ver, blocks, ...m }, tr);
  },
  /** Ufuk ve 3B harita için kaba arazi: yükseklik + renk ızgarası */
  relief({ realm, x0, z0, nx, nz, step, id, real, geo }) {
    const hs = new Uint8Array(nx * nz), cs = new Uint8Array(nx * nz * 3), bi = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * step + (step >> 1), z = z0 + j * step + (step >> 1); let [y, b, bm] = gen.sample(realm, x, z);
      if (real) { const c = chunk(realm, x >> 4, z >> 4), lx = x & 15, lz = z & 15; y = 0; b = 0; for (let t = H - 1; t > 0; t--) { const q = c[(t << 8) | (lz << 4) | lx]; if (q && BLOCKS[q].shape !== 1) { y = t; b = q; break; } } }
      const k = key(realm, x >> 4, z >> 4); const e = !real && edits.get(k) ? cache.get(k) || chunk(realm, x >> 4, z >> 4) : null;
      if (e) { const lx = x & 15, lz = z & 15; for (let t = H - 1; t > 0; t--) { const id2 = e[(t << 8) | (lz << 4) | lx]; if (id2 && BLOCKS[id2].shape !== 1) { y = t; b = id2; break; } } }
      const o = j * nx + i; hs[o] = b ? y : 0; bi[o] = bm; const c = b ? BLOCKS[b].color : 0; const v = 0.92 + ((x * 31 + z * 17) % 7) * 0.022; cs[o * 3] = Math.min(255, (c >> 16 & 255) * v); cs[o * 3 + 1] = Math.min(255, (c >> 8 & 255) * v); cs[o * 3 + 2] = Math.min(255, (c & 255) * v);
    }
    // orman örtüsü lekeleri
    if (realm === REALM.OVER && !real) for (let o = 0; o < nx * nz; o++) if (hs[o] > SEA && [0, 2, 3].includes(bi[o])) { const x = x0 + (o % nx) * step, z = z0 + ((o / nx) | 0) * step; const den = gen.d.fbm(x / 60, z / 60, 2); if (((x * 7919 + z * 104729) >>> 3) % 10 < 1.6 + den * 9) { hs[o] += 4; const c = [0x2f7f42, 0, 0x8fb9bd, 0x1c5a4c][bi[o]]; cs[o * 3] = c >> 16; cs[o * 3 + 1] = c >> 8 & 255; cs[o * 3 + 2] = c & 255; } }
    const G = geo ? reliefArrays({ nx, nz, step, hs, cs, x0, z0 }) : null; postMessage({ t: 'relief', id, realm, x0, z0, nx, nz, step, hs, cs, bi, geo: G }, [hs.buffer, cs.buffer, bi.buffer, ...(G ? [G.P.buffer, G.N.buffer, G.C.buffer, G.I.buffer] : [])]);
  },
};
onmessage = (e) => jobs[e.data.t](e.data);
