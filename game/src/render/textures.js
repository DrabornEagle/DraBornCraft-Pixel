import * as THREE from 'three';
const GRID = 16;
async function image(src) { // src: url | Blob
  const blob = src instanceof Blob ? src : await (await fetch(src)).blob();
  return createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
function toArray(img, srgb) {
  const S = img.width / GRID; const cv = new OffscreenCanvas(img.width, img.height); const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const n = GRID * GRID, out = new Uint8Array(S * S * 4 * n); const all = cx.getImageData(0, 0, img.width, img.height).data;
  for (let k = 0; k < n; k++) { const ox = (k % GRID) * S, oy = ((k / GRID) | 0) * S; for (let y = 0; y < S; y++) { const a = ((oy + y) * img.width + ox) * 4; out.set(all.subarray(a, a + S * 4), (k * S * S + y * S) * 4); }
    if (srgb) { let r = 0, g = 0, b = 0, c = 0; const o = k * S * S * 4; for (let i = o; i < o + S * S * 4; i += 4) if (out[i + 3] > 127) { r += out[i]; g += out[i + 1]; b += out[i + 2]; c++; } if (c && c < S * S) for (let i = o; i < o + S * S * 4; i += 4) if (out[i + 3] < 128) { out[i] = r / c; out[i + 1] = g / c; out[i + 2] = b / c; } } }
  const t = new THREE.DataArrayTexture(out, S, S, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return { tex: t, canvas: cv, S };
}
/** Doku paketini yükler. files: {albedo, material} url ya da Blob */
export async function loadPack(files, aniso = 1) {
  const [a, m] = await Promise.all([image(files.albedo), image(files.material)]); const A = toArray(a, true), M = toArray(m, false); A.tex.anisotropy = M.tex.anisotropy = aniso; return { albedo: A.tex, material: M.tex, canvas: A.canvas, size: A.S };
}
