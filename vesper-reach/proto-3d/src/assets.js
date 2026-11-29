// Loads the CC0 asset pack built by tools/fetch_assets.py (see assets/PROVENANCE.md). Returns null if it is missing,
// in which case the scene falls back to the procedural materials and primitive props.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

export async function loadAssets(renderer, status) {
  let man; try { const r = await fetch('assets/manifest.json'); if (!r.ok) return null; man = await r.json(); } catch (e) { return null; }
  const TL = new THREE.TextureLoader(), cache = {}, aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = (p, srgb) => { if (!p) return null; if (cache[p]) return cache[p]; const t = TL.load('assets/' + p); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return cache[p] = t; };
  const A = { sets: {}, models: {}, env: null };
  for (const [k, s] of Object.entries(man.textures)) A.sets[k] = { map: tex(s.map, true), nor: tex(s.nor, false), arm: tex(s.arm, false) };
  status && status('Loading scanned rock and props…');
  await Promise.all(Object.entries(man.models).map(async ([name, m]) => {
    const buf = await (await fetch('assets/' + m.bin)).arrayBuffer(), p = m.parts[0]; let o = p.off;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, o, p.v * 3), 3)); o += p.v * 12;
    if (p.n) { g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(buf, o, p.v * 3), 3)); o += p.v * 12; }
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, o, p.v * 2), 2)); o += p.v * 8; g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, o, p.i), 1));
    if (!p.n) g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    const arm = tex(p.arm, false), mat = new THREE.MeshStandardMaterial({ map: tex(p.map, true), normalMap: tex(p.nor, false), roughnessMap: arm, metalnessMap: arm, aoMap: arm, roughness: 1, metalness: 1, alphaTest: p.alpha ? .5 : 0, side: p.alpha ? THREE.DoubleSide : THREE.FrontSide });
    A.models[name] = { geo: g, mat, min: new THREE.Vector3(...m.min), max: new THREE.Vector3(...m.max), tris: m.tris };
  }));
  if (man.hdri) try { const hdr = await new RGBELoader().loadAsync('assets/' + man.hdri); hdr.mapping = THREE.EquirectangularReflectionMapping; // the capture is dimmed before filtering: it should fill shadows and give reflections, not light the scene like an overcast day
    const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.MeshBasicMaterial({ map: hdr, side: THREE.BackSide, color: new THREE.Color(.5, .56, .75) }))); A.env = pm.fromScene(es, 0).texture; hdr.dispose(); pm.dispose(); } catch (e) { console.warn('hdri', e); }
  A.manifest = man; return A;
}
