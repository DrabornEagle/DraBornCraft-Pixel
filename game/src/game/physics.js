import { B, BLOCKS, isSolid, SHAPE, shapeOf } from '../world/blocks.js';
const boxH = (b) => (shapeOf[b] === SHAPE.BOX ? BLOCKS[b].box[4] / 16 : 1);
/** AABB çakışması: b.w yarı genişlik, b.h yükseklik */
export function hits(W, x, y, z, w, h) {
  for (let Y = Math.floor(y); Y <= Math.floor(y + h - 1e-4); Y++) for (let Z = Math.floor(z - w); Z <= Math.floor(z + w - 1e-5); Z++) for (let X = Math.floor(x - w); X <= Math.floor(x + w - 1e-5); X++) { const b = W.get(X, Y, Z); if (isSolid[b] && y < Y + boxH(b)) return true; } return false;
}
/** Gövdeyi ilerletir; basamak çıkar, zemini ve çarpmayı bildirir. */
export function moveBody(W, b, dt, { step = 0, ghost = false } = {}) {
  if (ghost) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.ground = false; return; }
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy), Math.abs(b.vz)) * dt / 0.35)), h = dt / n; b.wall = false; b.stepped = 0; const was = b.ground; b.ground = false;
  for (let i = 0; i < n; i++) {
    const nx = b.x + b.vx * h; if (!hits(W, nx, b.y, b.z, b.w, b.h)) b.x = nx; else if (step && (was || b.ground || b.swim) && stepUp(W, b, nx, b.z, step)) b.x = nx; else { b.vx = 0; b.wall = true; }
    const nz = b.z + b.vz * h; if (!hits(W, b.x, b.y, nz, b.w, b.h)) b.z = nz; else if (step && (was || b.ground || b.swim) && stepUp(W, b, b.x, nz, step)) b.z = nz; else { b.vz = 0; b.wall = true; }
    const ny = b.y + b.vy * h; if (!hits(W, b.x, ny, b.z, b.w, b.h)) b.y = ny; else { if (b.vy < 0) { let g = Math.floor(ny); let best = -1; for (let Z = Math.floor(b.z - b.w); Z <= Math.floor(b.z + b.w - 1e-5); Z++) for (let X = Math.floor(b.x - b.w); X <= Math.floor(b.x + b.w - 1e-5); X++) for (let Y = g; Y <= g + 1; Y++) { const q = W.get(X, Y, Z); if (isSolid[q] && Y + boxH(q) <= b.y + 1e-3) best = Math.max(best, Y + boxH(q)); } if (best >= 0) b.y = best; b.ground = true; b.land = Math.min(b.land ?? 0, b.vy); } b.vy = 0; }
  }
  if (!b.ground && b.vy <= 0 && hits(W, b.x, b.y - 0.04, b.z, b.w, b.h)) b.ground = true;
}
function stepUp(W, b, x, z, s) { for (const q of [0.5, 1.001]) { if (q > s + 0.01) break; const y = Math.floor(b.y + 0.001) + q; if (y - b.y <= s + 0.01 && y > b.y && !hits(W, b.x, y, b.z, b.w, b.h) && !hits(W, x, y, z, b.w, b.h)) { b.stepped += y - b.y; b.y = y; return true; } } return false; }
export function liquidAt(W, x, y, z) { const b = W.get(x, y, z); return b === B.WATER ? 1 : b === B.LAVA ? 2 : 0; }
/** Gövde içinde sıkışınca en yakın boşluğa iter. */
export function unstick(W, b) { if (!hits(W, b.x, b.y, b.z, b.w, b.h)) return; for (let r = 1; r < 40; r++) { if (!hits(W, b.x, b.y + r * 0.5, b.z, b.w, b.h)) { b.y += r * 0.5; return; } } }
/** İki nokta arasında blok var mı */
export function sees(W, ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 0.5) return true; return !W.raycast(ax, ay, az, dx / L, dy / L, dz / L, L - 0.3, (q) => isSolid[q]); }
