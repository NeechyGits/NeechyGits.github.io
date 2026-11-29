// First-person controller: walk/sprint/crouch/jump, gravity, step-up, slide-along collision against AABBs and the heightfield.
import * as THREE from 'three';
import { heightAt, boxes } from './world.js';
import { clamp, lerp } from './noise.js';

export class Player {
  constructor(camera, spawn) {
    this.cam = camera; this.spawn = spawn.clone(); this.pos = spawn.clone(); this.vel = new THREE.Vector3(); this.yaw = Math.PI; this.pitch = -.08;
    this.r = .35; this.h = 1.72; this.eye = 1.62; this.crouch = 0; this.onGround = false; this.hp = 100; this.bob = 0; this.land = 0; this.stepT = 0; this.kick = 0; this.kickY = 0;
    this.speed = 0; this.sprinting = false; this.lean = 0; this.stepped = false; this.fell = false; // read by the rifle before the first update (title screen); undefined here made the viewmodel NaN (25 Nov fix)
  }
  get x() { return this.pos.x; } get z() { return this.pos.z; }
  reset() { this.pos.copy(this.spawn); this.vel.set(0, 0, 0); this.yaw = Math.PI; this.pitch = -.08; this.hp = 100; }
  groundUnder(x, z, feet) { let g = heightAt(x, z); for (const b of boxes) { if (x + this.r * .7 > b.min.x && x - this.r * .7 < b.max.x && z + this.r * .7 > b.min.z && z - this.r * .7 < b.max.z && b.max.y <= feet + .5 && b.max.y > g) g = b.max.y; } return g; }
  collide(p, feet, height) {
    for (const b of boxes) {
      if (b.max.y <= feet + .5 || b.min.y >= feet + height) continue; // can step up / pass under
      const cx = clamp(p.x, b.min.x, b.max.x), cz = clamp(p.z, b.min.z, b.max.z), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < this.r * this.r) {
        if (d2 > 1e-8) { const d = Math.sqrt(d2), push = this.r - d; p.x += dx / d * push; p.z += dz / d * push; }
        else { const ox = Math.min(p.x - b.min.x, b.max.x - p.x), oz = Math.min(p.z - b.min.z, b.max.z - p.z); if (ox < oz) p.x = p.x - b.min.x < b.max.x - p.x ? b.min.x - this.r : b.max.x + this.r; else p.z = p.z - b.min.z < b.max.z - p.z ? b.min.z - this.r : b.max.z + this.r; }
      }
    }
  }
  update(dt, inp, ads) {
    // look
    this.yaw -= inp.dx; this.pitch = clamp(this.pitch - inp.dy, -1.45, 1.45); inp.dx = inp.dy = 0;
    // move intent
    const want = new THREE.Vector3((inp.right ? 1 : 0) - (inp.left ? 1 : 0), 0, (inp.back ? 1 : 0) - (inp.fwd ? 1 : 0));
    if (want.lengthSq() > 0) want.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    this.crouch = lerp(this.crouch, inp.crouch ? 1 : 0, Math.min(1, dt * 10));
    const sprint = inp.sprint && !ads && inp.fwd && this.crouch < .3, spd = (sprint ? 6.4 : 3.6) * (1 - this.crouch * .5) * (ads ? .55 : 1);
    const acc = this.onGround ? 14 : 3; this.vel.x = lerp(this.vel.x, want.x * spd, Math.min(1, dt * acc)); this.vel.z = lerp(this.vel.z, want.z * spd, Math.min(1, dt * acc));
    if (inp.jump && this.onGround && this.crouch < .5) { this.vel.y = 4.6; this.onGround = false; } inp.jump = false;
    this.vel.y -= 13 * dt;
    const height = this.h - this.crouch * .62, p = this.pos.clone();
    p.x += this.vel.x * dt; p.z += this.vel.z * dt; this.collide(p, this.pos.y, height); this.collide(p, this.pos.y, height);
    p.y += this.vel.y * dt;
    const g = this.groundUnder(p.x, p.z, this.pos.y);
    if (p.y <= g) { if (!this.onGround && this.vel.y < -6) this.land = Math.min(1, -this.vel.y / 14); p.y = g; this.vel.y = 0; this.onGround = true; }
    else if (p.y - g > .05 && this.vel.y <= 0 && g > this.pos.y - .45 && this.onGround) { p.y = g; this.vel.y = 0; } // stick to stairs going down
    else this.onGround = false;
    // ceiling (box underside)
    for (const b of boxes) if (p.x > b.min.x && p.x < b.max.x && p.z > b.min.z && p.z < b.max.z && b.min.y > this.pos.y + .5 && p.y + height > b.min.y) { p.y = b.min.y - height; this.vel.y = Math.min(0, this.vel.y); }
    this.pos.copy(p);
    this.fell = this.pos.y < -25;
    // camera: eye height, head bob, landing dip, recoil
    const hs = Math.hypot(this.vel.x, this.vel.z); this.bob += hs * dt * 1.9; this.land = Math.max(0, this.land - dt * 3);
    this.stepped = false; if (this.onGround && hs > 1) { this.stepT += hs * dt; if (this.stepT > (sprint ? 1.9 : 1.6)) { this.stepT = 0; this.stepped = true; } }
    const bobK = this.onGround ? Math.min(1, hs / 4) * (ads ? .25 : 1) : 0;
    this.kick = Math.max(0, this.kick - dt * 6); this.kickY = lerp(this.kickY, 0, Math.min(1, dt * 7));
    // lean over the parapet: near the rim, looking steeply down, the head goes out over the edge (camera only)
    const nearLip = this.lipZ !== undefined ? clamp(1 - (this.pos.z - this.lipZ - this.r) / .6, 0, 1) : 0, wantLean = nearLip * clamp((-this.pitch - .45) / .5, 0, 1);
    this.lean = lerp(this.lean || 0, wantLean, Math.min(1, dt * 6));
    this.cam.position.set(this.pos.x + Math.cos(this.bob) * .025 * bobK, this.pos.y + this.eye - this.crouch * .55 + Math.abs(Math.sin(this.bob)) * .045 * bobK - this.land * .18 - this.lean * .25, this.pos.z - this.lean * .7);
    this.cam.rotation.set(this.pitch + this.kickY, this.yaw, Math.cos(this.bob) * .006 * bobK, 'YXZ');
    this.speed = hs; this.sprinting = sprint;
  }
}
