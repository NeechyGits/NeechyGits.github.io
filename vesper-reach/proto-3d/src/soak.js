// Soak check (?soak=1): plays many accelerated rounds with real update + render calls and looks for engine errors and NaN state.
// Added 25 Nov 2026 after a playtest hit a geometry error that the functional autotest did not catch.
import * as THREE from 'three';
export async function run(A, opts = {}) {
  const { G, W, player: P, rifle, inp, scene } = A, rounds = opts.rounds || 6, R = { rounds: 0, wins: 0, losses: 0, shots: 0, kills: 0, inesShots: 0, tracers: 0, nanObjects: [], stacks: [], maxEnemies: 0 };
  const err0 = A.errs.length;
  // capture a stack for the first few engine errors so the cause can be traced
  const ce = console.error; console.error = (...a) => { if (R.stacks.length < 4) R.stacks.push(String(a[0]).slice(0, 120) + ' @ ' + (new Error().stack || '').split('\n').slice(2, 7).map(s => s.trim()).join(' < ')); ce(...a); };
  const known = new Set(); scene.traverse(o => { if (o.geometry) known.add(o.geometry.uuid); });
  const fin = m => m.elements.every(Number.isFinite);
  const scan = tag => { scene.updateMatrixWorld(true); scene.traverse(o => { if (R.nanObjects.length >= 8) return; let bad = !fin(o.matrixWorld) ? 'matrixWorld' : null;
      if (!bad && o.isInstancedMesh && !o.instanceMatrix.array.every(Number.isFinite)) bad = 'instanceMatrix'; // InstancedMesh hides NaN without logging
      if (!bad && o.geometry && o.geometry.boundingSphere && !Number.isFinite(o.geometry.boundingSphere.radius)) bad = 'boundingSphere';
      if (!bad && o.boundingSphere && !Number.isFinite(o.boundingSphere.radius)) bad = 'instance boundingSphere';
      if (!bad && o.geometry && !known.has(o.geometry.uuid) && o.geometry.attributes.position) { const a = o.geometry.attributes.position.array, n = o.geometry.drawRange.count === Infinity ? a.length : Math.min(a.length, o.geometry.drawRange.count * 3); for (let i = 0; i < n; i++) if (!Number.isFinite(a[i])) { bad = 'position[' + i + ']'; break; } }
      if (bad) R.nanObjects.push(`${tag}: ${o.type}/${o.geometry ? o.geometry.type : '-'} ${o.name || ''} ${bad} parent=${o.parent && o.parent.type}`); }); };
  { scene.updateMatrixWorld(true); let n = 0; scene.traverse(o => { // one full pass over the static world too, including instance bounds
    if (o.isInstancedMesh) { if (!o.instanceMatrix.array.every(Number.isFinite)) R.nanObjects.push('static: InstancedMesh instanceMatrix ' + o.geometry.type); o.computeBoundingSphere(); if (!Number.isFinite(o.boundingSphere.radius)) R.nanObjects.push('static: InstancedMesh bounds'); n++; }
    else if (o.geometry && o.geometry.attributes.position) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); n++; } }); R.staticChecked = n; }
  const enemiesFinite =() => G.enemies.every(e => [e.x, e.y, e.z].every(Number.isFinite));
  let rnd = 1; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < rounds; r++) {
    A.restart(); G.state = 'play'; G.dawn = 75 + r * 10; G.spawnT = .5;
    const lose = r % 3 === 2; // every third round, stand still and let the line break
    let steps = 0;
    while ((G.state === 'play') && steps < 60 * 140) {
      // force the spawner hard: wide x range, both walls, odd sizes, including the very edges of the map
      if (steps % 40 === 0 && G.enemies.filter(e => !e.dead).length < 10) { const far = rand() < .5; A.spawnEnemy((rand() - .5) * (far ? 110 : 96), { far, s: .7 + rand() * .7 }); }
      if (!lose) {
        if (steps % 25 === 0) { const live = G.enemies.filter(e => !e.dead); const t = live[Math.floor(rand() * live.length)];
          A.pose((rand() - .5) * 18, undefined, -4 - rand() * 12, 0, 0); rifle.cd = 0; rifle.reload = 0; if (rifle.clip <= 0) { rifle.clip = 5; }
          if (t && rand() < .8) A.aimAt(t.headWorld().clone().lerp(t.bodyWorld(), rand())); else { P.yaw = (rand() - .5) * 3; P.pitch = (rand() - .7) * 1.4; P.update(0, { dx: 0, dy: 0 }, false); }
          const k0 = G.kills; A.shoot(); R.shots++; if (G.kills > k0) R.kills++; }
        if (steps % 300 === 150) { inp.ads = 1; } if (steps % 300 === 200) inp.ads = 0;
      } else if (steps % 60 === 0) A.pose(0, undefined, -6, 0, 0);
      if (steps % 500 === 499) { P.pos.set(40 * (rand() - .5), -30, -25); } // fall into the gorge now and then
      if (G.inesT < 1 / 60 + 1e-9) R.inesShots++;
      A.step(1); steps++;
      R.maxEnemies = Math.max(R.maxEnemies, G.enemies.length); R.tracers = Math.max(R.tracers, G.fx.tracers.length);
      if (steps % 6 === 0) A.render(); // real draws: frustum culling computes bounding spheres here
      if (steps % 600 === 0) { scan('r' + r + ' s' + steps); if (!enemiesFinite()) R.nanObjects.push('r' + r + ' s' + steps + ': enemy position not finite'); await new Promise(res => setTimeout(res, 0)); }
    }
    scan('r' + r + ' end'); R.rounds++; if (G.state === 'win') R.wins++; else if (G.state === 'over') R.losses++;
    document.getElementById('menu').hidden = true;
  }
  console.error = ce;
  R.errors = A.errs.slice(err0, err0 + 6); R.errorCount = A.errs.length - err0;
  R.pass = R.errorCount === 0 && R.nanObjects.length === 0 && R.rounds === rounds && R.wins > 0 && R.losses > 0;
  A.restart(); G.state = 'title'; return R;
}
