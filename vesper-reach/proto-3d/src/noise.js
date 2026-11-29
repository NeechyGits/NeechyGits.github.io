// Seeded value noise and fBm. Original code for this prototype.
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function makeNoise(seed) {
  const r = rng(seed), p = new Uint16Array(512), v = new Float32Array(256);
  const q = []; for (let i = 0; i < 256; i++) { q.push(i); v[i] = r(); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
  for (let i = 0; i < 512; i++) p[i] = q[i & 255];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const X0 = xi & 255, Y0 = yi & 255, X1 = (X0 + 1) & 255, Y1 = (Y0 + 1) & 255;
    const a = v[p[p[X0] + Y0]], b = v[p[p[X1] + Y0]], c = v[p[p[X0] + Y1]], d = v[p[p[X1] + Y1]];
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  };
}
export function fbm(n, x, y, o = 4, lac = 2.03, g = 0.5) { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < o; i++) { s += n(x * f, y * f) * a; t += a; a *= g; f *= lac; } return s / t; }
// tileable fBm on a torus-wrapped lattice (period in lattice units)
export function tfbm(n, x, y, period, o = 4) {
  let s = 0, a = 0.5, f = 1, t = 0;
  for (let i = 0; i < o; i++) {
    const P = period * f, px = x * f, py = y * f;
    const fx = px / P, fy = py / P;
    // bilinear blend of 4 shifted samples makes the result periodic
    const s00 = n(px, py), s10 = n(px - P, py), s01 = n(px, py - P), s11 = n(px - P, py - P);
    const v = (s00 * (1 - fx) + s10 * fx) * (1 - fy) + (s01 * (1 - fx) + s11 * fx) * fy;
    s += v * a; t += a; a *= 0.5; f *= 2;
  }
  return s / t;
}
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, k) => a + (b - a) * k;
export const sstep = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
