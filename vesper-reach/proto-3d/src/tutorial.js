// First-run tutorial: five short steps, each completed by doing the thing, so the goal is clear inside the first minute.
// While it runs, the dawn clock, the spawner, Ines and all damage are paused (main.js checks G.tut).
// Skippable at any time (T, or Skip in the pause menu); replayable from Settings.
import * as THREE from 'three';

export class Tutorial {
  constructor(ctx) { this.c = ctx; this.i = -1; this.t = 0; this.done = false; this.lookAcc = 0; this.adsT = 0; this.y0 = 0; this.p0 = 0; this.target = null; this.retry = 0; this.next(); }
  get step() { return STEPS[this.i]; }
  get total() { return STEPS.length; }
  next() { this.i++; this.t = 0; if (this.i >= STEPS.length) { this.done = true; return; } const s = STEPS[this.i]; if (s.skip && s.skip(this)) return this.next(); s.enter && s.enter(this); }
  update(dt) { if (this.done) return; this.t += dt; const s = STEPS[this.i]; if (s.check(this, dt)) { this.c.audio.cue(); this.c.onStep && this.c.onStep(this.i); this.next(); } }
  // where the on-screen marker should point for this step (world position), or null
  mark() { if (this.done) return null; const s = STEPS[this.i]; return s.mark ? s.mark(this) : null; }
  text() { if (this.done) return ''; const s = STEPS[this.i]; return typeof s.text === 'function' ? s.text(this) : s.text; }
  clear() { if (this.target && !this.target.dead) this.target.remove(); this.target = null; }
}

const STEPS = [
  { id: 'look', text: 'Move the mouse to look around. Across the gorge, the lit tower is Relay Birch, where Ines keeps watch.',
    enter: T => { T.y0 = T.c.player.yaw; T.p0 = T.c.player.pitch; },
    check: T => { const p = T.c.player; T.lookAcc += Math.abs(p.yaw - T.y0) + Math.abs(p.pitch - T.p0); T.y0 = p.yaw; T.p0 = p.pitch; return T.lookAcc > 1.1 && T.t > 1.2; },
    mark: T => T.c.W.birch.position.clone().add(new THREE.Vector3(0, 11, 0)) },
  { id: 'move', text: 'Walk forward to the gap in the sandbags at the cliff edge (the marker) with W, A, S and D.',
    check: T => T.c.player.pos.z < -16.9,
    mark: T => new THREE.Vector3(.5, T.c.W.deckY + 1, -17.4) },
  { id: 'aim', text: 'Hold the right mouse button to aim through the scope. Hold Shift while aiming to steady your breath.',
    check: (T, dt) => { if (T.c.rifle.ads > .95) T.adsT += dt; return T.adsT > .6; } },
  { id: 'shoot', text: T => (T.retry ? 'It got too close, so it has been knocked back down. ' : '') + 'A skitter is climbing the far cliff toward Relay Birch (follow the marker). Aim through the scope and left-click to fire. Two body hits or one head hit.',
    enter: T => spawnPractice(T),
    check: T => { const e = T.target, c = T.c; if (c.rifle.clip <= 0 && c.rifle.reload <= 0) { c.rifle.clip = 5; }
      if (!e || e.gone) { spawnPractice(T); return false; }
      if (e.dead) return true;
      if (e.y > c.farRimY(e.x) - 4) { T.retry++; e.y = c.farRimY(e.x) - 20; e.z = e.wallZ(e.x, e.y) + .05; e.place(1); }
      return false; },
    mark: T => T.target && !T.target.dead ? T.target.bodyWorld() : null },
  { id: 'reload', text: 'Press R to reload. The rifle holds five rounds.', skip: T => T.c.rifle.clip >= 5,
    check: T => T.c.rifle.clip >= 5 || T.c.rifle.reserve <= 0 },
  { id: 'brief', text: 'That is the job. Skitters climb both cliffs all night. Shoot the far ones before they reach Relay Birch (amber bar). Ones on your own cliff come over the sandbags: stop them before they reach the generator (green bar). Survive until dawn. Press Enter to begin.',
    check: T => T.t > 12 || T.c.inp.confirm },
];
// the practice skitter climbs the far cliff straight across from the gap: in clear view, unlike the near cliff below the deck lip
function spawnPractice(T) { const c = T.c, p = c.player, x = Math.max(-10, Math.min(10, p.pos.x + 4)); T.target = c.spawnEnemy(x, { far: true, s: 1.25, y: c.farRimY(x) - 20 }); T.target.speedK = .3; T.target.practice = true; }
