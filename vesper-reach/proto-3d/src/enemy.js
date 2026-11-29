// Skitter: procedural six-legged alien. Climbs the near wall, crests the rim, hunts the player or the generator.
import * as THREE from 'three';
import { heightAt, nearWallZ, farWallZ, normalAt, rimY, farRimY, boxes } from './world.js';
import { clamp, lerp } from './noise.js';

let MAT = null;
function mats(T) {
  if (MAT) return MAT;
  MAT = {
    shell: new THREE.MeshPhysicalMaterial({ color: 0x23262e, map: T.chitin.map, normalMap: T.chitin.normalMap, roughnessMap: T.chitin.roughnessMap, roughness: 1, metalness: .05, clearcoat: 1, clearcoatRoughness: .18, sheen: .6, sheenColor: new THREE.Color(0x4a2a6a), sheenRoughness: .4 }),
    joint: new THREE.MeshStandardMaterial({ color: 0x1a1016, roughness: .45 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x8cfff0, emissiveIntensity: 6, roughness: .1 }),
    spot: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x40ffd8, emissiveIntensity: 4 }),
  };
  return MAT;
}
const UP = new THREE.Vector3(0, 1, 0), tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), V = () => new THREE.Vector3();
const cyl = new THREE.CylinderGeometry(.55, 1, 1, 8, 1); cyl.translate(0, .5, 0); // tapered leg segment
function seg(mesh, a, b, r) { const d = V().subVectors(b, a), L = d.length(); mesh.position.copy(a); if (!(L > 1e-5)) { mesh.scale.set(r, 1e-5, r); return; } mesh.scale.set(r, L, r); mesh.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); } // zero-length guard: never a singular or NaN transform

export class Skitter {
  constructor(scene, T, x, s = 1, far = false) {
    const M = mats(T); this.scene = scene; this.s = s; this.hp = 2; this.state = 'climb'; this.t = Math.random() * 10; this.atkT = 0; this.dead = false; this.deadT = 0; this.flash = 0;
    this.root = new THREE.Group(); this.root.scale.setScalar(s); scene.add(this.root);
    this.shell = M.shell.clone(); this.spotM = M.spot.clone();
    const ell = (rx, ry, rz, x, y, z, m = this.shell) => { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), m); e.scale.set(rx, ry, rz); e.position.set(x, y, z); e.castShadow = true; this.body.add(e); return e; };
    this.body = new THREE.Group(); this.root.add(this.body);
    // organic body: lathe-turned ridged abdomen, armoured thorax with a dorsal crest, wedge head, hooked mandibles, antennae, spines
    const lathe = (fn, n, len) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector2(Math.max(.001, fn(t)), (t - .5) * len)); } const gg = new THREE.LatheGeometry(pts, 20); gg.rotateX(Math.PI / 2); return gg; };
    const part = (gg, x, y, z, m = this.shell, sx = 1, sy = 1, sz = 1) => { const e = new THREE.Mesh(gg, m); e.position.set(x, y, z); e.scale.set(sx, sy, sz); e.castShadow = true; this.body.add(e); return e; };
    const abd = part(lathe(t => .3 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), .6) * (1 + .09 * Math.sin(t * 34)) * (.55 + .45 * t), 44, 1.25), 0, .5, -.78, this.shell, 1, .72, 1); this.abd = [abd];
    for (let k = 0; k < 7; k++) { const sp = part(new THREE.ConeGeometry(.03 - k * .002, .16 - k * .012, 6), 0, .7 - k * .02, -.3 - k * .15); sp.rotation.x = -.5; sp.castShadow = false; }
    part(lathe(t => .27 * Math.pow(Math.sin(Math.PI * t), .5) * (1 + .05 * Math.sin(t * 20)), 24, .62), 0, .52, .1, this.shell, 1.15, .8, 1);            // thorax
    { const crest = part(new THREE.ConeGeometry(.2, .34, 5), 0, .7, .06); crest.rotation.x = -1.25; crest.scale.set(1, 1, .35); }
    for (const sd of [-1, 1]) { const sp = part(new THREE.ConeGeometry(.035, .22, 6), sd * .3, .56, .12); sp.rotation.z = -sd * 1.2; sp.castShadow = false; }
    this.head = part(lathe(t => .17 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.1)), .7) * (1.25 - .5 * t), 18, .42), 0, .5, .56, this.shell, 1.2, .7, 1);
    for (let k = 0; k < 3; k++) for (const sd of [-1, 1]) { const sp = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), this.spotM); sp.castShadow = false; sp.position.set(sd * (.19 - k * .03), .62 + k * .005, -.42 - k * .32); this.body.add(sp); }
    const eyes = [[-.085, .56, .72, .042], [.085, .56, .72, .042], [-.15, .53, .64, .026], [.15, .53, .64, .026], [-.045, .61, .68, .022], [.045, .61, .68, .022]];
    for (const e of eyes) { const m = new THREE.Mesh(new THREE.SphereGeometry(e[3], 10, 8), M.eye); m.position.set(e[0], e[1], e[2]); this.body.add(m); }
    this.mand = []; for (const sd of [-1, 1]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(sd * .1, -.02, .14), new THREE.Vector3(sd * -.02, -.05, .26)); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 8, .022, 6), this.shell); m.position.set(sd * .08, .44, .7); m.castShadow = false; this.body.add(m); this.mand.push(m);
      const ac = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(sd * .12, .3, .1), new THREE.Vector3(sd * .3, .34, .42)), an = new THREE.Mesh(new THREE.TubeGeometry(ac, 8, .008, 5), this.shell); an.position.set(sd * .06, .6, .66); an.castShadow = false; this.body.add(an); }
    this.legs = [];
    for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1, row = i >> 1; const L = { sd, row, hip: new THREE.Vector3(sd * .22, .5, .3 - row * .3), segs: [0, 1, 2].map(j => { const m = new THREE.Mesh(cyl, j === 1 ? this.shell : this.shell); m.castShadow = true; this.root.add(m); return m; }), knob: new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), M.joint) };
      L.knob.castShadow = false; this.root.add(L.knob); this.legs.push(L); }
    // spawn on the wall below the rim
    this.far = far; this.wallZ = far ? farWallZ : nearWallZ; this.rim = far ? farRimY : rimY;
    this.x = x; this.y = -60 - Math.random() * 25; this.z = this.wallZ(this.x, this.y); this.vel = V(); this.fwd = V().set(0, 1, 0); this.up = V().set(0, 0, far ? 1 : -1);
    this.place(1);
  }
  get pos() { return this.root.position; }
  headWorld() { return this.head.getWorldPosition(V()); }
  bodyWorld() { return this.body.localToWorld(V().set(0, .5, -.2)); }
  place(k) {
    const n = this.state === 'climb' || this.state === 'fall' ? normalAt(this.x, this.z) : normalAt(this.x, this.z).lerp(UP, .6).normalize();
    this.up.lerp(n, k).normalize();
    if (!Number.isFinite(this.up.x + this.up.y + this.up.z) || this.up.lengthSq() < .5) this.up.copy(UP);
    let f = this.fwd.clone().sub(this.up.clone().multiplyScalar(this.fwd.dot(this.up)));
    if (f.lengthSq() < 1e-8) { const a = Math.abs(this.up.x) < .9 ? V().set(1, 0, 0) : V().set(0, 0, 1); f = a.sub(this.up.clone().multiplyScalar(a.dot(this.up))); } // facing straight along the surface normal: pick any tangent
    f.normalize(); const r = V().crossVectors(this.up, f).normalize(); const ff = V().crossVectors(r, this.up);
    tmpM.makeBasis(r, this.up, ff); tmpQ.setFromRotationMatrix(tmpM).normalize(); if (Number.isFinite(tmpQ.x + tmpQ.y + tmpQ.z + tmpQ.w)) this.root.quaternion.slerp(tmpQ, k);
    if (!Number.isFinite(this.x + this.y + this.z)) { this.x = 0; this.y = -80; this.z = this.wallZ(0, -80); this.vel.set(0, 0, 0); if (!this.dead) this.die(V().set(0, 0, 1)); }
    this.root.position.set(this.x, this.y, this.z);
  }
  groundAt(x, z) { let g = heightAt(x, z); for (const b of boxes) if (x > b.min.x - .2 && x < b.max.x + .2 && z > b.min.z - .2 && z < b.max.z + .2 && b.max.y - g < 1.3 && b.max.y > g) g = b.max.y; return g; }
  blocked(x, z, y) { for (const b of boxes) if (x > b.min.x - .25 && x < b.max.x + .25 && z > b.min.z - .25 && z < b.max.z + .25 && b.min.y < y + .6 && b.max.y > y + 1.3) return true; return false; }
  hit(head, dir) { if (this.dead) return false; this.flash = 1; this.hp -= head ? 99 : 1; this.vel.addScaledVector(dir, 1.5); if (this.hp <= 0) { this.die(dir); return true; } return false; }
  die(dir) { this.dead = true; this.deadT = 0; this.state = this.state === 'climb' ? 'fall' : 'down'; this.vel.set(dir.x * 3, this.state === 'fall' ? 2 : 1.5, dir.z * 3 - (this.state === 'fall' ? 2 : 0)); this.spin = V().set(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3); }
  update(dt, G) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt * 4);
    this.shell.emissive.setRGB(.02 * this.flash, .09 * this.flash, .08 * this.flash);
    this.spotM.emissiveIntensity = this.dead ? Math.max(0, 2.5 - this.deadT) : 1.5 + Math.sin(this.t * 3) * 1;
    if (this.dead) return this.updateDead(dt);
    let speed = 0;
    if (this.state === 'climb') {
      speed = 2.4 * (this.speedK ?? 1); this.y += speed * dt; this.x += Math.sin(this.t * .7 + this.s * 9) * dt * .6; this.z = this.wallZ(this.x, this.y) + (this.far ? .05 : -.05); this.fwd.set(0, 1, this.far ? -.3 : .3).normalize();
      if (this.y > this.rim(this.x) - .4) { this.state = 'run'; this.z = this.wallZ(this.x, this.y) + (this.far ? -.8 : .8); this.y = this.groundAt(this.x, this.z); }
      this.place(Math.min(1, dt * 6));
    } else {
      const toP = V().set(G.player.x - this.x, 0, G.player.z - this.z), dP = toP.length();
      const tgt = this.far ? G.birchPos : dP < 22 || !G.generatorAlive ? G.player : G.generator; const d = V().set(tgt.x - this.x, 0, tgt.z - this.z); const dist = d.length(); if (dist > 1e-6) d.divideScalar(dist); else d.set(0, 0, this.far ? -1 : 1);
      const reach = tgt === G.player ? 1.6 : this.far ? 3 : 2.2;
      if (dist > reach) { speed = 5.2; let nx = this.x + d.x * speed * dt, nz = this.z + d.z * speed * dt, gy = this.groundAt(nx, nz);
        if (this.blocked(nx, nz, gy)) { if (!this.blocked(nx, this.z, gy)) nz = this.z; else if (!this.blocked(this.x, nz, gy)) nx = this.x; else { nx = this.x + d.z * speed * dt; nz = this.z - d.x * speed * dt; } gy = this.groundAt(nx, nz); }
        this.x = nx; this.z = nz; this.y = lerp(this.y, gy, Math.min(1, dt * 12)); this.state = 'run'; }
      else { this.state = 'attack'; this.atkT -= dt; if (this.atkT <= 0) { this.atkT = .9; if (tgt === G.player) G.onPlayerHit(14, this); else if (this.far) G.onBirchHit(5); else G.onRelayHit(6); } }
      this.fwd.lerp(d, Math.min(1, dt * 8)); this.place(Math.min(1, dt * 8));
    }
    this.animate(speed, dt);
  }
  animate(speed, dt) {
    const ph = this.t * (speed > 3 ? 13 : 9), atk = this.state === 'attack';
    this.body.position.y = Math.sin(ph * 2) * .025 + (atk ? Math.max(0, Math.sin(this.t * 7)) * .12 : 0);
    this.body.rotation.x = atk ? -Math.max(0, Math.sin(this.t * 7)) * .35 : 0;
    this.abd[0].rotation.y = Math.sin(this.t * 2) * .06; this.abd[0].scale.y = .72 + Math.sin(this.t * 2.6) * .025; // sway and breathing
    const mo = .3 + .3 * Math.sin(this.t * (atk ? 20 : 6)); this.mand[0].rotation.y = mo; this.mand[1].rotation.y = -mo;
    for (const L of this.legs) {
      const gaitPh = ph + ((L.row + (L.sd > 0 ? 1 : 0)) % 2 ? Math.PI : 0), lift = Math.max(0, Math.sin(gaitPh)) * (speed > 0 ? 1 : 0), sw = Math.cos(gaitPh) * (speed > 0 ? 1 : .1);
      const hip = L.hip.clone().add(this.body.position), foot = V().set(L.sd * (.95 + L.row * .08), 0, hip.z + sw * .28 + (1 - L.row) * .15);
      foot.y = lift * .22; const knee = V().set(L.sd * .62, .95 + lift * .12, (hip.z + foot.z) / 2 + .05), ankle = V().set(L.sd * .9, .35 + lift * .2, foot.z + .02);
      seg(L.segs[0], hip, knee, .04); seg(L.segs[1], knee, ankle, .028); seg(L.segs[2], ankle, foot, .014); L.knob.position.copy(knee); L.knob.scale.set(.045, .07, .045);
    }
  }
  updateDead(dt) {
    this.deadT += dt;
    if (this.state === 'fall') { this.vel.y -= 9.8 * dt; this.x += this.vel.x * dt; this.y += this.vel.y * dt; this.z += this.vel.z * dt; this.root.position.set(this.x, this.y, this.z); this.root.rotation.x += this.spin.x * dt; this.root.rotation.z += this.spin.z * dt; }
    else { const k = Math.min(1, this.deadT * 3); this.body.position.y = lerp(this.body.position.y, -.32, k); this.body.rotation.z = lerp(0, .5, k);
      for (const L of this.legs) { const hip = L.hip.clone().add(this.body.position), knee = V().set(L.sd * .4, .3, hip.z), foot = V().set(L.sd * .25, .05, hip.z + .25); seg(L.segs[0], hip, knee, .05); seg(L.segs[1], knee, foot, .035); seg(L.segs[2], foot, foot.clone().add(V().set(0, .02, .05)), .018); L.knob.position.copy(knee); } }
    if (this.deadT > 7) this.remove();
  }
  remove() { this.scene.remove(this.root); this.gone = true; }
  // ray vs head/body spheres; returns distance and part, or null
  raycast(o, d) {
    if (this.dead) return null; let best = null;
    for (const [c, r, part] of [[this.headWorld(), .26 * this.s, 'head'], [this.bodyWorld(), .55 * this.s, 'body']]) {
      const oc = V().subVectors(o, c), b = oc.dot(d), cc = oc.lengthSq() - r * r, h = b * b - cc; if (h < 0) continue; const t = -b - Math.sqrt(h); if (t > 0 && (!best || t < best.t || part === 'head' && t < best.t + .05)) best = { t, part, point: o.clone().addScaledVector(d, t) };
    }
    return best;
  }
}
