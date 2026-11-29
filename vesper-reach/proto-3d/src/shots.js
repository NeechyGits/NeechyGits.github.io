// Deterministic screenshot presets (fixed 1/60 s steps, seeded randomness). Used by tools/shoot3d.sh.
import * as THREE from 'three';
export function runShot(name, A, frames) {
  const { G, W, player, rifle, inp } = A, dy = W.deckY;
  const climb = (xs, far = false) => xs.map(([x, y]) => A.spawnEnemy(x, { y, s: 1.1, far }));
  if (name === 'overview') { A.pose(-6, undefined, -16.8, -.25, -.2); climb([[4, -30], [14, -45], [22, -22]], true); climb([[-6, -10]]); A.step(frames); }
  else if (name === 'edge') { A.pose(.5, undefined, -17.85, .05, -1.05); rifle.toggleLight(); climb([[0, -9], [3.5, -15], [-2.5, -22], [6, -30]]); A.step(frames); }
  else if (name === 'combat') {
    A.pose(0, undefined, -3, 0, -.05); A.step(30); const e = A.spawnEnemy(-1, { s: 1.15, far: false }); e.state = 'run'; e.x = -1.6; e.z = -16.5; e.y = e.groundAt(e.x, e.z); e.place(1);
    A.step(45); if (!e.dead) { A.aimAt(e.bodyWorld()); A.step(2); } A.shoot(); A.step(2);
  }
  else if (name === 'across') { A.pose(4, undefined, -17.5, .12, -.12); const es = climb([[10, -22], [16, -38], [22, -14], [6, -50]], true); A.step(frames); inp.ads = 1; A.step(40); A.aimAt(es[0].bodyWorld()); A.step(1); A.aimAt(es[0].bodyWorld()); }
  else if (name === 'scope' || name === 'scopehip') { A.pose(.5, undefined, -17.85, .02, -.95); const es = climb([[2.6, -12], [0, -20]]); A.step(frames); inp.ads = name === 'scope' ? 1 : 0; A.step(40); A.aimAt(es[0].headWorld()); A.step(2); A.aimAt(es[0].headWorld()); }
  else if (name === 'tower') { A.pose(10.3, W.towerFloor + .1, -12.6, .25, -.12); climb([[8, -14], [-8, -28]]); A.step(frames); }
  else if (name === 'materials') { A.pose(-8.4, undefined, -5.2, .35, -.42); rifle.toggleLight(); A.step(frames); }
  else if (name === 'flare') { A.pose(-1, undefined, -12, -.2, -.25); climb([[-3, -6], [2, -14]]); A.step(frames); G.flash = 1; A.step(1); }
  A.render();
}

// Scripted active gameplay, captured every 4th frame (fixed 1/60 s steps): walk to the firing gap, scope a far-wall climber,
// headshot, then turn on a skitter that has reached the deck. Returns JPEG data URLs (WebGL canvas only, HUD not included).
export function runSeq(A) {
  const { G, player, rifle, inp, camera } = A, out = [], cv = document.createElement('canvas'); cv.width = 800; cv.height = 450; const cx = cv.getContext('2d');
  const grab = () => { A.render(); cx.drawImage(A.renderer.domElement, 0, 0, 800, 450); out.push(cv.toDataURL('image/jpeg', .74)); };
  const aimTo = (p, k) => { const d = p.clone().sub(camera.position), yaw = Math.atan2(-d.x, -d.z), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); let dy = yaw - player.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; player.yaw += dy * k; player.pitch += (pitch - player.pitch) * k; };
  G.inesT = 1e9; G.spawnT = 1e9; A.pose(.5, undefined, -11.5, 0, -.04);
  const far = [[9, -24], [15, -36], [3, -30]].map(([x, y]) => A.spawnEnemy(x, { y, s: 1.15, far: true })); A.spawnEnemy(-4, { y: -14, s: 1.1, far: false });
  let deck = null, f = 0; const step = () => { A.step(1); if (f % 4 === 0) grab(); f++; };
  inp.fwd = 1; for (let i = 0; i < 96; i++) step(); inp.fwd = 0;
  inp.ads = 1; for (let i = 0; i < 70; i++) { if (i > 12) aimTo(far[0].headWorld(), .12); step(); }
  for (let i = 0; i < 6; i++) { aimTo(far[0].headWorld(), .6); step(); } A.aimAt(far[0].headWorld()); A.shoot(); for (let i = 0; i < 50; i++) step();
  inp.ads = 0; deck = A.spawnEnemy(9, { s: 1.15, far: false }); deck.state = 'run'; deck.x = 9; deck.z = -9; deck.y = deck.groundAt(9, -9); deck.place(1);
  for (let i = 0; i < 46; i++) { aimTo(deck.bodyWorld(), .14); step(); } A.aimAt(deck.headWorld()); A.shoot(); for (let i = 0; i < 40; i++) { if (!deck.dead) aimTo(deck.bodyWorld(), .2); step(); }
  return out;
}
