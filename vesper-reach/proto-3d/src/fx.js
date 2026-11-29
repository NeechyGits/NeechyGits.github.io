// Effects: pooled particles, tracers, impact decals, brass casings, GPU rain.
import * as THREE from 'three';
import { heightAt } from './world.js';

// Guards: an effect with a non-finite position is dropped instead of becoming NaN geometry. Each kind warns once,
// so the autotest and soak checks (which count console warnings) still catch the underlying cause.
export const guards = {}; function guard(k) { guards[k] = (guards[k] || 0) + 1; if (guards[k] === 1) console.warn('[guard] skipped a ' + k + ' with a non-finite position'); }
const PV =`attribute float size;attribute vec4 col;varying vec4 vC;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*(420./-mv.z);gl_Position=projectionMatrix*mv;}`;
const PF = `varying vec4 vC;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=smoothstep(.5,.0,d);gl_FragColor=vec4(vC.rgb*a*vC.a,a*vC.a);}`;
class Pool {
  constructor(scene, N, additive) {
    this.N = N; this.p = []; const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.size = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.m.frustumCulled = false; scene.add(this.m); this.g = g;
  }
  emit(o) { if (!Number.isFinite(o.x.x + o.x.y + o.x.z + o.v.x + o.v.y + o.v.z)) { guard('particle'); return; } if (this.p.length >= this.N) this.p.shift(); this.p.push(o); }
  update(dt) {
    let i = 0; for (let k = this.p.length - 1; k >= 0; k--) { const q = this.p[k]; q.life -= dt; if (q.life <= 0) { this.p.splice(k, 1); continue; } }
    for (const q of this.p) {
      q.v.y -= (q.g || 0) * dt; q.v.multiplyScalar(1 - (q.drag || 0) * dt); q.x.addScaledVector(q.v, dt);
      if (q.bounce && q.x.y < heightAt(q.x.x, q.x.z)) { q.x.y = heightAt(q.x.x, q.x.z); q.v.y *= -.3; q.v.x *= .5; q.v.z *= .5; }
      const k = q.life / q.max; this.pos.set([q.x.x, q.x.y, q.x.z], i * 3); this.col.set([q.c[0], q.c[1], q.c[2], (q.fade ? k : 1) * q.a], i * 4); this.size[i] = q.s * (q.grow ? 1 + (1 - k) * q.grow : 1); i++;
    }
    this.g.setDrawRange(0, i); for (const a of ['position', 'col', 'size']) this.g.attributes[a].needsUpdate = true;
  }
}

export class FX {
  constructor(scene, q) {
    this.scene = scene; this.add = new Pool(scene, 900, true); this.norm = new Pool(scene, 500, false);
    // decals
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.22, 'rgba(8,8,10,.95)'); r.addColorStop(.3, 'rgba(90,92,100,.5)'); r.addColorStop(.55, 'rgba(40,40,44,.25)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28; g.beginPath(); g.moveTo(32 + Math.cos(a) * 7, 32 + Math.sin(a) * 7); g.lineTo(32 + Math.cos(a + .2) * 22, 32 + Math.sin(a + .2) * 22); g.stroke(); }
    const dt = new THREE.CanvasTexture(c); dt.colorSpace = THREE.SRGBColorSpace;
    this.decalM = new THREE.MeshStandardMaterial({ map: dt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: .9 });
    this.decalG = new THREE.PlaneGeometry(.22, .22); this.decals = [];
    this.tracers = []; this.tracerM = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.cas = []; this.casG = new THREE.CylinderGeometry(.006, .006, .05, 8); this.casM = new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 1, roughness: .3 });
    // rain: GPU-animated streaks in a box that follows the camera
    const N = q.rain, rp = new Float32Array(N * 6), rs = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const x = (Math.random() - .5) * 50, y = Math.random() * 30, z = (Math.random() - .5) * 50, s = Math.random(); rp.set([x, y, z, x, y, z], i * 6); rs.set([0, s], i * 2); rs[i * 2] = 0; rs[i * 2 + 1] = s; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const ends = new Float32Array(N * 2); for (let i = 0; i < N; i++) ends[i * 2 + 1] = 1; rg.setAttribute('e', new THREE.BufferAttribute(ends, 1));
    const seeds = new Float32Array(N * 2); for (let i = 0; i < N; i++) seeds[i * 2] = seeds[i * 2 + 1] = Math.random(); rg.setAttribute('sd', new THREE.BufferAttribute(seeds, 1));
    this.rainM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, cp: { value: new THREE.Vector3() }, wind: { value: new THREE.Vector2(1.2, .4) }, flash: { value: 0 }, lit: { value: new THREE.Vector4(0, 0, 0, 0) } },
      vertexShader: `attribute float e;attribute float sd;uniform float t;uniform vec3 cp;uniform vec2 wind;varying float vA;varying vec3 vW;
void main(){vec3 p=position;float sp=14.+sd*6.;p.y=mod(p.y-t*sp,30.)-12.;p.x=mod(p.x-cp.x+wind.x*t*.1+25.,50.)-25.+cp.x;p.z=mod(p.z-cp.z+wind.y*t*.1+25.,50.)-25.+cp.z;p.y+=cp.y;
 vec3 vel=vec3(wind.x,-sp,wind.y);p+=normalize(vel)*e*.55;vW=p;vec4 mv=modelViewMatrix*vec4(p,1.);vA=smoothstep(45.,2.,-mv.z)*(1.-e*.6);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float flash;uniform vec4 lit;varying float vA;varying vec3 vW;void main(){float l=lit.w*smoothstep(9.,0.,distance(vW,lit.xyz));gl_FragColor=vec4(vec3(.6,.68,.8)*(.16+flash*.8)+vec3(1.,.93,.8)*l*.6,vA*(.22+l*.5+flash*.4));}` });
    this.rain = new THREE.LineSegments(rg, this.rainM); this.rain.frustumCulled = false; scene.add(this.rain);
  }
  sparks(p, n, normal) { for (let i = 0; i < n; i++) { const v = new THREE.Vector3(Math.random() - .5, Math.random() - .2, Math.random() - .5).multiplyScalar(7).addScaledVector(normal, 4); this.add.emit({ x: p.clone(), v, life: .25 + Math.random() * .35, max: .6, c: [1, .75, .4], a: 1, s: .06, g: 9.8, fade: true }); } }
  dust(p, n, normal) { for (let i = 0; i < n; i++) { const v = normal.clone().multiplyScalar(1 + Math.random() * 2).add(new THREE.Vector3(Math.random() - .5, Math.random() * .6, Math.random() - .5)); this.norm.emit({ x: p.clone(), v, life: 1.2 + Math.random(), max: 2.2, c: [.18, .18, .2], a: .45, s: .35, drag: 2.5, g: -.2, grow: 3, fade: true }); } }
  ichor(p, n, dir) { for (let i = 0; i < n; i++) { const v = dir.clone().multiplyScalar(2 + Math.random() * 3).add(new THREE.Vector3(Math.random() - .5, Math.random(), Math.random() - .5).multiplyScalar(3)); this.add.emit({ x: p.clone(), v, life: .5 + Math.random() * .6, max: 1.1, c: [.2, 1, .8], a: .9, s: .07, g: 9.8, fade: true, bounce: true }); } }
  smoke(p, dir) { for (let i = 0; i < 6; i++) this.norm.emit({ x: p.clone(), v: dir.clone().multiplyScalar(1.5 + Math.random() * 2).add(new THREE.Vector3(Math.random() - .5, .4, Math.random() - .5).multiplyScalar(.6)), life: .9 + Math.random() * .6, max: 1.5, c: [.55, .56, .6], a: .16, s: .12, drag: 3, g: -.4, grow: 6, fade: true }); }
  decal(p, n) { if (!Number.isFinite(p.x + p.y + p.z + n.x + n.y + n.z)) { guard('decal'); return; } const m = new THREE.Mesh(this.decalG, this.decalM); m.position.copy(p).addScaledVector(n, .01); m.lookAt(p.clone().add(n)); m.rotateZ(Math.random() * 6.28); m.scale.setScalar(.7 + Math.random() * .6); m.receiveShadow = true; this.scene.add(m); this.decals.push(m); if (this.decals.length > 80) this.scene.remove(this.decals.shift()); }
  tracer(a, b) { const d = b.clone().sub(a), L = d.length(); if (!Number.isFinite(L)) { guard('tracer'); return; } if (L < 1e-3) return; const m = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, L, 4, 1, true), this.tracerM.clone()); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); this.scene.add(m); this.tracers.push({ m, t: .07 }); }
  casing(p, v) { const m = new THREE.Mesh(this.casG, this.casM); m.position.copy(p); m.castShadow = true; this.scene.add(m); this.cas.push({ m, v, w: new THREE.Vector3(Math.random() * 20, Math.random() * 20, Math.random() * 20), life: 6 }); if (this.cas.length > 14) this.scene.remove(this.cas.shift().m); }
  update(dt, t, camPos, lit, flash, groundAt) {
    this.add.update(dt); this.norm.update(dt);
    for (let i = this.tracers.length - 1; i >= 0; i--) { const tr = this.tracers[i]; tr.t -= dt; tr.m.material.opacity = Math.max(0, tr.t / .07); if (tr.t <= 0) { this.scene.remove(tr.m); tr.m.geometry.dispose(); this.tracers.splice(i, 1); } }
    for (const c of this.cas) { c.life -= dt; if (c.life < 0) continue; c.v.y -= 9.8 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.w.x * dt; c.m.rotation.z += c.w.z * dt; const g = groundAt(c.m.position.x, c.m.position.z, c.m.position.y + .3); if (c.m.position.y < g + .01) { c.m.position.y = g + .01; c.v.y *= -.35; c.v.x *= .6; c.v.z *= .6; c.w.multiplyScalar(.5); } }
    const u = this.rainM.uniforms; u.t.value = t; u.cp.value.copy(camPos); u.flash.value = flash; u.lit.value.copy(lit);
  }
}
