// Environment: the Hollow (gorge), Relay Aster (player base), Relay Birch (far tower), sky, atmosphere, collision.
import * as THREE from 'three';
import { makeNoise, fbm, clamp, sstep, rng } from './noise.js';

const nA = makeNoise(101), nB = makeNoise(102), nC = makeNoise(103);
export const GORGE = { near: -18, far: -60, depth: -95, mid: -39 };
const NEAR_W = 20, FAR_W = 18;
const nearEdge = x => { const e = GORGE.near + (fbm(nA, x * .025, 3.1, 3) - .5) * 7, k = sstep(24, 15, Math.abs(x)); return Math.min(e, e + (-18.2 - e) * k); }; // kept clear of the deck
const farEdge = x => GORGE.far + (fbm(nA, x * .025, 9.7, 3) - .5) * 7;
function plateau(x, z, far) { return (far ? 3 : 0) + (fbm(nB, x * .03, z * .03, 4) - .5) * 2.4 + (fbm(nC, x * .2, z * .2, 2) - .5) * .25; }
function profile(t, x) { // 0 at rim -> 1 at floor; terraced with ledges and ribs
  const terr = t + .07 * Math.sin(t * Math.PI * 9 + fbm(nA, x * .05, t * 3, 2) * 4) * (1 - t) * (.5 + fbm(nC, x * .03, t * 2, 2));
  return Math.pow(clamp(terr, 0, 1), .85);
}
export function heightAt(x, z) {
  const ne = nearEdge(x), fe = farEdge(x);
  let yN, yF;
  { const d = ne - z; const p0 = plateau(x, z, false); if (d <= 0) yN = p0; else { const t = clamp(d / NEAR_W, 0, 1), rib = ((fbm(nC, x * .16, d * .05, 3) - .5) * 9 + (fbm(nB, x * .5, d * .2, 2) - .5) * 2) * Math.sin(Math.PI * t); yN = p0 + (GORGE.depth - p0) * profile(t, x) + rib; } }
  { const d = z - fe; const p0 = plateau(x, z, true); if (d <= 0) yF = p0; else { const t = clamp(d / FAR_W, 0, 1), rib = ((fbm(nC, x * .16 + 40, d * .05, 3) - .5) * 9 + (fbm(nB, x * .5 + 40, d * .2, 2) - .5) * 2) * Math.sin(Math.PI * t); yF = p0 + (GORGE.depth - p0) * profile(t, x + 70) + rib; } }
  const floor = GORGE.depth + (fbm(nB, x * .05, z * .05, 3) - .5) * 4;
  return Math.max(yN, yF, floor);
}
// z on the near wall at a given height (for climbing enemies)
export function nearWallZ(x, y) { let lo = GORGE.mid, hi = nearEdge(x) + 1; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (heightAt(x, m) > y) hi = m; else lo = m; } return (lo + hi) / 2; }
export function normalAt(x, z) { const e = .4, hx = heightAt(x + e, z) - heightAt(x - e, z), hz = heightAt(x, z + e) - heightAt(x, z - e); return new THREE.Vector3(-hx, 2 * e, -hz).normalize(); }
export const rimY = x => plateau(x, nearEdge(x) + .5, false);
export const farRimY = x => plateau(x, farEdge(x) - .5, true);

export const boxes = []; // collision AABBs {min:Vector3,max:Vector3}
export const solids = []; // meshes used for bullet raycasts
// scale each BoxGeometry face's UVs by its real size so textures keep a constant world density
export function boxGeo(sx, sy, sz, tile = 1.5) { const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv; const dims = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); } return g; }
export const farWallZ = (x, y) => { let lo = farEdge(x) - 1, hi = GORGE.mid; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (heightAt(x, m) > y) lo = m; else hi = m; } return (lo + hi) / 2; };
function addBox(cx, cy, cz, sx, sy, sz) { boxes.push({ min: new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2), max: new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2) }); }

export function buildWorld(scene, T, q, A) {
  const W = {};
  const mats = {
    rock: new THREE.MeshStandardMaterial({ map: T.rock.map, normalMap: T.rock.normalMap, roughnessMap: T.rock.roughnessMap, vertexColors: true, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(1, 1) }),
    steel: new THREE.MeshStandardMaterial({ map: T.steel.map, normalMap: T.steel.normalMap, roughnessMap: T.steel.roughnessMap, metalness: .75, roughness: 1 }),
    concrete: new THREE.MeshStandardMaterial({ map: T.concrete.map, normalMap: T.concrete.normalMap, roughnessMap: T.concrete.roughnessMap, roughness: 1 }),
    fabric: new THREE.MeshStandardMaterial({ map: T.fabric.map, normalMap: T.fabric.normalMap, roughnessMap: T.fabric.roughnessMap, roughness: 1, color: 0xd8cdb0 }),
    wood: new THREE.MeshStandardMaterial({ map: T.wood.map, normalMap: T.wood.normalMap, roughnessMap: T.wood.roughnessMap, roughness: 1 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: .6, metalness: .6 }),
    red: new THREE.MeshStandardMaterial({ map: T.steel.map, normalMap: T.steel.normalMap, roughnessMap: T.steel.roughnessMap, color: 0xb24a3a, metalness: .5, roughness: 1 }),
  };
  W.mats = mats;
  if (A) { // scanned CC0 material sets replace the procedural ones (assets/PROVENANCE.md)
    const S = A.sets, use = (m, s, opt = {}) => { m.map = s.map; m.normalMap = s.nor; m.roughnessMap = s.arm; m.aoMap = s.arm; Object.assign(m, opt); m.needsUpdate = true; };
    use(mats.rock, S.cliff, { normalScale: new THREE.Vector2(1.3, 1.3), color: new THREE.Color(.42, .5, .68) }); // sandstone scan pulled toward cold basalt use(mats.steel, S.metal, { metalnessMap: S.metal.arm, metalness: 1, color: new THREE.Color(0x8f9688) });
    use(mats.concrete, S.concrete, { color: new THREE.Color(0x7c8086), normalScale: new THREE.Vector2(1.8, 1.8) }); use(mats.wood, S.wood, { color: new THREE.Color(0xb4a896) }); use(mats.red, S.metal, { metalnessMap: S.metal.arm, metalness: 1 });
    // terrain: scanned cliff on steep faces (sampled at two scales to hide tiling), scanned rocky ground on the flats
    mats.rock.onBeforeCompile = sh => { sh.uniforms.tG = { value: S.ground.map }; sh.uniforms.tGN = { value: S.ground.nor };
      sh.vertexShader = 'attribute float top;varying float vTop;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTop = top;');
      sh.fragmentShader = 'uniform sampler2D tG;uniform sampler2D tGN;varying float vTop;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', 'vec4 sampledDiffuseColor = mix(mix(texture2D(map, vMapUv), texture2D(map, vMapUv * .31 + vec2(.37, .11)), .45), texture2D(tG, vMapUv * 2.6), vTop);\ndiffuseColor *= sampledDiffuseColor;')
        .replace('#include <normal_fragment_maps>', 'vec3 mapN = mix(mix(texture2D(normalMap, vNormalMapUv).xyz, texture2D(normalMap, vNormalMapUv * .31 + vec2(.37, .11)).xyz, .45), texture2D(tGN, vNormalMapUv * 2.6).xyz, vTop) * 2.0 - 1.0;\nmapN.xy *= normalScale;\nnormal = normalize(tbn * mapN);'); }; }
  // ---- terrain ----
  const SX = 220, SZ = 150, cz = -20, res = q.terrain; // metres per vertex
  const g = new THREE.PlaneGeometry(SX, SZ, Math.round(SX / res), Math.round(SZ / res)); g.rotateX(-Math.PI / 2); g.translate(0, 0, cz);
  const pos = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = heightAt(x, z); pos.setY(i, y);
    const side = z > GORGE.mid ? 1 : -1; uv.setXY(i, x / 7, (z + side * y) / 7); // cliff-following UVs: no vertical stretching
    const depth = sstep(-10, GORGE.depth, y), top = y > -1.5 ? 1 : 0;
    const dust = top * (.85 + fbm(nC, x * .1, z * .1, 2) * .3), c = top ? dust : (1 - depth * .3) * (.72 + .5 * fbm(nB, x * .03, y * .09, 3)); // strata and staining break up the wall
    col[i * 3] = c * (top ? 1.0 : .97); col[i * 3 + 1] = c * (top ? 1.0 : .98); col[i * 3 + 2] = c * (top ? .97 : 1.04);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  { const nrm = g.attributes.normal, top = new Float32Array(pos.count); for (let i = 0; i < pos.count; i++) top[i] = sstep(.72, .93, nrm.getY(i)); g.setAttribute('top', new THREE.BufferAttribute(top, 1)); }
  const terrain = new THREE.Mesh(g, mats.rock); terrain.receiveShadow = true; terrain.castShadow = true; terrain.name = 'terrain'; scene.add(terrain); solids.push(terrain); W.terrain = terrain;

  // ---- boulders and spires along both rims and on cliff ledges (noise-deformed icosahedra, instanced) ----
  if (!A) { const geo = new THREE.IcosahedronGeometry(1, 3), p = geo.attributes.position, nn = makeNoise(77);
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = .75 + fbm(nn, v.x * 1.7 + 3, v.y * 1.7 + v.z * 1.3, 4) * .6; v.multiplyScalar(k); p.setXYZ(i, v.x, v.y * .8, v.z); }
    geo.computeVertexNormals(); const N = 90, im = new THREE.InstancedMesh(geo, mats.rock, N), m4 = new THREE.Matrix4(), r = rng(78), e = new THREE.Euler(), qq = new THREE.Quaternion(), col = new THREE.Color();
    let k = 0; while (k < N) { const far = r() < .5, x = (r() - .5) * 200, onRim = r() < .6; let z, y, s;
      if (onRim) { z = far ? farEdge(x) - 1 - r() * 14 : nearEdge(x) + 1.5 + r() * 18; if (!far && Math.abs(x) < 17 && z < 6) continue; y = heightAt(x, z); s = .6 + r() * 2.2; }
      else { const yy = -15 - r() * 70; z = far ? farWallZ(x, yy) + 1 : nearWallZ(x, yy) - 1; y = yy; s = 1.5 + r() * 3.5; }
      e.set(r() * 6, r() * 6, r() * 6); qq.setFromEuler(e); m4.compose(new THREE.Vector3(x, y - s * .25, z), qq, new THREE.Vector3(s * (1 + r()), s * (onRim && r() < .3 ? 2.6 : 1), s * (1 + r() * .5))); im.setMatrixAt(k, m4); im.setColorAt(k, col.setScalar(.75 + r() * .3)); k++; }
    im.castShadow = im.receiveShadow = true; scene.add(im); solids.push(im); }
  if (A) { // scanned rock: outcrops and pillars for silhouette, boulders for the mid scale; kept out of the climbing lanes so threats stay readable
    const r = rng(91), m4 = new THREE.Matrix4(), e = new THREE.Euler(), qq = new THREE.Quaternion();
    const inst = (model, list, shadow = true) => { const im = new THREE.InstancedMesh(model.geo, model.mat, list.length); list.forEach((t, i) => { e.set(t.rx || 0, t.ry || 0, t.rz || 0); qq.setFromEuler(e); m4.compose(new THREE.Vector3(t.x, t.y, t.z), qq, new THREE.Vector3(t.sx ?? t.s, t.sy ?? t.s, t.sz ?? t.s)); im.setMatrixAt(i, m4); }); im.castShadow = shadow; im.receiveShadow = true; scene.add(im); solids.push(im); return im; };
    W.inst = inst; for (const k of ['cliff', 'boulderA', 'boulderB']) A.models[k].mat.color.set(0xa2a7b4);
    const cl = [];
    for (let i = 0; i < 12; i++) { const far = i % 2 === 0, x = -100 + r() * 200; if (!far && Math.abs(x) < 26) continue; const z = far ? farEdge(x) - 5 - r() * 12 : nearEdge(x) + 6 + r() * 14; cl.push({ x, y: heightAt(x, z) - 1.2, z, ry: Math.atan2(-x, -10 - z) + (r() - .5) * .9, /* the scan is an open shell (face normal about +y+z): turn its face toward the deck, or its culled back shows as flecks */ s: .6 + r() * .8, sy: .9 + r() * 1.1 }); }
    for (let i = 0; i < 12; i++) { const far = i % 2 === 0; let x = -105 + r() * 210; if (far ? (x > -18 && x < 46) : Math.abs(x) < 30) x = far ? (r() < .5 ? -22 - r() * 70 : 50 + r() * 50) : (x < 0 ? -34 - r() * 60 : 34 + r() * 60);
      const yy = -10 - r() * 55, z = far ? farWallZ(x, yy) : nearWallZ(x, yy); const j = r(), rz = 1.25 + r() * .5, ry = (far ? 0 : Math.PI) - Math.atan2(-.04 * Math.cos(rz) - .43 * Math.sin(rz), .49) + (j - .5) * .8; // open-shell scan on its side: keep its face toward the gorge (same draws as before)
      cl.push({ x, y: yy, z: z + (far ? -1.5 : 1.5), ry, rz, rx: (r() - .5) * .4, s: .8 + r() * .9 }); }
    inst(A.models.cliff, cl);
    for (const [k, n] of [['boulderA', 26], ['boulderB', 26]]) { const bl = []; while (bl.length < n) { const far = r() < .5, x = (r() - .5) * 190, mode = r(); let z, y, s;
        if (mode < .65) { z = far ? farEdge(x) - .5 - r() * 16 : nearEdge(x) + 1 + r() * 20; if (!far && Math.abs(x) < 17.5 && z < 7) continue; y = heightAt(x, z); s = .6 + r() * 2.4; if (!far && z > -17 && s > 1.2) addBox(x, y + s * .3, z, s * 1.2, s * .9, s * 1.2); }
        else { const yy = -20 - r() * 70; z = far ? farWallZ(x, yy) + .6 : nearWallZ(x, yy) - .6; y = yy; s = 1.5 + r() * 3; }
        bl.push({ x, y: y - s * .15, z, rx: (r() - .5) * .6, ry: r() * 6.28, rz: (r() - .5) * .6, s, sy: s * (.8 + r() * .6) }); } inst(A.models[k], bl, k === 'boulderA'); }
    // vegetation: ferns (tinted, faintly bioluminescent), dead snags on the rims, glowing bulb stalks (original, procedural)
    { const fm = A.models.fern.mat.clone(); fm.color.set(0x7fd8c8); fm.emissive = new THREE.Color(0x0c3a34); fm.emissiveIntensity = .5; fm.metalness = 0; fm.metalnessMap = null; const fl = [];
      while (fl.length < 34) { const far = false, x = (r() - .5) * 90, z = far ? farEdge(x) - .6 - r() * 9 : nearEdge(x) + .8 + r() * 14; if (!far && Math.abs(x) < 16.5 && z < 6) continue; fl.push({ x, y: heightAt(x, z) - .02, z, ry: r() * 6.28, s: .7 + r() * 1.1 }); }
      const im = inst({ geo: A.models.fern.geo, mat: fm }, fl, false); solids.pop();
      const tl = []; while (tl.length < 12) { const far = r() < .6, x = (r() - .5) * 170, z = far ? farEdge(x) - 2 - r() * 12 : nearEdge(x) + 4 + r() * 16; if (!far && Math.abs(x) < 20) continue; const s = 1.4 + r() * 1.6; tl.push({ x, y: heightAt(x, z) + s * 1.4, z, rz: Math.PI / 2 + (r() - .5) * .3, ry: r() * 6.28, s, sy: s * 1.3, sz: s * 1.3 }); }
      // dead snags: original procedural trunks (the scanned trunk did not survive decimation)
      { const tg = new THREE.CylinderGeometry(.05, .2, 1, 7, 6); tg.translate(0, .5, 0); const tp = tg.attributes.position; for (let i = 0; i < tp.count; i++) { const yy = tp.getY(i); tp.setX(i, tp.getX(i) + Math.sin(yy * 5) * .06 * yy); tp.setZ(i, tp.getZ(i) + Math.cos(yy * 3.7) * .05 * yy); } tg.computeVertexNormals();
        const tm = mats.wood.clone(); tm.color.set(0x6a6258); const trunks = [], limbs = [];
        for (const t of tl) { const hgt = 3 + r() * 4; trunks.push({ x: t.x, y: t.y - t.s * 1.4 - .2, z: t.z, ry: t.ry, rz: (r() - .5) * .25, s: hgt * .35, sy: hgt });
          for (let b = 0; b < 3; b++) { const by = hgt * (.45 + r() * .4), a = r() * 6.28; limbs.push({ x: t.x + Math.cos(a) * .1, y: t.y - t.s * 1.4 + by, z: t.z + Math.sin(a) * .1, ry: -a, rz: .9 + r() * .5, s: .16 * hgt * .35, sy: hgt * (.18 + r() * .2) }); } }
        inst({ geo: tg, mat: tm }, trunks); solids.pop();
        if (q.limbs) { inst({ geo: tg, mat: tm }, limbs, false); solids.pop(); } } // trial option (&qo=limbs:1): off until a capture shows it helps
      const stalk = new THREE.CylinderGeometry(.012, .03, 1, 5); stalk.translate(0, .5, 0); const bulb = new THREE.SphereGeometry(.07, 10, 8); bulb.translate(0, 1.02, 0);
      const sm = new THREE.MeshStandardMaterial({ color: 0x0a1414, roughness: .7 }), bm = new THREE.MeshStandardMaterial({ color: 0x021010, emissive: 0x3dffe0, emissiveIntensity: 3.2, roughness: .3 }), sl = [];
      while (sl.length < 150) { const far = r() < .5, x = (r() - .5) * 170, onWall = r() < .3; let z, y; if (onWall) { y = -4 - r() * 40; z = far ? farWallZ(x, y) + .1 : nearWallZ(x, y) - .1; } else { z = far ? farEdge(x) - .3 - r() * 8 : nearEdge(x) + .4 + r() * 12; if (!far && Math.abs(x) < 16 && z < 6) continue; y = heightAt(x, z); }
        const s = .5 + r() * 1.3; sl.push({ x, y: y - .05, z, rx: (r() - .5) * .5, rz: (r() - .5) * .5, s: s * .8, sy: s }); }
      for (const [gg, mm] of [[stalk, sm], [bulb, bm]]) { inst({ geo: gg, mat: mm }, sl, false); solids.pop(); } }
  }
  // ---- Relay Aster: deck, edge defences, watchtower ----
  const base = new THREE.Group(); scene.add(base); W.base = base;
  const box = (mat, sx, sy, sz, x, y, z, collide = true, ry = 0, tile) => { const m = new THREE.Mesh(boxGeo(sx, sy, sz, tile || (mat === mats.concrete ? 2.5 : mat === mats.wood ? 1.2 : 1.5)), mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; base.add(m); solids.push(m); if (collide && !ry) addBox(x, y, z, sx, sy, sz); else if (collide) { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)); addBox(x, y, z, sx * c + sz * s, sy, sx * s + sz * c); } return m; };
  const deckY = Math.max(...[-12, 0, 12].map(x => heightAt(x, -6))) + .02;
  W.deckY = deckY;
  box(mats.concrete, 30, .6, 22.6, 0, deckY - .3, -7.0); // deck runs out to the lip of the Hollow (z -18.3)
  W.edgeZ = -18.3; W.gaps = [-7.5, .5, 8.5];
  for (let x = -13; x <= 13; x += 3.25) { const br = new THREE.Mesh(boxGeo(.2, 1.2, 1.2), mats.steel); br.position.set(x, deckY - 1.0, -17.6); br.rotation.x = .6; br.castShadow = true; base.add(br); } // overhang brackets
  // sandbag wall along the cliff edge (instanced, slightly irregular)
  { const bag = new THREE.CapsuleGeometry(.22, .5, 4, 10); bag.rotateZ(Math.PI / 2); bag.scale(1, .55, .8);
    const N = 2 * 46, im = new THREE.InstancedMesh(bag, mats.fabric, N), m4 = new THREE.Matrix4(), r = rng(7), e = new THREE.Euler(), qq = new THREE.Quaternion();
    let k = 0; const gap = x => [-7.5, .5, 8.5].some(g => Math.abs(x - g) < 1.5);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 46; i++) { const x = -14.5 + i * .64 + (row % 2) * .32, z = -18.0 + (r() - .5) * .06; if (gap(x)) { im.setMatrixAt(k++, new THREE.Matrix4().makeScale(0, 0, 0)); continue; } e.set((r() - .5) * .1, (r() - .5) * .25, (r() - .5) * .08); qq.setFromEuler(e); m4.compose(new THREE.Vector3(x, deckY + .14 + row * .26, z), qq, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(k++, m4); }
    im.castShadow = im.receiveShadow = true; base.add(im); solids.push(im);
    // sandbag runs between firing gaps; each gap has a waist rail so you can stand at the lip and look down the wall
    const runs = [[-15, -9], [-6, -1], [2, 7], [10, 15]]; for (const [a, b] of runs) addBox((a + b) / 2, deckY + .28, -18.0, b - a, .56, .7);
    for (const gx of [-7.5, .5, 8.5]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 3, 8), mats.dark); rail.rotation.z = Math.PI / 2; rail.position.set(gx, deckY + .95, -18.22); base.add(rail);
      for (const px of [gx - 1.45, gx + 1.45]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .95, 8), mats.dark); post.position.set(px, deckY + .47, -18.22); base.add(post); }
      addBox(gx, deckY + .5, -18.22, 3, 1.0, .08); } }
  // jersey barriers and crates, fuel drums, generator, antenna
  if (!A) {
  const jb = new THREE.Shape(); jb.moveTo(-.3, 0); jb.lineTo(.3, 0); jb.lineTo(.3, .08); jb.lineTo(.1, .3); jb.lineTo(.08, .82); jb.lineTo(-.08, .82); jb.lineTo(-.1, .3); jb.lineTo(-.3, .08); jb.closePath();
  const jbg = new THREE.ExtrudeGeometry(jb, { depth: 2.8, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }); jbg.translate(0, 0, -1.4); jbg.rotateY(Math.PI / 2);
  for (const [x, z, ry] of [[-15.2, -10, Math.PI / 2], [15.2, -10, Math.PI / 2], [-15.2, -4, Math.PI / 2], [15.2, -4, Math.PI / 2], [-6, 3.2, 0], [6, 3.2, 0]]) { const m = new THREE.Mesh(jbg, mats.concrete); m.position.set(x, deckY, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; base.add(m); solids.push(m); const c = Math.abs(Math.cos(ry)); addBox(x, deckY + .41, z, c ? 2.8 : .6, .82, c ? .6 : 2.8); }
  box(mats.wood, 1.2, 1.2, 1.2, -9, deckY + .6, -2); box(mats.wood, 1.2, 1.2, 1.2, -9, deckY + 1.8, -2.1, true); box(mats.wood, 1.2, 1.2, 1.2, -7.7, deckY + .6, -2.4, true, .3);
  box(mats.steel, 2.4, 1.3, 1.1, 8.5, deckY + .65, -1.5); box(mats.steel, 1.1, 1.1, 1.1, 10.2, deckY + .55, -2.2, true, -.4);
  { const drum = new THREE.CylinderGeometry(.3, .3, .9, 24); for (const [x, z] of [[-11.5, -12.5], [-10.9, -12.6], [-11.2, -11.9]]) { const m = new THREE.Mesh(drum, mats.red); m.position.set(x, deckY + .45, z); m.castShadow = m.receiveShadow = true; base.add(m); solids.push(m); addBox(x, deckY + .45, z, .6, .9, .6); } }
  }
  if (A) { const M = A.models, put = (name, x, z, ry = 0, s = 1, y = deckY, collide = true) => { const md = M[name], m = new THREE.Mesh(md.geo, md.mat); m.position.set(x, y - md.min.y * s, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; base.add(m); solids.push(m);
      if (collide) { const sx = (md.max.x - md.min.x) * s, sy = (md.max.y - md.min.y) * s, sz = (md.max.z - md.min.z) * s, c = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)); addBox(x, y + sy / 2, z, sx * c + sz * sn, sy, sx * sn + sz * c); } return m; };
    for (const [x, z, ry] of [[-15.2, -10, Math.PI / 2], [15.2, -10, Math.PI / 2], [-15.2, -4, Math.PI / 2], [15.2, -4, Math.PI / 2], [-15.2, -7, Math.PI / 2], [15.2, -7, Math.PI / 2], [-6, 3.2, 0], [6, 3.2, 0], [-4.1, 3.2, .05], [4.1, 3.2, -.04], [-7.9, 3.2, 0], [7.9, 3.2, 0]]) put('barrier', x, z, ry, 1.2);
    // crate stack (collision is one 1.2 m block at -9,-2), flat crates, ammo boxes, barrels, jerrycans
    addBox(-9, deckY + .6, -2, 1.2, 1.2, 1.2);
    put('crateA', -9, -2.27, 0, 1, deckY, false); put('crateA', -9, -1.74, .03, 1, deckY, false); put('crateA', -9.02, -2.25, -.04, 1, deckY + .46, false); put('crateA', -8.98, -1.72, .02, 1, deckY + .46, false); put('crateA', -9, -2, 1.5, 1, deckY + .92, false);
    put('crateB', -7.2, -2.6, .3, 1); put('crateB', -7.25, -2.55, .1, 1, deckY + .3, false); put('ammo', -8.9, -1.9, .4, 1.4, deckY + 1.38, false); put('ammo', -7.3, -2.4, 1.2, 1.4, deckY + .6, false); put('ammo', -6.2, -1.6, .2, 1.4);
    put('crateA', 8.5, -1.6, .1, 1.3); put('crateA', 8.5, -1.6, .2, 1.3, deckY + .6, false); put('crateB', 10.3, -2.3, -.4, 1); put('crateA', 9.9, -.4, 1.3, 1.1);
    for (const [x, z] of [[-11.5, -12.5], [-10.8, -12.6], [-11.2, -11.8], [12.6, -5], [13.2, -5.6]]) put('barrel', x, z, x * 3, 1);
    for (const [x, z, ry] of [[4.9, -8.2, .3], [5.3, -8.35, -.5], [2.2, -8.5, 1.4], [-10.2, -11.4, .2]]) put('jerry', x, z, ry, 1);
    // deck markings: hazard strip at the lip and expansion joints (painted, original)
    { const hc = document.createElement('canvas'); hc.width = 256; hc.height = 32; const hg = hc.getContext('2d'); hg.fillStyle = '#b8962a'; hg.fillRect(0, 0, 256, 32); hg.fillStyle = '#15151a'; for (let i = -1; i < 9; i++) { hg.beginPath(); hg.moveTo(i * 32, 32); hg.lineTo(i * 32 + 16, 32); hg.lineTo(i * 32 + 48, 0); hg.lineTo(i * 32 + 32, 0); hg.fill(); }
      hg.globalAlpha = .35; for (let i = 0; i < 300; i++) { hg.fillStyle = Math.random() < .5 ? '#000' : '#6a6a60'; hg.fillRect(Math.random() * 256, Math.random() * 32, 2 + Math.random() * 10, 1 + Math.random() * 2); }
      const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace; ht.wrapS = THREE.RepeatWrapping; ht.repeat.set(12, 1); const hm = new THREE.MeshStandardMaterial({ map: ht, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2 });
      const hz = new THREE.Mesh(new THREE.PlaneGeometry(30, .35), hm); hz.rotation.x = -Math.PI / 2; hz.position.set(0, deckY + .004, -17.35); hz.receiveShadow = true; base.add(hz);
      const jm = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 }); for (const x of [-10, -5, 0, 5, 10]) { const j = new THREE.Mesh(new THREE.PlaneGeometry(.05, 22.6), jm); j.rotation.x = -Math.PI / 2; j.position.set(x, deckY + .003, -7); base.add(j); }
      for (const z of [-12.6, -7, -1.4]) { const j = new THREE.Mesh(new THREE.PlaneGeometry(30, .05), jm); j.rotation.x = -Math.PI / 2; j.position.set(0, deckY + .003, z); base.add(j); } }
  }
  // generator with status panel (emissive) — the thing the swarm goes for
  { const gen = box(mats.steel, 2.2, 1.4, 1.4, 3.5, deckY + .7, -9.5); const panel = new THREE.Mesh(new THREE.PlaneGeometry(.6, .3), new THREE.MeshStandardMaterial({ color: 0x111, emissive: 0x33ff99, emissiveIntensity: 1.1 })); panel.position.set(3.5, deckY + 1.0, -8.79); base.add(panel); W.genPanel = panel; W.generator = new THREE.Vector3(3.5, deckY + .7, -9.5);
    for (const sx of [-.8, .8]) { const sk = new THREE.Mesh(boxGeo(.14, .12, 1.7), mats.dark); sk.position.set(3.5 + sx, deckY + .06, -9.5); sk.castShadow = true; base.add(sk); } gen.position.y += .1;
    { const ex = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .7, 12), mats.dark); ex.position.set(4.35, deckY + 1.75, -9.9); ex.castShadow = true; base.add(ex); const cap = new THREE.Mesh(new THREE.CylinderGeometry(.09, .06, .12, 12), mats.dark); cap.position.set(4.35, deckY + 2.14, -9.9); base.add(cap);
      const vc = document.createElement('canvas'); vc.width = 64; vc.height = 64; const vg = vc.getContext('2d'); vg.fillStyle = '#2a2c2a'; vg.fillRect(0, 0, 64, 64); vg.fillStyle = '#050505'; for (let i = 0; i < 8; i++) vg.fillRect(4, 4 + i * 7.5, 56, 4); const vt = new THREE.CanvasTexture(vc); vt.colorSpace = THREE.SRGBColorSpace;
      for (const [x, z, ry] of [[3.0, -8.79, 0], [4.61, -9.5, Math.PI / 2]]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(.8, .6), new THREE.MeshStandardMaterial({ map: vt, roughness: .6, metalness: .6 })); v.position.set(x, deckY + .85, z); v.rotation.y = ry; base.add(v); }
      const hb = new THREE.Mesh(new THREE.TorusGeometry(.5, .025, 6, 16, Math.PI), mats.dark); hb.position.set(3.5, deckY + 1.5, -9.5); base.add(hb);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(2.4, deckY + .3, -9.6), new THREE.Vector3(1, deckY + .03, -10), new THREE.Vector3(-2, deckY + .03, -10.6), new THREE.Vector3(-3.9, deckY + .05, -11)]), 24, .025, 6), mats.dark); cable.castShadow = true; base.add(cable); }
    const gl = new THREE.PointLight(0x55ffaa, 1.2, 5, 2); gl.position.set(3.5, deckY + 1.1, -8.4); base.add(gl); }
  // antenna mast with blinking beacon
  { const mast = new THREE.Mesh(new THREE.CylinderGeometry(.06, .1, 14, 8), mats.dark); mast.position.set(-4, deckY + 7, -11); mast.castShadow = true; base.add(mast); addBox(-4, deckY + 7, -11, .25, 14, .25);
    const bea = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), new THREE.MeshStandardMaterial({ color: 0x200, emissive: 0xff2010, emissiveIntensity: 0 })); bea.position.set(-4, deckY + 14.1, -11); base.add(bea); W.beacon = bea;
    for (const a of [0, 2.1, 4.2]) { const gy = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, 15, 3), mats.dark); gy.position.set(-4 + Math.cos(a) * 3.2, deckY + 6.8, -11 + Math.sin(a) * 3.2); gy.lookAt(-4, deckY + 14, -11); gy.rotateX(Math.PI / 2); base.add(gy); } }
  // watchtower: four legs, braced, stair ramp, cabin floor 4.6 m up, half walls (walkable)
  { const tx = 10, tz = -12, fy = deckY + 4.6; W.towerFloor = fy;
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.18, 4.6, .18), mats.steel); l.position.set(tx + dx, deckY + 2.3, tz + dz); l.castShadow = true; base.add(l); solids.push(l); addBox(tx + dx, deckY + 2.3, tz + dz, .18, 4.6, .18); }
    for (const s of [-1, 1]) for (const h of [1.2, 3.2]) { const br = new THREE.Mesh(new THREE.BoxGeometry(3.4, .08, .08), mats.steel); br.position.set(tx, deckY + h, tz + s * 1.6); br.rotation.z = s * .55; base.add(br); }
    box(mats.wood, 3.6, .15, 3.6, tx, fy, tz);
    for (const [sx, sz, x, z] of [[3.6, .1, tx, tz - 1.8], [.1, 3.6, tx + 1.8, tz], [.1, 3.6, tx - 1.8, tz]]) box(mats.wood, sx, 1.0, sz, x, fy + .55, z);
    box(mats.wood, 1.2, 1.0, .1, tx + 1.2, fy + .55, tz + 1.8);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.1, 4), mats.steel); roof.position.set(tx, fy + 3.1, tz); roof.rotation.y = Math.PI / 4; roof.castShadow = true; base.add(roof);
    for (const [dx, dz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.1, 2.5, .1), mats.steel); p.position.set(tx + dx, fy + 1.3, tz + dz); base.add(p); }
    // stairs: 15 steps from the deck to the cabin opening on the +z side
    for (let i = 0; i < 15; i++) { const y = deckY + (i + 1) * (4.6 / 15); box(mats.steel, 1.0, .08, .5, tx - .9 + 0, y - .04, tz + 1.8 + 6 - i * .4 - .2); }
    for (let i = 0; i < 15; i++) { const y = deckY + (i + 1) * (4.6 / 15); addBox(tx - .9, y - .3, tz + 1.8 + 6 - i * .4 - .2, 1.0, .6, .5); }
  }
  // edge railing posts at the open flanks
  for (const x of [-15.2, 15.2]) for (let z = -17.5; z <= 2; z += 2.5) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.1, 6), mats.dark); p.position.set(x, deckY + .55, z); base.add(p); }

  // ---- lights ----
  const moon = new THREE.DirectionalLight(0xb4c4ff, A ? 3.2 : 2.6); moon.position.set(-90, 45, -12); moon.target.position.set(0, -20, -32); // low, raking across both walls
  moon.castShadow = true; moon.shadow.mapSize.set(q.shadow, q.shadow); const sc = moon.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 10; sc.far = 260; moon.shadow.bias = -.0004; moon.shadow.normalBias = .04;
  scene.add(moon, moon.target); W.moon = moon;
  const hemi = new THREE.HemisphereLight(0x5a6c9a, 0x14131a, A ? .3 : .55); W.hemiBase = hemi.intensity; W.moonBase = moon.intensity; scene.add(hemi); W.hemi = hemi;
  // floodlight on a pole, aimed over the edge and down the wall
  { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 6, 8), mats.dark); pole.position.set(-12, deckY + 3, -17.3); pole.castShadow = true; base.add(pole); addBox(-12, deckY + 3, -17.3, .2, 6, .2);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.5, .35, .3), mats.dark); head.position.set(-12, deckY + 6, -17.5); base.add(head);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.15, 16), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xfff2d8, emissiveIntensity: 12 })); lens.position.set(-12, deckY + 5.95, -17.67); lens.rotation.x = -2.4; base.add(lens);
    const fl = new THREE.SpotLight(0xfff0d8, 480, 80, .55, .55, 2); fl.position.set(-12, deckY + 5.9, -17.7); fl.target.position.set(-4, -26, -23); fl.castShadow = q.spotShadow; fl.shadow.mapSize.set(1024, 1024); fl.shadow.bias = -.0005; scene.add(fl, fl.target); W.flood = fl; }
  // gorge bioluminescence: deep coloured lights and glowing pools
  W.glows = [];
  for (const [x, z, c] of [[-40, -40, 0x6a3cff], [5, -38, 0x20d8c8], [45, -42, 0xc040e0]]) { const L = new THREE.PointLight(c, 2400, 90, 2); L.position.set(x, GORGE.depth + 6, z); scene.add(L); W.glows.push(L);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(7, 32), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(x, heightAt(x, z) + .3, z); scene.add(pool); }
  // ---- Relay Birch across the gorge ----
  { const bx = 14, bz = -66, by = heightAt(bx, bz), grp = new THREE.Group(); grp.position.set(bx, by, bz); scene.add(grp); W.birch = grp;
    for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.22, 9, .22), mats.steel); l.position.set(dx, 4.5, dz); l.castShadow = true; grp.add(l); }
    const cab = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 4), mats.steel); cab.position.set(0, 10.3, 0); cab.castShadow = true; grp.add(cab); solids.push(cab);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .9), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffa040, emissiveIntensity: 6 })); win.position.set(0, 10.5, 2.01); grp.add(win); W.birchWin = win;
    const wl = new THREE.PointLight(0xff9a40, 260, 40, 2); wl.position.set(0, 10.5, 3.5); grp.add(wl);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.3, 4), mats.steel); roof.position.set(0, 12.3, 0); roof.rotation.y = Math.PI / 4; grp.add(roof);
    // Birch's own floodlight down the far wall: a lit band the climbers must cross
    const bf = new THREE.SpotLight(0xffe2b8, 2600, 90, .5, .7, 2); bf.position.set(bx - 6, by + 4, bz + 3); bf.target.position.set(bx - 4, by - 40, bz + 12); scene.add(bf, bf.target);
    const bfp = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 4, 8), mats.dark); bfp.position.set(bx - 6, by + 2, bz + 2.7); scene.add(bfp);
    // Ines' searchlight sweeping the near wall
    const sl = new THREE.SpotLight(0xfff4e0, 30000, 160, .09, .5, 2); sl.position.set(bx + 2.2, by + 11, bz + 2.4); scene.add(sl, sl.target); W.search = sl;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(.25, 7, 1, 32, 1, true), beamMaterial(0xfff0d0, .05)); cone.geometry.translate(0, -.5, 0); cone.geometry.rotateX(-Math.PI / 2); scene.add(cone); W.searchCone = cone; }
  // ---- broken bridge stub off the near rim ----
  { const bx = -26, bz = nearEdge(-26) + 1, by = heightAt(-26, bz + 2) + .1;
    for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, .08, .32), mats.wood); p.position.set(bx + (Math.random() - .5) * .1, by - i * .22 - i * i * .02, bz - i * .45); p.rotation.set(-.25 - i * .03, (Math.random() - .5) * .2, (Math.random() - .5) * .2); p.castShadow = true; scene.add(p); } }
  // ---- sky ----
  W.sky = makeSky(scene); W.mist = makeMist(scene, T); W.fall = makeWaterfall(scene);
  return W;
}

export function beamMaterial(color, k) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { c: { value: new THREE.Color(color) }, k: { value: k }, t: { value: 0 } },
    vertexShader: 'varying vec3 vN;varying vec3 vV;varying float vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);vL=-position.z;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'uniform vec3 c;uniform float k,t;varying vec3 vN;varying vec3 vV;varying float vL;void main(){float f=pow(abs(dot(normalize(vN),vV)),3.5);float fall=exp(-vL*1.6)*(.4+.6*smoothstep(0.,.08,vL));gl_FragColor=vec4(c*k*f*fall*(.85+.15*sin(vL*40.-t*2.)),1.);}' });
}

function makeSky(scene) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader: `uniform float t,flash;varying vec3 d;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float y=d.y;vec3 c=mix(vec3(.018,.022,.04),vec3(.004,.006,.014),smoothstep(0.,.6,y));c+=vec3(.05,.03,.07)*exp(-abs(y)*9.);
 float neb=n3(d*3.)*.6+n3(d*7.)*.3+n3(d*15.)*.1;c+=vec3(.05,.025,.09)*smoothstep(.55,.95,neb)*smoothstep(-.05,.3,y);
 vec3 sp=floor(d*420.);float st=h(sp);c+=vec3(.9,.95,1.)*step(.9985,st)*smoothstep(-.02,.15,y)*(.5+.5*sin(t*3.+st*90.));
 float cl=n3(d*vec3(2.,6.,2.)+vec3(t*.01,0,0))*.7+n3(d*vec3(5.,14.,5.))*.3;c=mix(c,vec3(.03,.035,.05)+flash*vec3(.5,.55,.7),smoothstep(.45,.75,cl)*smoothstep(.45,.05,y)*.9);
 c+=flash*vec3(.25,.28,.38)*smoothstep(.0,.4,y);gl_FragColor=vec4(c,1.);}` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), m); s.renderOrder = -10; scene.add(s);
  // ringed planet and moon (emissive meshes, unfogged)
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 256; const g = pc.getContext('2d'); const n = makeNoise(5);
  const id = g.createImageData(512, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) { const b = fbm(n, x * .01, y * .09, 4), i = (y * 512 + x) * 4; id.data[i] = 120 + b * 90; id.data[i + 1] = 90 + b * 60; id.data[i + 2] = 170 + b * 70; id.data[i + 3] = 255; } g.putImageData(id, 0, 0);
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace;
  const planet = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.MeshStandardMaterial({ map: pt, emissiveMap: pt, emissive: 0xffffff, emissiveIntensity: .22, roughness: 1, fog: false }));
  planet.position.set(-320, 260, -620); planet.rotation.z = .35; scene.add(planet);
  const ring = new THREE.Mesh(new THREE.RingGeometry(80, 128, 96), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;void main(){float r=length(p.xy);float b=.5+.5*sin(r*.9)*sin(r*.23);float a=smoothstep(80.,86.,r)*smoothstep(128.,120.,r)*(.25+.5*b)*step(.0,abs(r-104.)-2.);gl_FragColor=vec4(vec3(.55,.48,.62)*a*.6,a*.55);}' }));
  ring.position.copy(planet.position); ring.rotation.set(1.25, .2, .35); scene.add(ring);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 16), new THREE.MeshBasicMaterial({ color: 0xc8d4ff, fog: false })); moon.position.set(-380, 470, 260); scene.add(moon);
  return m;
}
function makeMist(scene, T) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const n = makeNoise(8);
  const id = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = fbm(n, x * .02, y * .02, 5), r = Math.hypot(x - 128, y - 128) / 128, a = Math.max(0, v - .35) * 1.6 * Math.max(0, 1 - r * r); const i = (y * 256 + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = a * 255; }
  g.putImageData(id, 0, 0); const tx = new THREE.CanvasTexture(c);
  const mats = [], group = new THREE.Group(); scene.add(group); const r = rng(9);
  for (let i = 0; i < 26; i++) { const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: .16 + r() * .12, color: new THREE.Color().setHSL(.68 + r() * .1, .3, .55) });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(40 + r() * 40, 18 + r() * 12), m); p.position.set((r() - .5) * 200, GORGE.depth + 8 + r() * 55, GORGE.mid + (r() - .5) * 26); p.userData.v = (r() - .5) * .8; group.add(p); mats.push(p); }
  return { group, planes: mats };
}
function makeWaterfall(scene) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float s=n(vec2(u.x*26.,u.y*6.+t*3.))*.6+n(vec2(u.x*60.,u.y*14.+t*5.))*.4;float edge=smoothstep(0.,.2,u.x)*smoothstep(1.,.8,u.x);float a=smoothstep(.45,.9,s)*edge*(.35+.65*u.y);gl_FragColor=vec4(vec3(.55,.65,.8)*a*.55,1.);}' });
  const x = -48, top = heightAt(x, farEdge(x) - 1) - .2, g = new THREE.PlaneGeometry(5, 1, 1, 48), pp = g.attributes.position;
  for (let i = 0; i < pp.count; i++) { const v = pp.getY(i) + .5, y = GORGE.depth + (top - GORGE.depth) * v; pp.setXYZ(i, x + pp.getX(i) * (1 + (1 - v) * 1.6), y, farWallZ(x, y) + .6 + (1 - v) * 2.5); }
  g.computeVertexNormals(); const p = new THREE.Mesh(g, m); scene.add(p);
  return m;
}
