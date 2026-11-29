// Procedural PBR texture sets (albedo sRGB, tangent-space normal, roughness). All original, generated at load.
import * as THREE from 'three';
import { makeNoise, tfbm, clamp, rng } from './noise.js';

function canvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }

// fn(u,v,x,y) -> [height 0..1, r,g,b 0..255, roughness 0..1]
function bake(size, fn, normalStrength, repeat) {
  const H = new Float32Array(size * size), A = canvas(size), R = canvas(size), N = canvas(size);
  const ai = A.getContext('2d').createImageData(size, size), ri = R.getContext('2d').createImageData(size, size), ni = N.getContext('2d').createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = fn(x / size, y / size, x, y), i = y * size + x, p = i * 4;
    H[i] = o[0]; ai.data[p] = o[1]; ai.data[p + 1] = o[2]; ai.data[p + 2] = o[3]; ai.data[p + 3] = 255;
    const rr = clamp(o[4], 0, 1) * 255; ri.data[p] = ri.data[p + 1] = ri.data[p + 2] = rr; ri.data[p + 3] = 255;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const l = H[y * size + ((x - 1 + size) % size)], r = H[y * size + ((x + 1) % size)], u = H[((y - 1 + size) % size) * size + x], d = H[((y + 1) % size) * size + x];
    let nx = (l - r) * normalStrength, ny = (u - d) * normalStrength, nz = 1; const il = 1 / Math.hypot(nx, ny, nz);
    const p = (y * size + x) * 4; ni.data[p] = (nx * il * .5 + .5) * 255; ni.data[p + 1] = (ny * il * .5 + .5) * 255; ni.data[p + 2] = (nz * il * .5 + .5) * 255; ni.data[p + 3] = 255;
  }
  A.getContext('2d').putImageData(ai, 0, 0); R.getContext('2d').putImageData(ri, 0, 0); N.getContext('2d').putImageData(ni, 0, 0);
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.repeat.set(repeat, repeat); return t; };
  return { map: mk(A, true), normalMap: mk(N, false), roughnessMap: mk(R, false), canvases: { A, N, R } };
}

export function makeTextures(q) {
  const big = q.tex, mid = Math.max(256, big >> 1);
  const T = {};
  // basalt: layered strata, fractures, lichen specks, wet streaks
  { const n = makeNoise(11), n2 = makeNoise(12), n3 = makeNoise(13), P = 8;
    T.rock = bake(big, (u, v) => {
      const w = tfbm(n2, u * P, v * P, P, 3);
      const strata = Math.abs(Math.sin((v * 6 + w * 1.6 + tfbm(n, u * P * .5, v * P * .5, P * .5, 2) * .8) * Math.PI * 2)) * (.4 + .6 * tfbm(n3, u * P * .5 + 7, v * P * .5, P * .5, 2));
      const ridge = 1 - Math.abs(2 * tfbm(n, u * P * 2, v * P * 2, P * 2, 5) - 1);
      const fine = tfbm(n3, u * P * 8, v * P * 8, P * 8, 3);
      const crack = 0; // contour-style cracks read as map lines; removed
      const h = clamp(ridge * .56 + strata * .14 + fine * .3 - crack * .3, 0, 1);
      const wet = clamp((tfbm(n3, u * P, v * P * .25, P, 3) - .55) * 5, 0, 1);
      const lich = tfbm(n, u * P * 5 + 3, v * P * 5, P * 5, 3) > .68 ? 1 : 0;
      const base = 40 + 44 * h + fine * 16 + strata * 10 - crack * 22;
      let r = base * .92, g = base * .95, b = base * 1.05;
      if (lich) { r = r * .8 + 18; g = g * .9 + 26; b = b * .8 + 12; }
      const dk = 1 - wet * .35; r *= dk; g *= dk; b *= dk;
      return [h, r, g, b, clamp(.88 - wet * .55 - h * .08 + crack * .1, .2, 1)];
    }, 6, 1); }
  // painted steel: olive drab paint, edge wear to bare metal, rust runs, scratches
  { const n = makeNoise(21), n2 = makeNoise(22), sc = rng(23), P = 4, scratches = [];
    for (let i = 0; i < 90; i++) scratches.push([sc(), sc(), sc() * 6.28, .02 + sc() * .08]);
    T.steel = bake(mid, (u, v) => {
      const wear = tfbm(n, u * P * 3, v * P * 3, P * 3, 4), rust = tfbm(n2, u * P * 2, v * P * .5, P * 2, 4);
      let s = 0; for (const k of scratches) { const dx = u - k[0], dy = v - k[1], t = dx * Math.cos(k[2]) + dy * Math.sin(k[2]), d = Math.abs(-dx * Math.sin(k[2]) + dy * Math.cos(k[2])); if (Math.abs(t) < k[3] && d < .0012) s = 1; }
      const bare = wear > .72 || s ? 1 : 0, rs = rust > .62 ? clamp((rust - .62) * 6, 0, 1) : 0;
      let r = 62, g = 66, b = 52; // olive drab
      if (bare) { r = 120; g = 122; b = 126; }
      r = r * (1 - rs) + 92 * rs; g = g * (1 - rs) + 48 * rs; b = b * (1 - rs) + 26 * rs;
      const grime = .85 + tfbm(n2, u * 20, v * 20, 20, 2) * .3; r *= grime; g *= grime; b *= grime;
      return [bare ? .45 : .5 + rs * .1, r, g, b, bare ? .35 : .62 + rs * .3];
    }, 2.5, 1);
    T.steelMetal = bare => bare; }
  // concrete: aggregate, stains, cracks
  { const n = makeNoise(31), n2 = makeNoise(32), P = 6;
    T.concrete = bake(mid, (u, v) => {
      const a = tfbm(n, u * P * 10, v * P * 10, P * 10, 2), st = tfbm(n2, u * P, v * P, P, 4), cr = 0;
      const c = 96 + a * 34 - st * 22 - cr * 18; return [a * .3 + st * .2 - cr * .4 + .5, c, c * .98, c * .95, .9 - st * .15];
    }, 3, 1); }
  // sandbag weave
  { const n = makeNoise(41), P = 4;
    T.fabric = bake(mid, (u, v, x, y) => {
      const wv = (Math.sin(x * 1.6) * Math.sin(y * 1.6)) * .5 + .5, d = tfbm(n, u * P * 4, v * P * 4, P * 4, 3), m = tfbm(n, u * P, v * P, P, 3);
      const c = 96 + d * 40 - m * 30; return [wv * .4 + d * .3, c * 1.02, c * .9, c * .66, .95];
    }, 2, 1); }
  // weathered wood planks
  { const n = makeNoise(51), n2 = makeNoise(52), P = 4;
    T.wood = bake(mid, (u, v) => {
      const plank = Math.floor(v * 6), seam = Math.abs((v * 6) % 1 - .5) > .47 ? 1 : 0, grain = tfbm(n, u * P * 2, (v + plank * .37) * P * 6, P * 2, 3);
      const c = 70 + grain * 50 - seam * 40 + (n2(plank * 3.1, 0) - .5) * 24; return [grain * .5 - seam * .5 + .5, c * 1.05, c * .86, c * .66, .82];
    }, 1.6, 1); }
  // alien chitin: overlapping plates, pores
  { const n = makeNoise(61), n2 = makeNoise(62), P = 6;
    T.chitin = bake(mid, (u, v) => {
      const cell = tfbm(n, u * P * 2, v * P * 2, P * 2, 2), plate = Math.pow(Math.abs(Math.sin((v * 10 + cell) * Math.PI)), .35), pore = tfbm(n2, u * P * 12, v * P * 12, P * 12, 2) > .7 ? 1 : 0;
      const c = 18 + plate * 16 - pore * 10; return [plate * .7 - pore * .3 + .2, c * .9, c * .95, c * 1.25, .32 + pore * .4];
    }, 5, 1); }
  return T;
}
