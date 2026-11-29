// Functional checks run in the real page (?autotest=1). These verify behaviour, not visual quality.
import * as THREE from 'three';
export async function run(A) {
  const R = { checks: [], pass: 0, fail: 0 }, { G, W, player: P, rifle, inp } = A;
  const ok = (name, cond, detail) => { R.checks.push({ name, ok: !!cond, detail }); cond ? R.pass++ : R.fail++; };
  const HL = !!A.renderer.headless; R.skipped = []; const gpu = (name, cond, detail) => HL ? R.skipped.push(name + ' (needs a real GPU; run in Chrome)') : ok(name, cond, detail); // headless Node harness has no GPU
  if (new URLSearchParams(location.search).get('seed') === '1') try { if (localStorage.getItem('vr-quality') === null) localStorage.setItem('vr-quality', 'sentinel-2d-quality'); if (localStorage.getItem('vesper-save') === null) localStorage.setItem('vesper-save', 'sentinel-save'); } catch (e) { } // throwaway test profile only
  const keys0 = (() => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } } catch (e) { } return o; })();
  const clear = () => { for (const k in inp) if (typeof inp[k] === 'number') inp[k] = 0; };
  const gl = A.renderer.getContext(); gpu('webgl2 context', gl instanceof WebGL2RenderingContext, A.renderer.capabilities.isWebGL2);
  // regression (25 Nov): title-screen frames run the rifle before the player has ever updated; that made the viewmodel and every
  // muzzle position NaN ("computeBoundingSphere(): Computed radius is NaN" on each shot). Must run before anything touches the player.
  { G.state = 'title'; A.step(30); const v = rifle.vm.position, m = rifle.mf.getWorldPosition(new THREE.Vector3()); ok('rifle stays finite on the title screen', [v.x, v.y, v.z, m.x, m.y, m.z].every(Number.isFinite), v.toArray().map(x => +(+x).toFixed(3)).join(',')); }
  G.state = 'play'; G.dawn = 1e9; G.spawnT = 1e9; const dy = W.deckY;
  // movement
  A.pose(0, undefined, -2, 0, 0); const z0 = P.pos.z; inp.fwd = 1; A.step(60); clear(); A.step(10); const walk = z0 - P.pos.z;
  ok('walk forward moves ~3.6 m/s', walk > 2.6 && walk < 4.8, walk.toFixed(2));
  A.pose(0, undefined, -2, Math.PI, 0); const z1 = P.pos.z; inp.fwd = 1; inp.sprint = 1; A.step(60); clear(); A.step(10); ok('sprint faster than walk', P.pos.z - z1 > walk * 1.4, (P.pos.z - z1).toFixed(2));
  A.pose(0, undefined, -2, Math.PI / 2, 0); const x2 = P.pos.x; inp.right = 1; A.step(40); clear(); ok('strafe moves sideways', Math.abs(P.pos.x - x2) < .05 && Math.abs(P.pos.z - (-2)) > 1, `dx ${(P.pos.x - x2).toFixed(2)} z ${P.pos.z.toFixed(2)}`);
  // jump
  A.pose(0, undefined, -2, 0, 0); A.step(5); const gy = P.pos.y; inp.jump = 1; let peak = gy; for (let i = 0; i < 50; i++) { A.step(1); peak = Math.max(peak, P.pos.y); } ok('jump rises and lands', peak - gy > .6 && Math.abs(P.pos.y - gy) < .05 && P.onGround, `peak ${(peak - gy).toFixed(2)}`);
  // collision with a crate (centre -9, -2, size 1.2)
  A.pose(-9, undefined, 1, 0, 0); inp.fwd = 1; let inside = false; for (let i = 0; i < 150; i++) { A.step(1); if (Math.abs(P.pos.x + 9) < .6 + P.r - .02 && Math.abs(P.pos.z + 2) < .6 + P.r - .02 && P.pos.y < dy + 1.1) inside = true; } clear();
  ok('crate blocks the player', !inside && P.pos.z > -2 + .6, `z ${P.pos.z.toFixed(2)}`);
  A.pose(-9.3, undefined, 1, -.3, 0); inp.fwd = 1; let pen = false, touched = false; for (let i = 0; i < 150; i++) { A.step(1); { const cx = Math.max(-9.6, Math.min(-8.4, P.pos.x)), cz = Math.max(-2.6, Math.min(-1.4, P.pos.z)); if (Math.hypot(P.pos.x - cx, P.pos.z - cz) < P.r - .02) pen = true; } if (Math.abs(P.pos.z - (-1.05)) < .03 && P.pos.x < -8.1) touched = true; } clear(); ok('angled walk into crate slides along its face', touched && !pen && P.pos.x > -7.9, `touched ${touched} x ${P.pos.x.toFixed(2)} z ${P.pos.z.toFixed(2)}`);
  // sandbag wall stops walking off the edge in the base
  A.pose(-3.5, undefined, -15, 0, 0); inp.fwd = 1; A.step(180); clear(); ok('sandbags stop the player at the edge', P.pos.z > -17.7 && P.pos.z < -17.2 && P.pos.y > dy - .2, `z ${P.pos.z.toFixed(2)}`);
  A.pose(.5, undefined, -15, 0, 0); inp.fwd = 1; A.step(180); clear(); ok('gap rail stops the player at the lip', P.pos.z > -18.0 && P.pos.z < -17.7 && P.pos.y > dy - .2, `z ${P.pos.z.toFixed(2)}`);
  // stairs up the watchtower
  A.pose(9.1, undefined, -3.6, 0, 0); inp.fwd = 1; A.step(260); clear(); ok('stairs reach the tower floor', P.pos.y > W.towerFloor - .2, `y ${P.pos.y.toFixed(2)} floor ${W.towerFloor.toFixed(2)}`);
  // falling into the gorge respawns
  G.state = 'play'; A.pose(40, undefined, -22, 0, 0); P.pos.y = -24; A.step(40); ok('fall into gorge respawns on deck', Math.abs(P.pos.z - (-4)) < 1 && P.pos.y > dy - .2, `${P.pos.x.toFixed(1)},${P.pos.y.toFixed(1)},${P.pos.z.toFixed(1)}`);
  // camera
  A.pose(0, undefined, -4, 0, 0); inp.dx = .5; A.step(1); ok('mouse look turns yaw', Math.abs(P.yaw + .5) < 1e-6, P.yaw); inp.dy = -5; A.step(1); ok('pitch clamps', Math.abs(P.pitch - 1.45) < 1e-6, P.pitch);
  // ADS
  A.pose(0, undefined, -4, 0, 0); inp.ads = 1; A.step(40); ok('ADS zooms scope', A.camera.fov < 14, A.camera.fov.toFixed(1)); inp.breath = 1; A.step(30); ok('breath hold drains', rifle.breath < .95 && rifle.holding, rifle.breath.toFixed(2)); clear(); A.step(40);
  // combat: body shot then kill, headshot one-shot
  rifle.clip = 5; rifle.reserve = 25; A.pose(0, undefined, -2, 0, 0);
  const e1 = A.spawnEnemy(0, { s: 1, far: false }); e1.state = 'run'; e1.x = 0; e1.z = -9; e1.y = e1.groundAt(0, -9); e1.fwd.set(0, 0, -1); e1.place(1); const freeze = () => { e1.x = 0; e1.z = -9; e1.fwd.set(0, 0, -1); e1.place(1); }, belly = () => e1.body.localToWorld(new THREE.Vector3(0, .42, -.75));
  A.aimAt(belly()); A.step(1); freeze(); A.aimAt(belly()); A.shoot(); ok('body hit damages', e1.hp === 1 && !e1.dead, e1.hp);
  A.step(70); freeze(); A.aimAt(belly()); A.shoot(); ok('second body hit kills', e1.dead, e1.state);
  const e2 = A.spawnEnemy(0, { s: 1, far: false }); e2.state = 'run'; e2.x = 2; e2.z = -10; e2.y = e2.groundAt(2, -10); e2.place(1); A.step(70); e2.x = 2; e2.z = -10; e2.place(1); A.aimAt(e2.headWorld()); e2.x = 2; e2.z = -10; e2.place(1); A.shoot(); ok('headshot kills in one', e2.dead, e2.hp);
  // miss into rock leaves a decal and sparks
  A.step(70); const before = G.fx.decals.length; A.pose(0, undefined, -4, 0, -1.2); A.shoot(); ok('rock impact spawns decal', G.fx.decals.length === before + 1, G.fx.decals.length - before);
  ok('ammo decrements', rifle.clip === 1, rifle.clip); A.step(70); A.shoot(); A.step(70); ok('empty clip', rifle.clip === 0, rifle.clip); A.shoot(); A.step(160); ok('reload refills from reserve', rifle.clip === 5 && rifle.reserve === 20, `${rifle.clip}/${rifle.reserve}`);
  // enemy behaviour
  const e3 = A.spawnEnemy(-6, { y: -50, far: false }); const y3 = e3.y; A.step(300); ok('enemy climbs the wall', e3.y - y3 > 8 && e3.state === 'climb', `${y3.toFixed(1)} -> ${e3.y.toFixed(1)}`);
  const e4 = A.spawnEnemy(-3, { y: A.rimY(-3) - 2, far: false }); A.step(120); const d4 = Math.hypot(e4.x - P.x, e4.z - P.z); ok('enemy crests the rim and runs', e4.state === 'run' || e4.state === 'attack', e4.state); A.step(120); const d4b = Math.hypot(e4.x - P.x, e4.z - P.z); ok('enemy closes on its target', d4b < d4 || e4.state === 'attack', `${d4.toFixed(1)} -> ${d4b.toFixed(1)}`);
  const hp0 = P.hp; e4.x = P.x + 1; e4.z = P.z - .8; e4.y = e4.groundAt(e4.x, e4.z); A.step(90); ok('enemy attack hurts player', P.hp < hp0, `${hp0} -> ${P.hp}`); e4.hit(true, new THREE.Vector3(0, 0, -1)); P.hp = 100; G.state = 'play';
  G.inesT = 1e9; const e6 = A.spawnEnemy(14, { y: -40, far: true }); const y6 = e6.y; A.step(240); ok('far-wall climber climbs toward Birch', e6.y - y6 > 6 && e6.z < -45 && !e6.dead, `y ${y6.toFixed(1)} -> ${e6.y.toFixed(1)} z ${e6.z.toFixed(1)}`);
  G.onBirchHit(10); ok('Birch takes damage', G.birch === 90, G.birch);
  // pause freezes the simulation
  const e5 = A.spawnEnemy(5, { y: -40, far: false }); A.step(5); A.pause(); const y5 = e5.y, gt = G.time; A.step(120); ok('pause freezes enemies and clock', e5.y === y5 && G.time === gt && G.state === 'paused', G.state); G.state = 'play'; A.step(30); ok('resume continues', e5.y > y5, e5.y - y5);
  // restart
  G.kills = 3; G.relay = 40; P.hp = 30; A.restart(); ok('restart resets state', G.kills === 0 && G.relay === 100 && P.hp === 100 && G.enemies.length === 0 && rifle.clip === 5, JSON.stringify({ k: G.kills, r: G.relay, hp: P.hp, n: G.enemies.length }));
  // generator damage path
  G.state = 'play'; G.onRelayHit(10); ok('generator takes damage', G.relay === 90, G.relay); A.restart();
  // resolution change
  const st = document.getElementById('stage'); st.style.width = '800px'; st.style.height = '500px'; A.resize(); const s1 = G.size.slice(); st.style.width = ''; st.style.height = ''; A.resize();
  ok('resize updates drawing buffer', s1[0] === 800 && s1[1] === 500 && s1[3] === Math.round(800 * s1[2]), JSON.stringify(s1));
  // rendering produces non-black pixels
  A.pose(0, undefined, -6, 0, -.05); A.step(5); A.render(); const px = new Uint8Array(4 * 16); const c = A.renderer.getContext(); const w = c.drawingBufferWidth, h = c.drawingBufferHeight; let lum = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const p = new Uint8Array(4); c.readPixels(Math.floor(w * (i + .5) / 4), Math.floor(h * (j + .5) / 4), 1, 1, c.RGBA, c.UNSIGNED_BYTE, p); lum += p[0] + p[1] + p[2]; }
  gpu('frame renders (not black)', lum > 40, lum);
  // audio controls: persisted master mute and volume, applied to the master bus that every sound uses
  { const au = A.audio; au.init(); au.setMute(false); au.setVolume(.4); ok('volume applies to master bus', au.master && Math.abs(au.master.gain.value - .32) < 1e-6, au.master && au.master.gain.value);
    au.setMute(true); ok('mute silences master bus', au.master.gain.value === 0 && au.muted, au.master.gain.value); const st = JSON.parse(localStorage.getItem('vr3d-audio')); ok('audio choice persisted', st.muted === true && st.vol === .4, JSON.stringify(st));
    const AC = au.constructor, a2 = new AC(); ok('persisted choice restored on reload', a2.muted === true && a2.vol === .4, `${a2.muted} ${a2.vol}`); au.setMute(false); ok('unmute restores chosen volume', Math.abs(au.master.gain.value - .32) < 1e-6, au.master.gain.value);
    A.restart(); ok('restart keeps audio choice', au.vol === .4 && !au.muted, au.vol);
    A.menus.pause(); G.state = 'play'; A.pause(); const pm = document.getElementById('menu'); ok('pause menu has mute and volume controls', !!pm.querySelector('#mute') && !!pm.querySelector('#vol') && pm.querySelector('label[for=vol]'), pm.querySelectorAll('#mute,#vol').length);
    pm.querySelector('#vol').value = 70; pm.querySelector('#vol').dispatchEvent(new Event('input', { bubbles: true })); ok('volume slider drives audio', Math.abs(au.vol - .7) < 1e-6, au.vol); pm.querySelector('#mute').click(); ok('mute button toggles', au.muted === true && pm.querySelector('#mute').getAttribute('aria-pressed') === 'true', au.muted);
    A.menus.title(); ok('title menu has audio controls', !!document.querySelector('#menu #mute') && !!document.querySelector('#menu #vol'), 1); document.getElementById('menu').hidden = true; au.setMute(false); au.setVolume(1); G.state = 'play'; }
  // saves: only this prototype's own key may change
  const keys1 = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); keys1[k] = localStorage.getItem(k); } } catch (e) { }
  const changed = Object.keys({ ...keys0, ...keys1 }).filter(k => keys0[k] !== keys1[k] && !k.startsWith('vr3d-')); ok('existing saves untouched', changed.length === 0 && keys1['vr-quality'] === keys0['vr-quality'], changed.join(',') || 'none');
  // trial graphics options must stay off unless the address asks for them (&qo=hfog:…,ao:…,limbs:…)
  { const t = A.trials; if (t.requested) ok('trial options match the request', (t.hfog > 0) === t.fogPatched && t.passes === (t.ao > 0 ? 6 : 5), JSON.stringify(t));
    else ok('trial graphics options off by default', !t.hfog && !t.ao && !t.limbs && !t.fogPatched && t.passes === 5, JSON.stringify(t)); }
  ok('no runtime errors', A.errs.length === 0, A.errs.slice(0, 3).join(' | '));
  R.info = A.info(); return R;
}
