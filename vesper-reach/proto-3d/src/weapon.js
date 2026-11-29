// Bolt-action marksman rifle: PBR viewmodel, hitscan, bolt cycle, reload, ADS with breath hold, recoil, flashlight.
import * as THREE from 'three';
import { solids, heightAt } from './world.js';
import { clamp, lerp } from './noise.js';

export class Rifle {
  constructor(camera, scene, T, q) {
    this.cam = camera; this.scene = scene; this.clip = 5; this.reserve = 25; this.cd = 0; this.reload = 0; this.ads = 0; this.breath = 1; this.flash = 0; this.kick = 0; this.boltT = 0; this.light = false;
    const metal = new THREE.MeshPhysicalMaterial({ color: 0x2b2e33, metalness: .9, roughness: .42, normalMap: T.steel.normalMap, roughnessMap: T.steel.roughnessMap, clearcoat: .25, clearcoatRoughness: .5 });
    const poly = new THREE.MeshStandardMaterial({ color: 0x2c2a24, roughness: .78, metalness: 0, normalMap: T.fabric.normalMap, normalScale: new THREE.Vector2(.25, .25) });
    const lens = new THREE.MeshPhysicalMaterial({ color: 0x0a0812, metalness: 0, roughness: .02, clearcoat: 1, emissive: 0x06120c, emissiveIntensity: .5 });
    const g = this.vm = new THREE.Group(); camera.add(g); this.mats = { metal, poly };
    const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = false; o.receiveShadow = true; g.add(o); return o; };
    // --- rifle: chassis profile (extruded, bevelled), tapered barrel, lathe-turned scope, furniture, gloved hands ---
    const fde = new THREE.MeshStandardMaterial({ color: 0x33322b, roughness: .5, metalness: .05, roughnessMap: T.steel.roughnessMap }); // painted chassis, wear from the roughness map only
    const glove = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: .9, normalMap: T.fabric.normalMap, normalScale: new THREE.Vector2(.25, .25) }), sleeve = new THREE.MeshStandardMaterial({ color: 0x3d4233, roughness: .95, normalMap: T.fabric.normalMap });
    const SY = .064; this.scopeY = SY;
    const prof = new THREE.Shape(); [[-.38, .012], [-.2, .024], [-.1, .02], [.12, .02], [.44, .012], [.44, -.03], [.14, -.044], [.06, -.05], [-.02, -.046], [-.05, -.06], [-.085, -.135], [-.128, -.128], [-.1, -.052], [-.17, -.046], [-.38, -.09]].forEach((q, i) => i ? prof.lineTo(q[0], q[1]) : prof.moveTo(q[0], q[1])); prof.closePath();
    const cg = new THREE.ExtrudeGeometry(prof, { depth: .04, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 4 }); cg.translate(0, 0, -.02); cg.rotateY(Math.PI / 2);
    add(cg, fde, 0, 0, 0);                                                                              // chassis and stock
    add(new THREE.BoxGeometry(.03, .016, .16), poly, 0, .03, .28);                                      // cheek riser
    add(new THREE.BoxGeometry(.05, .1, .018), poly, 0, -.038, .385);                                    // butt pad
    add(new THREE.CylinderGeometry(.0165, .0165, .24, 20), metal, 0, .03, 0, Math.PI / 2);              // action
    add(new THREE.CylinderGeometry(.0105, .0155, .66, 20), metal, 0, .03, -.45, Math.PI / 2);           // tapered barrel
    add(new THREE.CylinderGeometry(.0175, .0175, .075, 16), metal, 0, .03, -.8, Math.PI / 2);           // muzzle brake
    for (const z of [-.775, -.8, -.825]) add(new THREE.BoxGeometry(.04, .006, .012), poly, 0, .03, z);   // brake ports
    add(new THREE.BoxGeometry(.028, .08, .062), metal, 0, -.085, -.03, .12);                            // magazine
    { const tg = new THREE.Mesh(new THREE.TorusGeometry(.027, .003, 6, 14, Math.PI), metal); tg.rotation.set(Math.PI, Math.PI / 2, 0); tg.position.set(0, -.05, .035); g.add(tg); }
    add(new THREE.BoxGeometry(.004, .022, .006), metal, 0, -.06, .03, -.3);                             // trigger
    add(new THREE.BoxGeometry(.022, .008, .2), metal, 0, .044, -.03);                                   // top rail
    for (let i = 0; i < 12; i++) add(new THREE.BoxGeometry(.024, .004, .006), metal, 0, .05, -.12 + i * .016);
    for (const sd of [-1, 1]) add(new THREE.CylinderGeometry(.004, .004, .2, 8), metal, sd * .014, -.04, -.33, Math.PI / 2 + .05); // folded bipod legs
    // scope: one lathe-turned body (objective bell, tube, ocular), rings, turrets, lenses
    { const pts = [[.0, .15], [.023, .15], [.024, .1], [.0245, .075], [.0165, .055], [.0165, -.1], [.027, -.13], [.0285, -.2], [.027, -.205], [.0, -.205]].map(q => new THREE.Vector2(q[0], q[1]));
      const sg = new THREE.LatheGeometry(pts, 28); sg.rotateX(-Math.PI / 2); add(sg, metal, 0, SY, 0); }
    for (const z of [-.085, .03]) { const rg = new THREE.Mesh(new THREE.TorusGeometry(.019, .004, 8, 20), metal); rg.position.set(0, SY, z); g.add(rg); add(new THREE.BoxGeometry(.016, .014, .012), metal, 0, SY - .02, z); }
    add(new THREE.CylinderGeometry(.0105, .0105, .024, 16), metal, 0, SY + .026, -.025); add(new THREE.CylinderGeometry(.012, .012, .006, 16), poly, 0, SY + .04, -.025);
    add(new THREE.CylinderGeometry(.0105, .0105, .024, 16), metal, .026, SY, -.025, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(.012, .012, .006, 16), poly, .04, SY, -.025, 0, 0, Math.PI / 2);
    add(new THREE.CircleGeometry(.026, 28), lens, 0, SY, -.2); add(new THREE.CircleGeometry(.021, 28), lens, 0, SY, .148, 0, Math.PI);
    this.bolt = add(new THREE.CylinderGeometry(.0045, .0045, .05, 8), metal, .032, .024, .06, 0, 0, Math.PI / 2.4);
    add(new THREE.SphereGeometry(.0095, 12, 10), poly, .054, .012, .06);
    // muzzle flash: crossed additive quads + light
    const fc = document.createElement('canvas'); fc.width = fc.height = 128; const fg = fc.getContext('2d'); fg.translate(64, 64);
    for (let i = 0; i < 9; i++) { fg.rotate(Math.PI * 2 / 9); const gr = fg.createLinearGradient(0, 0, 60, 0); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); fg.fillStyle = gr; fg.beginPath(); fg.moveTo(0, -4); fg.lineTo(40 + Math.random() * 22, 0); fg.lineTo(0, 4); fg.fill(); }
    const ft = new THREE.CanvasTexture(fc), fm = new THREE.MeshBasicMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.mf = new THREE.Group(); for (const r of [0, Math.PI / 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.26, .26), fm); p.rotation.z = r; p.rotation.y = Math.PI / 2; this.mf.add(p); }
    const front = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), fm); this.mf.add(front); this.mf.position.set(0, .03, -.86); this.mf.visible = false; g.add(this.mf);
    this.mLight = new THREE.PointLight(0xffb060, 0, 14, 2); this.mLight.position.set(0, .04, -.92); g.add(this.mLight);
    // flashlight under the barrel
    this.torch = new THREE.SpotLight(0xfff2e0, 0, 60, .34, .65, 1); // decay 1: game-friendly throw down the wall this.torch.position.set(.03, -.02, -.4); this.torch.target.position.set(.03, -.02, -10); g.add(this.torch, this.torch.target); this.torch.castShadow = q.torchShadow; this.torch.shadow.mapSize.set(1024, 1024); this.torch.shadow.bias = -.0005;
    g.scale.setScalar(.66); this.hip = new THREE.Vector3(.115, -.135, -.25); this.adsP = new THREE.Vector3(0, -SY * .66, -.13); g.position.copy(this.hip);
    this.ray = new THREE.Raycaster(); this.ray.far = 400; this.sway = new THREE.Vector2();
  }
  toggleLight() { this.light = !this.light; this.torch.intensity = this.light ? 38 : 0; }
  startReload() { if (this.reload > 0 || this.clip >= 5 || this.reserve <= 0) return false; this.reload = 2.4; return true; }
  update(dt, t, inp, player) {
    this.cd = Math.max(0, this.cd - dt); this.flash = Math.max(0, this.flash - dt * 18); this.kick = Math.max(0, this.kick - dt * 7);
    if (this.reload > 0) { this.reload -= dt; if (this.reload <= 0) { const n = Math.min(5 - this.clip, this.reserve); this.clip += n; this.reserve -= n; this.reload = 0; } }
    const wantAds = inp.ads && this.reload <= 0 && !player.sprinting; this.ads = clamp(this.ads + (wantAds ? dt * 5 : -dt * 6), 0, 1);
    const holding = inp.breath && this.ads > .9 && this.breath > 0; this.breath = clamp(this.breath + (holding ? -dt / 4.5 : dt / 3), 0, 1); this.holding = holding;
    const swayK = (holding ? .12 : 1) * (.35 + .65 * (1 - player.crouch * .5)) * (this.breath <= 0 ? 2.2 : 1);
    this.sway.set(Math.sin(t * .9) * .0035 + Math.sin(t * 2.3) * .0012, Math.sin(t * 1.3) * .0025 + Math.cos(t * 2.9) * .001).multiplyScalar(swayK * (this.ads > .5 ? 1 : 2));
    // pose
    const e = this.ads * this.ads * (3 - 2 * this.ads), p = this.hip.clone().lerp(this.adsP, e);
    const sprintTuck = player.sprinting ? 1 : 0; p.x += sprintTuck * .05; p.y -= sprintTuck * .05;
    const bob = player.bob || 0, spd = Math.min(1, (player.speed || 0) / 4); // || 0: never let a missing value turn the viewmodel into NaN
    p.x += Math.cos(bob) * .006 * (1 - e) * spd; p.y += Math.abs(Math.sin(bob)) * .008 * (1 - e) * spd;
    p.z += this.kick * .07; p.y += this.kick * .012;
    const rl = this.reload > 0 ? Math.sin(clamp(1 - this.reload / 2.4, 0, 1) * Math.PI) : 0; p.y -= rl * .12; p.x += rl * .04;
    this.vm.position.lerp(p, Math.min(1, dt * 22)); if (!Number.isFinite(this.vm.position.x + this.vm.position.y + this.vm.position.z)) this.vm.position.copy(this.hip); // self-heal: NaN never sticks this.vm.rotation.set(this.kick * .12 + rl * .5 + sprintTuck * .25, sprintTuck * .6 + this.sway.x * 4, rl * .6 + this.sway.x * 2);
    this.vm.visible = this.ads < .96;
    // bolt animation after each shot
    this.boltT = Math.max(0, this.boltT - dt); const bk = this.boltT > 0 ? Math.sin((1 - this.boltT / .7) * Math.PI) : 0; this.bolt.position.z = .06 + bk * .05; this.bolt.rotation.x = bk * 1.2;
    this.mf.visible = this.flash > .3; this.mf.rotation.x = Math.random() * 6; this.mLight.intensity = this.flash * 90;
    this.cam.fov = lerp(72, 11, e); // ~6x scope this.cam.updateProjectionMatrix();
  }
  // returns {hitEnemy, part, point, normal, killed} or null; G provides enemies and fx
  fire(G) {
    if (this.reload > 0 || this.cd > 0) return null;
    if (this.clip <= 0) { G.audio.dry(); this.startReload() && G.audio.bolt(); return null; }
    this.clip--; this.cd = 1.05; this.boltT = .7; this.flash = 1; this.kick = 1; G.player.kickY += .045; G.audio.shot();
    const o = this.cam.getWorldPosition(new THREE.Vector3()), d = new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.getWorldQuaternion(new THREE.Quaternion()));
    const spread = this.ads > .9 ? 0 : .018; d.x += this.sway.x * (this.ads > .9 ? 1 : 0) + (Math.random() - .5) * spread; d.y += this.sway.y * (this.ads > .9 ? 1 : 0) + (Math.random() - .5) * spread; d.normalize();
    this.ray.set(o, d); const hits = this.ray.intersectObjects(solids, false); const wh = hits[0];
    let best = null; for (const en of G.enemies) { const h = en.raycast(o, d); if (h && (!best || h.t < best.t)) best = { ...h, en }; }
    const muzzle = this.mf.getWorldPosition(new THREE.Vector3());
    G.fx.smoke(muzzle, d); G.fx.casing(this.vm.localToWorld(new THREE.Vector3(.03, .02, .02)), new THREE.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 0).multiplyScalar(2.2).add(new THREE.Vector3(0, 1.8, 0)));
    if (best && (!wh || best.t < wh.distance)) {
      const killed = best.en.hit(best.part === 'head', d); G.fx.ichor(best.point, 18, d.clone().negate().add(d.clone().multiplyScalar(2)).normalize()); G.fx.tracer(muzzle, best.point); G.audio.hit(best.t);
      return { hitEnemy: best.en, part: best.part, point: best.point, killed };
    }
    if (wh) { const n = wh.face ? wh.face.normal.clone().transformDirection(wh.object.matrixWorld) : new THREE.Vector3(0, 1, 0); G.fx.decal(wh.point, n); G.fx.sparks(wh.point, 10, n); G.fx.dust(wh.point, 7, n); G.fx.tracer(muzzle, wh.point); G.audio.ric(wh.distance); return { point: wh.point, normal: n }; }
    G.fx.tracer(muzzle, o.clone().addScaledVector(d, 300)); return { miss: true };
  }
}
