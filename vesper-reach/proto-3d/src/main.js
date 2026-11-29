// Vesper Reach 3D vertical slice: boot, render pipeline, game loop, input, UI, test hooks.
// 25 Nov 2026 polish pass: first-run tutorial, goal panel, objective marker, settings, validated save, frame-loop safety net.
// The previous version is in ../archive/pre-polish-2026-11-25/src/main.js.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { rng, clamp, lerp } from './noise.js';
import { makeTextures } from './textures.js';
import { buildWorld, heightAt, nearWallZ, rimY, farRimY, boxes, GORGE } from './world.js';
import { Player } from './player.js';
import { Rifle } from './weapon.js';
import { Skitter } from './enemy.js';
import { FX, guards } from './fx.js';
import { Audio } from './audio.js';
import { loadAssets } from './assets.js';
import * as SAVE from './save.js';
import { Tutorial } from './tutorial.js';

const Q = new URLSearchParams(location.search), SHOT = Q.get('shot'), AUTO = Q.get('autotest') === '1' || Q.get('soak') === '1', PERF = +(Q.get('perf') || 0), FIXED = !!SHOT || AUTO || !!Q.get('seq');
if (FIXED) Math.random = rng(4242);
const QUALITY = {
  low: { label: 'Low', pr: .75, shadow: 1024, spotShadow: false, torchShadow: false, bloom: false, rain: 2500, tex: 512, terrain: 1.4 },
  medium: { label: 'Medium', pr: 1, shadow: 2048, spotShadow: false, torchShadow: false, bloom: true, rain: 4000, tex: 1024, terrain: 1.0 },
  high: { label: 'High', pr: 1.5, shadow: 2048, spotShadow: false, torchShadow: false, bloom: true, rain: 5000, tex: 1024, terrain: 1.0 },
  ultra: { label: 'Ultra', pr: 2, shadow: 4096, spotShadow: true, torchShadow: true, bloom: true, rain: 8000, tex: 1024, terrain: .8 },
};
const QKEY = 'vr3d-quality'; // separate from the 2D game's 'vr-quality'
let qn = Q.get('quality') || (() => { try { return localStorage.getItem(QKEY); } catch (e) { return null; } })() || 'high'; if (!QUALITY[qn]) qn = 'high';
const q = { ...QUALITY[qn] }; (Q.get('qo') || '').split(',').filter(Boolean).forEach(kv => { const [k, v] = kv.split(':'); q[k] = v === 'true' ? true : v === 'false' ? false : +v; }); // diagnostics overrides
// dynamic resolution: hold ~60 fps by trading render scale (down to 60% of the tier's pixel ratio)
let drs = 1, drsT = 0, drsAcc = 0, drsN = 0; const DRS = !FIXED && !Q.get('nodrs');
const $ = id => document.getElementById(id), stage = $('stage'), errs = [];
// a short local note of the last problem, so a player can report it (never sent anywhere; see store/PRIVACY.md)
const noteProblem = (msg, stack) => { if (FIXED) return; try { localStorage.setItem('vr3d-lasterror', JSON.stringify({ at: new Date().toISOString(), msg: String(msg).slice(0, 300), stack: String(stack || '').slice(0, 600), quality: qn })); } catch (e) { } };
addEventListener('error', e => { errs.push(String(e.message || e)); noteProblem(e.message || e, e.error && e.error.stack); });
addEventListener('unhandledrejection', e => { errs.push('unhandled rejection: ' + String(e.reason && e.reason.message || e.reason)); noteProblem('unhandled rejection: ' + (e.reason && e.reason.message || e.reason), e.reason && e.reason.stack); });
// Engine problems (for example "computeBoundingSphere(): Computed radius is NaN") arrive as console.error/warn, not as thrown errors.
// Record them so the autotest and soak checks fail on them instead of passing silently.
for (const lvl of ['error', 'warn']) { const orig = console[lvl].bind(console); console[lvl] = (...a) => { const m = a.map(x => x && x.message ? x.message : String(x)).join(' ').slice(0, 240); errs.push('console.' + lvl + ': ' + m); if (lvl === 'error') noteProblem(m, new Error().stack); orig(...a); }; }

// ---------- save ----------
const SV = SAVE.load(), S = SV.data; // settings + progress, validated (see save.js)
const saveNow = () => SAVE.write(S);

// ---------- renderer ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!SHOT || !!Q.get('keep') }); }
catch (e) { $('load').innerHTML = '<div class="card"><h2>Could not start 3D</h2><p>WebGL 2 is not available in this browser, or graphics acceleration is turned off. The 2D game still works: <a href="../vesper-reach.html">open it here</a>.</p></div>'; throw e; }
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.55;
renderer.info.autoReset = false; renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; // refreshed at 20 Hz in frame() renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.prepend(renderer.domElement);
renderer.domElement.addEventListener && renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); errs.push('webgl context lost'); noteProblem('webgl context lost'); showStop('The graphics driver reset the 3D view. Reload the page to continue. Your settings and records are saved.'); });
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x1a2236, .0062);
// Trial option, off by default (&qo=hfog:0.0006): analytic height fog that pools in the Hollow. Density is hfog per metre at y = -40 and
// grows exponentially with depth; it is integrated along the view ray and multiplied into the normal fog. Not yet judged in a capture.
if (q.hfog > 0) { const C = THREE.ShaderChunk, a = (+q.hfog).toFixed(6);
  C.fog_pars_vertex += '\n#ifdef USE_FOG\n\tvarying float vFogWY;\n#endif\n'; C.fog_pars_fragment += '\n#ifdef USE_FOG\n\tvarying float vFogWY;\n#endif\n';
  C.fog_vertex += '\n#ifdef USE_FOG\n\tvFogWY = ( transpose( mat3( viewMatrix ) ) * mvPosition.xyz ).y + cameraPosition.y;\n#endif\n';
  C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix(', `{ float hA = exp( min( 4.0, -0.06 * ( cameraPosition.y + 40.0 ) ) ), hB = exp( min( 4.0, -0.06 * ( vFogWY + 40.0 ) ) ), hD = vFogWY - cameraPosition.y;
\t\tfloat hI = abs( hD ) > 0.01 ? ( hA - hB ) / ( 0.06 * hD ) : hA; fogFactor = 1.0 - ( 1.0 - fogFactor ) * exp( - ${a} * vFogDepth * hI ); }
\tgl_FragColor.rgb = mix(`); }
const camera = new THREE.PerspectiveCamera(72, 1, .03, 1500); scene.add(camera);

const status = t => { const l = $('loadmsg'); if (l) l.textContent = t; };
status('Generating materials…');
await new Promise(r => setTimeout(r, 20));
const A = Q.get('noassets') ? null : await loadAssets(renderer, status); // CC0 scanned pack; null falls back to procedural
const t0 = performance.now(); const T = makeTextures(A ? { ...q, tex: 256 } : q); const texMs = performance.now() - t0;
status('Building the Hollow…'); await new Promise(r => setTimeout(r, 20));
const W = buildWorld(scene, T, q, A); const buildMs = performance.now() - t0 - texMs;
// dim night environment for PBR reflections
{ const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(); const sk = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.02,.018,.03),vec3(.05,.065,.12),smoothstep(-.2,.6,p.y));c+=vec3(.25,.12,.05)*smoothstep(.97,1.,dot(p,normalize(vec3(.3,.1,-1.))));c+=vec3(.05,.04,.07)*smoothstep(.2,-.6,p.y);gl_FragColor=vec4(c,1.);}' })); es.add(sk); scene.environment = A && A.env ? A.env : pm.fromScene(es, .02).texture; }

const audio = new Audio(), fx = new FX(scene, q);
const spawn = new THREE.Vector3(0, W.deckY, -4); const player = new Player(camera, spawn); player.yaw = 0; player.spawnYaw = 0; player.lipZ = W.edgeZ;
const rifle = new Rifle(camera, scene, T, q);
const G = { state: 'title', time: 0, dawn: 210, kills: 0, relay: 100, birch: 100, birchPos: W.birch.position, inesT: 5, enemies: [], fx, audio, player, rifle, generator: W.generator, generatorAlive: true, spawnT: 4, flash: 0, nextFlash: 9, hurt: 0, hitT: 0, msgT: 0, tut: null, briefT: 0, alertT: 0,
  onPlayerHit(d) { if (G.state !== 'play' || G.tut) return; player.hp -= d; G.hurt = 1; audio.hurt(); if (player.hp <= 0) end(false, 'You were overrun on the deck.'); },
  onBirchHit(d) { if (G.state !== 'play' || G.tut) return; G.birch = Math.max(0, G.birch - d); threat('Relay Birch is under attack. Shoot the skitters at the far tower.'); if (G.birch <= 0) end(false, 'Relay Birch went dark. Ines is gone, and the far wall is theirs.'); },
  onRelayHit(d) { if (G.state !== 'play' || G.tut) return; G.relay = Math.max(0, G.relay - d); threat('The generator is under attack. Turn around and clear your deck.'); if (G.relay <= 0) { G.generatorAlive = false; end(false, 'The generator went dark. Relay Aster is lost.'); } } };
function threat(t) { if (G.alertT > 0) return; G.alertT = 6; toast(t, 2.6, 'warn'); audio.alarm(); }

// ---------- post ----------
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
// Trial option, off by default (&qo=ao:1, the number is the strength): original screen-space corner shading from the depth buffer.
// 12 taps in a rotated spiral, normals from depth derivatives, no blur yet. Never compiled on a GPU or judged in a capture when written.
if (q.ao > 0) { for (const rt of [composer.renderTarget1, composer.renderTarget2]) rt.depthTexture = new THREE.DepthTexture(1, 1);
  const ao = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, pInv: { value: new THREE.Matrix4() }, pS: { value: new THREE.Vector2(1, 1) }, str: { value: +q.ao }, rad: { value: .7 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform mat4 pInv; uniform vec2 pS; uniform float str; uniform float rad; varying vec2 vUv;
      vec3 vpos( vec2 uv ) { float d = texture2D( tDepth, uv ).x; vec4 c = pInv * vec4( uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0 ); return c.xyz / c.w; }
      void main() { vec4 col = texture2D( tDiffuse, vUv ); float d = texture2D( tDepth, vUv ).x; if ( d >= 1.0 ) { gl_FragColor = col; return; }
        vec3 p = vpos( vUv ); vec3 n = normalize( cross( dFdx( p ), dFdy( p ) ) );
        float rot = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), occ = 0.0;
        vec2 sc = min( vec2( 0.08 ), rad * pS * 0.5 / max( 0.05, -p.z ) );
        for ( int i = 0; i < 12; i ++ ) { float fi = float( i ), a = fi * 2.3999632 + rot, r = sqrt( ( fi + 0.5 ) / 12.0 );
          vec3 v = vpos( vUv + vec2( cos( a ), sin( a ) ) * r * sc ) - p; float l = length( v ) + 1e-4;
          occ += max( 0.0, dot( n, v ) / l - 0.12 ) * ( 1.0 - smoothstep( rad, rad * 2.0, l ) ); }
        float fade = 1.0 - smoothstep( 90.0, 160.0, -p.z );
        gl_FragColor = vec4( col.rgb * ( 1.0 - clamp( str * fade * occ / 12.0 * 1.6, 0.0, 0.85 ) ), col.a ); }` });
  const r0 = ao.render.bind(ao); ao.render = (rn, wb, rb, ...rest) => { const u = ao.uniforms; u.tDepth.value = rb.depthTexture; u.pInv.value.copy(camera.projectionMatrixInverse); u.pS.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5]); r0(rn, wb, rb, ...rest); };
  composer.addPass(ao); }
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .22, .35, .96); bloom.enabled = q.bloom; composer.addPass(bloom);
composer.addPass(new OutputPass());
const fxaa = new ShaderPass(FXAAShader); composer.addPass(fxaa);
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, hurt: { value: 0 }, vig: { value: .35 }, ca: { value: .00045 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float t,hurt,vig,ca;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 d=vUv-.5;float r=dot(d,d);vec2 o=d*r*ca*8.;vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*vec3(.92,1.,1.08),smoothstep(.4,0.,l)*.6);c=mix(vec3(l),c,.92);
 c*=1.-vig*smoothstep(.1,.7,r*2.);c=mix(c,c*vec3(1.4,.6,.6),hurt*smoothstep(.05,.5,r*2.));c+=(h(vUv*1000.+fract(t)*13.)-.5)*.025;gl_FragColor=vec4(c,1.);}` });
composer.addPass(grade);
function resize() {
  const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight, dpr = devicePixelRatio || 1, prf = (q.pr < 1 ? q.pr : Math.min(q.pr, dpr)) * drs; // Low renders below native, High/Ultra up to 1.5x/2x on Retina
  renderer.setPixelRatio(prf); renderer.setSize(w, h, false); composer.setPixelRatio(prf); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix(); fxaa.material.uniforms.resolution.value.set(1 / (w * prf), 1 / (h * prf)); bloom.resolution.set(w * prf / 2, h * prf / 2);
  G.size = [w, h, prf, renderer.domElement.width, renderer.domElement.height];
}
addEventListener('resize', resize); resize();

// ---------- input ----------
const inp = { fwd: 0, back: 0, left: 0, right: 0, sprint: 0, crouch: 0, jump: 0, ads: 0, breath: 0, dx: 0, dy: 0, confirm: 0 };
let locked = false; const sens = .0022; // base look speed; Settings scales it (S.settings.sens) and can invert the vertical axis
const keys = { KeyW: 'fwd', ArrowUp: 'fwd', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'crouch', ControlLeft: 'crouch' };
const typing = e => { const t = e.target; return t && t.tagName && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) && G.state !== 'play'; };
addEventListener('keydown', e => { if (typing(e) && e.code !== 'Escape') return;
  if (keys[e.code]) { inp[keys[e.code]] = 1; if (e.code.startsWith('Shift')) inp.breath = 1; }
  if (e.code === 'Space') { inp.jump = 1; if (G.state === 'play') e.preventDefault(); } if (e.code === 'KeyR' && G.state === 'play' && rifle.startReload()) audio.bolt();
  if (e.code === 'Enter' || e.code === 'NumpadEnter') inp.confirm = 1;
  if (e.code === 'KeyT' && G.state === 'play' && G.tut) endTutorial(true);
  if (e.code === 'KeyF' && G.state === 'play') rifle.toggleLight(); if (e.code === 'KeyM') { audio.setMute(!audio.muted); toast(audio.muted ? 'Sound off' : 'Sound on'); syncMute(); }
  if ((e.code === 'KeyP' || e.code === 'Escape') && G.state === 'play') pause(); });
addEventListener('keyup', e => { if (keys[e.code]) { inp[keys[e.code]] = 0; if (e.code.startsWith('Shift')) inp.breath = 0; } if (e.code === 'Enter' || e.code === 'NumpadEnter') inp.confirm = 0; });
addEventListener('mousemove', e => { if (locked && G.state === 'play') { const k = (rifle.ads > .5 ? .25 : 1) * sens * S.settings.sens; inp.dx += (e.movementX || 0) * k; inp.dy += (e.movementY || 0) * k * (S.settings.invertY ? -1 : 1); } });
renderer.domElement.addEventListener('mousedown', e => { if (G.state !== 'play') return; if (!locked) { lock(); return; } if (e.button === 0) shoot(); if (e.button === 2) inp.ads = 1; });
addEventListener('mouseup', e => { if (e.button === 2) inp.ads = 0; });
addEventListener('contextmenu', e => e.preventDefault());
function lock() { try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === renderer.domElement; if (!locked) { inp.ads = 0; if (G.state === 'play' && !FIXED) pause(); } });
// leaving the tab or window pauses the watch and silences it; coming back keeps the pause menu up
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.state === 'play' && !FIXED) pause(); audio.hold(); } else audio.release(); });
addEventListener('blur', () => { for (const k in inp) if (typeof inp[k] === 'number') inp[k] = 0; if (G.state === 'play' && !FIXED && !document.pointerLockElement) pause(); });

function shoot() { const r = rifle.fire(G); if (!r) return; if (r.hitEnemy) { G.hitT = .22; $('hit').className = r.part === 'head' ? 'on head' : 'on'; if (r.killed) { G.kills++; audio.screech(.25); toast(r.part === 'head' ? 'HEADSHOT' : 'KILL'); } } }

// ---------- UI ----------
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let screen = 'title', back = 'title';
function menu(html, name) { const m = $('menu'); screen = name || screen; m.innerHTML = '<div class="card" role="dialog" aria-modal="true">' + html + '</div>'; m.hidden = false; const f = m.querySelector('[data-focus]') || m.querySelector('.btn'); if (f && f.focus) try { f.focus({ preventScroll: true }); } catch (e) { } }
function hideMenu() { $('menu').hidden = true; }
const pct = v => Math.round(v * 100) + '%';
const audioCtl = () => `<fieldset class="aud"><legend>Sound</legend><button type="button" class="btn ghost sm" id="mute" aria-pressed="${audio.muted}">${audio.muted ? 'Sound off' : 'Sound on'}</button><label for="vol">Volume <output id="volo">${pct(audio.vol)}</output></label><input type="range" id="vol" min="0" max="100" step="5" value="${Math.round(audio.vol * 100)}"><p class="dim">Overall volume for effects, ambience and music. Saved in this browser. M also mutes.</p></fieldset>`;
const qSelect = () => '<label class="q" for="qsel">Graphics</label> <select id="qsel">' + Object.keys(QUALITY).map(k => `<option value="${k}"${k === qn ? ' selected' : ''}>${QUALITY[k].label}</option>`).join('') + '</select><p class="dim">Lower this if the game stutters. Changing it reloads the page; your settings and records are kept.</p>';
const controls = '<div class="keys"><span><kbd>Mouse</kbd>look</span><span><kbd>WASD</kbd>move</span><span><kbd>Shift</kbd>sprint, or hold breath while aiming</span><span><kbd>Space</kbd>jump</span><span><kbd>C</kbd>crouch</span><span><kbd>Left click</kbd>fire</span><span><kbd>Right mouse</kbd>aim through scope</span><span><kbd>R</kbd>reload</span><span><kbd>F</kbd>flashlight</span><span><kbd>M</kbd>mute</span><span><kbd>Esc</kbd>pause</span><span><kbd>T</kbd>skip the tutorial</span></div>';
const goal = () => `<div class="goal"><p class="eyebrow">Your goal</p><ol><li>Shoot the skitters <b>before they reach the top</b> of either cliff.</li><li>Keep the <b class="g">generator</b> on your deck running.</li><li>Cover Ines at <b class="a">Relay Birch</b>, the lit tower across the gorge.</li></ol><p>Hold out until <b>dawn: 3 minutes 30 seconds</b>.</p></div>`;
const fmtT = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const records = () => { const p = S.progress; return p.runs ? `<p class="dim rec">Watches played <b>${p.runs}</b> · Dawns reached <b>${p.wins}</b> · Most skitters in one watch <b>${p.bestKills}</b> · Longest watch <b>${fmtT(Math.min(G.dawn, p.bestSurvived))}</b></p>` : ''; };
const NOTICE = { corrupt: 'Your saved settings could not be read, so they were reset to the defaults.', repaired: 'Some saved settings were out of range and have been reset.', unavailable: 'This browser is not allowing saves (for example in a private window). Settings will last until you close the tab.' };
let notice = NOTICE[SV.status] || '';
function touchOnly() { try { return matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; } catch (e) { return false; } }
function title() { G.state = 'title'; menu(`<p class="eyebrow">Vesper Reach · The Gorge</p><h1>Relay <span>Aster</span></h1><p class="lede">Night on the rim of the Hollow. Alien skitters are climbing the cliffs toward your post and toward Relay Birch across the gorge.</p>${goal()}${notice ? `<p class="notice" role="status">${esc(notice)}</p>` : ''}${touchOnly() ? '<p class="notice" role="status">The Gorge needs a mouse and keyboard: on a touch screen alone you cannot look around or fire.</p>' : ''}
  <div class="row"><button class="btn" data-a="start" data-focus>${S.progress.tutorialDone ? 'Take position' : 'Start: 1-minute tutorial'}</button>${S.progress.tutorialDone ? '<button class="btn ghost" data-a="tutorial">Replay tutorial</button>' : '<button class="btn ghost" data-a="play">Skip tutorial</button>'}<button class="btn ghost" data-a="settings">Settings</button><button class="btn ghost" data-a="howto">Controls</button></div>
  ${records()}${audioCtl()}<p class="dim foot">A 3D slice of Vesper Reach. <a href="../vesper-reach.html">Play the full 2D game</a> · Saves stay in this browser; nothing is sent anywhere.</p>`, 'title'); }
function howto() { back = screen === 'howto' ? back : screen; menu(`<p class="eyebrow">How to play</p><h2>Controls</h2>${controls}${goal()}<p class="dim">Click the view to capture the mouse. Press Esc to let it go; the game pauses.</p><div class="row"><button class="btn" data-a="back" data-focus>Back</button></div>`, 'howto'); }
function settings() { back = screen === 'settings' ? back : screen; const st = S.settings;
  menu(`<p class="eyebrow">Settings</p><h2>Settings</h2>${audioCtl()}
  <fieldset class="aud"><legend>Music</legend><label for="mus">Music <output id="muso">${pct(audio.music)}</output></label><input type="range" id="mus" min="0" max="100" step="5" value="${Math.round(audio.music * 100)}"><p class="dim">A low drone that rises when skitters get close. 0% turns it off.</p></fieldset>
  <fieldset class="aud"><legend>Controls</legend><label for="sens">Mouse speed <output id="senso">${st.sens.toFixed(1)}×</output></label><input type="range" id="sens" min="2" max="30" step="1" value="${Math.round(st.sens * 10)}"><label class="chk"><input type="checkbox" id="inv"${st.invertY ? ' checked' : ''}> Invert vertical look</label></fieldset>
  <fieldset class="aud"><legend>Display</legend>${qSelect()}<label class="chk"><input type="checkbox" id="hints"${st.hints ? ' checked' : ''}> Show the target marker and hints</label><label class="chk"><input type="checkbox" id="flash"${st.reduceFlashes ? ' checked' : ''}> Fewer bright flashes (dims lightning and the hurt flash)</label></fieldset>
  <fieldset class="aud"><legend>Progress</legend><div class="row"><button class="btn ghost sm" data-a="tutorial">Replay tutorial</button><button class="btn ghost sm" data-a="reset" id="reset">Reset records and settings</button></div><p class="dim">Saved only in this browser. Nothing is sent anywhere.</p></fieldset>
  <div class="row"><button class="btn" data-a="back" data-focus>Back</button></div>`, 'settings'); }
function pause() { if (G.state !== 'play' && G.state !== 'paused') return; G.state = 'paused'; for (const k in inp) if (typeof inp[k] === 'number') inp[k] = 0; if (document.pointerLockElement) document.exitPointerLock();
  menu(`<p class="eyebrow">Paused</p><h2>Holding position</h2>${G.tut ? `<p>Tutorial step ${G.tut.i + 1} of ${G.tut.total}: ${esc(G.tut.text())}</p>` : `<p>Dawn in ${fmtT(Math.max(0, G.dawn - G.time))}. Generator ${Math.round(G.relay)}%, Relay Birch ${Math.round(G.birch)}%.</p>`}
  <div class="row"><button class="btn" data-a="resume" data-focus>Resume</button>${G.tut ? '<button class="btn ghost" data-a="skiptut">Skip tutorial</button>' : ''}<button class="btn ghost" data-a="restart">Restart</button><button class="btn ghost" data-a="settings">Settings</button><button class="btn ghost" data-a="howto">Controls</button><button class="btn ghost" data-a="quit">Quit to title</button></div>${audioCtl()}`, 'pause'); }
function end(win, why) { G.state = win ? 'win' : 'over'; if (document.pointerLockElement) document.exitPointerLock(); if (win) audio.dawn();
  const p = S.progress, best = G.kills > p.bestKills && G.kills > 0; p.runs++; if (win) p.wins++; p.bestKills = Math.max(p.bestKills, G.kills); p.bestSurvived = Math.max(p.bestSurvived, Math.min(G.time, G.dawn)); saveNow();
  menu(`<p class="eyebrow">${win ? 'Dawn' : 'Watch lost'}</p><h2>${win ? 'The Hollow goes quiet' : 'The line breaks'}</h2><p>${win ? 'First light crawls up the far wall. Ines lifts her lamp across the gorge, and you answer it.' : esc(why) + ' You held for ' + fmtT(G.time) + ' of ' + fmtT(G.dawn) + '.'}</p><div class="stats"><span>Skitters down <b>${G.kills}</b>${best ? ' <i>new best</i>' : ''}</span><span>Generator <b>${Math.round(G.relay)}%</b></span><span>Relay Birch <b>${Math.round(G.birch)}%</b></span></div>${win ? '' : '<p class="dim">Tip: shoot climbers while they are still on the cliff face. Ines covers the far wall, but she needs your help when several climb at once.</p>'}<div class="row"><button class="btn" data-a="restart" data-focus>Play again</button><button class="btn ghost" data-a="quit">Title screen</button><a class="btn ghost" href="../vesper-reach.html">Open the 2D game</a></div>${records()}`, 'end'); }
function showStop(msg) { G.state = 'stopped'; const m = $('menu'); m.innerHTML = `<div class="card" role="alert"><p class="eyebrow">Stopped</p><h2>Something went wrong</h2><p>${esc(msg)}</p><div class="row"><button class="btn" onclick="location.reload()">Reload</button><a class="btn ghost" href="../vesper-reach.html">Open the 2D game</a></div></div>`; m.hidden = false; }
const syncMute = () => { const b = $('menu').querySelector('#mute'); if (b) { b.setAttribute('aria-pressed', audio.muted); b.textContent = audio.muted ? 'Sound off' : 'Sound on'; } };
function begin(tutorial) { audio.init(); hideMenu(); restart(); G.state = 'play'; if (tutorial) startTutorial(); else startRound(); lock(); }
function startTutorial() { if (G.tut) G.tut.clear(); G.tut = new Tutorial({ G, W, player, rifle, inp, audio, spawnEnemy, rimY, farRimY }); }
function endTutorial(skipped) { if (G.tut) G.tut.clear(); G.tut = null; S.progress.tutorialDone = true; saveNow(); restart(); startRound(); toast(skipped ? 'Tutorial skipped' : 'Tutorial complete', 1.6); }
function startRound() { G.state = 'play'; G.briefT = 7; }
$('menu').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; audio.init(); const a = b.dataset.a;
  if (a === 'start') begin(!S.progress.tutorialDone); else if (a === 'play') { S.progress.tutorialDone = true; saveNow(); begin(false); } else if (a === 'tutorial') begin(true);
  else if (a === 'resume') { hideMenu(); G.state = 'play'; lock(); } else if (a === 'skiptut') { hideMenu(); G.state = 'play'; endTutorial(true); lock(); }
  else if (a === 'restart') { const wasTut = !!G.tut; restart(); hideMenu(); G.state = 'play'; if (wasTut) startTutorial(); else startRound(); lock(); }
  else if (a === 'settings') settings(); else if (a === 'howto') howto(); else if (a === 'back') { if (back === 'pause') pause(); else title(); }
  else if (a === 'quit') { if (G.tut) G.tut.clear(); G.tut = null; restart(); title(); }
  else if (a === 'reset') { if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Click again to reset'; return; } const d = SAVE.defaults(); Object.assign(S.settings, d.settings); Object.assign(S.progress, d.progress); saveNow(); audio.setVolume(1); audio.setMusic(.6); audio.setMute(false); notice = ''; settings(); toast('Records and settings reset', 1.6); } });
$('menu').addEventListener('click', e => { if (e.target.id === 'mute') { audio.init(); audio.setMute(!audio.muted); syncMute(); if (!audio.muted) audio.bolt(); } });
$('menu').addEventListener('input', e => { const id = e.target.id, v = +e.target.value;
  if (id === 'vol') { audio.init(); audio.setVolume(v / 100); $('volo').textContent = pct(audio.vol); }
  if (id === 'mus') { audio.init(); audio.setMusic(v / 100); $('muso').textContent = pct(audio.music); }
  if (id === 'sens') { S.settings.sens = clamp(v / 10, .2, 3); $('senso').textContent = S.settings.sens.toFixed(1) + '×'; saveNow(); } });
$('menu').addEventListener('change', e => { const id = e.target.id; if (id === 'vol' && !audio.muted) audio.bolt();
  if (id === 'inv') { S.settings.invertY = !!e.target.checked; saveNow(); } if (id === 'hints') { S.settings.hints = !!e.target.checked; saveNow(); } if (id === 'flash') { S.settings.reduceFlashes = !!e.target.checked; saveNow(); }
  if (id === 'qsel') { if (!QUALITY[e.target.value]) return; try { localStorage.setItem(QKEY, e.target.value); } catch (er) { } const u = new URL(location.href); u.searchParams.delete('quality'); location.href = u.href; } });
let toastT = 0; function toast(t, s = 1.1, cls = '') { const el = $('toast'); el.textContent = t; el.className = cls; toastT = s; }
function restart() { for (const e of G.enemies) e.remove(); G.enemies.length = 0; Object.assign(G, { time: 0, kills: 0, relay: 100, birch: 100, inesT: 5, generatorAlive: true, spawnT: 4, hurt: 0, briefT: 0, alertT: 0 }); player.reset(); player.yaw = 0; rifle.clip = 5; rifle.reserve = 25; rifle.reload = 0; rifle.cd = 0; }

// ---------- simulation ----------
const tmpV = new THREE.Vector3();
function spawnEnemy(x, opts = {}) { const far = opts.far ?? Math.random() < .6; const e = new Skitter(scene, T, x ?? (far ? 14 + (Math.random() - .5) * 50 : (Math.random() - .5) * 46), opts.s || .9 + Math.random() * .3, far); if (opts.y !== undefined) { e.y = opts.y; e.z = e.wallZ(e.x, e.y) + (far ? .05 : -.05); e.place(1); } G.enemies.push(e); return e; }
let simT = 0, searchT = 0;
function update(dt) {
  if (!(dt >= 0)) dt = 0; // the first animation-frame timestamp can be earlier than the boot clock
  simT += dt; const t = simT;
  // world animation runs in every state so menus have a living backdrop
  W.sky.uniforms.t.value = t; W.fall.uniforms.t.value = t; W.beacon.material.emissiveIntensity = Math.sin(t * 3) > .6 ? 18 : 0;
  for (const p of W.mist.planes) { p.position.x += p.userData.v * dt; if (Math.abs(p.position.x) > 110) p.userData.v *= -1; p.lookAt(camera.position.x, p.position.y, camera.position.z); }
  // Ines' searchlight: sweeps the wall, locks onto the highest climber
  { let tx = Math.sin(t * .23) * 22, ty = -22 + Math.sin(t * .37) * 14; const climbers = G.enemies.filter(e => !e.dead && e.state === 'climb'); if (climbers.length && Math.sin(t * .15) > -.3) { const c = climbers.reduce((a, b) => a.y > b.y ? a : b); tx = c.x; ty = c.y; }
    searchT = 1; const tz = nearWallZ(tx, ty) - .3, sl = W.search; sl.target.position.lerp(tmpV.set(tx, ty, tz), Math.min(1, dt * 1.8)); const d = sl.target.position.clone().sub(sl.position); W.searchCone.position.copy(sl.position); W.searchCone.scale.set(1, 1, Math.max(.01, d.length())); W.searchCone.lookAt(sl.target.position); W.searchCone.material.uniforms.t.value = t; }
  // lightning
  G.nextFlash -= dt; if (G.nextFlash <= 0) { G.flash = 1; G.nextFlash = 10 + Math.random() * 14; audio.thunder(); } G.flash = Math.max(0, G.flash - dt * 2.6); const fl = (G.flash > .05 ? G.flash * (.6 + .4 * Math.sin(t * 60)) : 0) * (S.settings.reduceFlashes ? .25 : 1);
  W.sky.uniforms.flash.value = fl; W.hemi.intensity = W.hemiBase + fl * 3.5; W.moon.intensity = W.moonBase + fl * 4;
  G.hurt = Math.max(0, G.hurt - dt * 1.5); G.hitT = Math.max(0, G.hitT - dt); toastT = Math.max(0, toastT - dt); G.briefT = Math.max(0, G.briefT - dt); G.alertT = Math.max(0, G.alertT - dt);
  if (G.state === 'play') {
    if (!G.tut) G.time += dt; player.update(dt, inp, rifle.ads > .5); rifle.update(dt, t, inp, player); if (player.stepped) audio.step();
    if (player.fell) { player.reset(); player.yaw = 0; if (!G.tut) player.hp = Math.max(1, player.hp - 40); toast('You fell. Back on the deck.'); }
    if (G.tut) { G.tut.update(dt); if (G.tut && G.tut.done) endTutorial(false); }
    else {
      G.spawnT -= dt; const alive = G.enemies.filter(e => !e.dead).length, cap = 3 + Math.floor(G.time / 45);
      if (G.spawnT <= 0 && alive < Math.min(8, cap)) { spawnEnemy(); G.spawnT = Math.max(2.2, 6 - G.time / 50); if (Math.random() < .4) audio.screech(.12); }
      // Ines fights from Birch: periodic shots at far-wall climbers (visible muzzle flash and tracer)
      G.inesT -= dt; if (G.inesT <= 0) { G.inesT = 4 + Math.random() * 4; const tg = G.enemies.filter(e => !e.dead && e.far).sort((a, b) => b.y - a.y)[0];
        if (tg) { const from = new THREE.Vector3(W.birch.position.x - 1, W.birch.position.y + 10.4, W.birch.position.z + 2.2); fx.tracer(from, tg.bodyWorld()); fx.sparks(from, 6, new THREE.Vector3(0, 0, 1)); W.inesFlash = .12;
          if (Math.random() < .55) { const kill = tg.hit(false, new THREE.Vector3(0, 0, 1)) || tg.hit(false, new THREE.Vector3(0, 0, 1)); fx.ichor(tg.bodyWorld(), 14, new THREE.Vector3(0, .5, 1)); if (kill) toast('Ines got one'); } } }
      if (G.time >= G.dawn) end(true);
    }
    inp.confirm = 0;
    // music tension: 1 with skitters on the deck, otherwise how close the highest near-wall climber is to the rim
    { let k = 0; for (const e of G.enemies) { if (e.dead) continue; if (!e.far && e.state !== 'climb') { k = 1; break; } if (!e.far) k = Math.max(k, clamp(1 + (e.y - rimY(e.x)) / 30, 0, .8)); } audio.setTension(k); }
  } else { rifle.update(dt, t, { ads: 0, breath: 0 }, player); }
  const sim = G.state === 'play' ? dt : 0;
  for (const e of G.enemies) e.update(sim, G); for (let i = G.enemies.length - 1; i >= 0; i--) if (G.enemies[i].gone) G.enemies.splice(i, 1);
  W.genPanel.material.emissive.setHSL(.33 * G.relay / 100, 1, .5); W.inesFlash = Math.max(0, (W.inesFlash || 0) - dt); W.birchWin.material.emissiveIntensity = 6 + (W.inesFlash > 0 ? 30 : 0) + Math.sin(t * 2) * .5;
  const lit = rifle.light ? tmpV.copy(camera.position).add(new THREE.Vector3(0, 0, -5).applyQuaternion(camera.quaternion)) : null;
  fx.update(sim || dt * 0, t, camera.position, lit ? new THREE.Vector4(lit.x, lit.y, lit.z, 1) : new THREE.Vector4(0, 0, 0, 0), fl, (x, z, y) => player.groundUnder(x, z, y));
  grade.uniforms.t.value = t; grade.uniforms.hurt.value = G.hurt * (S.settings.reduceFlashes ? .35 : 1);
}
// the one thing to look at right now: tutorial target, else a skitter on the deck, at Birch, or the climber closest to the top
function markTarget() {
  if (G.tut) return G.tut.mark(); if (!S.settings.hints) return null;
  let best = null, bk = -1e9; for (const e of G.enemies) { if (e.dead) continue; const top = e.far ? farRimY(e.x) : rimY(e.x);
    const k = e.state !== 'climb' ? (e.far ? 500 : 1000) - Math.hypot(e.x - player.x, e.z - player.z) : (e.y - top > -28 ? 100 + (e.y - top) * 3 + (e.far ? 0 : 10) : -1e9);
    if (k > bk) { bk = k; best = e; } }
  return best ? best.bodyWorld() : null;
}
const _mv = new THREE.Vector3();
function placeMark(p) { const el = $('mark'); if (!p || rifle.ads > .96) { el.hidden = true; return; } el.hidden = false;
  const [w, h] = G.size; _mv.copy(p).project(camera); let x = _mv.x, y = _mv.y; const behind = _mv.z > 1; if (behind) { x = -x; y = -y; }
  const off = behind || Math.abs(x) > .92 || Math.abs(y) > .88; if (off) { const s = Math.max(Math.abs(x) / .92, Math.abs(y) / .88); x /= s; y /= s; }
  el.style.left = ((x * .5 + .5) * w) + 'px'; el.style.top = ((-y * .5 + .5) * h) + 'px'; el.className = off ? 'off' : '';
  el.style.setProperty && el.style.setProperty('--a', Math.atan2(-y, x) + 'rad'); $('markd').textContent = Math.round(p.distanceTo(camera.position)) + ' m'; }
function hud() {
  const s = G.state === 'play' || G.state === 'paused';
  $('hud').hidden = !s; if (!s) return;
  $('ammo').innerHTML = `<b>${rifle.clip}</b> / ${rifle.reserve}${rifle.reload > 0 ? ' <i>reloading</i>' : rifle.clip === 0 ? ' <i>press R</i>' : ''}`;
  $('hp').style.width = Math.max(0, player.hp) + '%'; $('gen').style.width = G.relay + '%'; $('birch').style.width = G.birch + '%';
  const left = Math.max(0, G.dawn - G.time); $('clock').textContent = G.tut ? 'Tutorial · the clock starts after it' : 'Dawn in ' + fmtT(left);
  $('kills').textContent = G.kills + ' down'; const live = G.enemies.filter(e => !e.dead), farC = live.filter(e => e.far && e.state === 'climb').length, nearC = live.filter(e => !e.far && e.state === 'climb').length, onDeck = live.filter(e => !e.far && e.state !== 'climb').length, atBirch = live.filter(e => e.far && e.state !== 'climb').length;
  $('obj').textContent = G.tut ? 'Follow the tutorial in the middle of the screen.' : onDeck ? onDeck + ' on your deck. Protect the generator.' : atBirch ? atBirch + ' at Relay Birch. Cover Ines.' : farC || nearC ? (farC ? farC + ' climbing toward Birch' : '') + (farC && nearC ? ', ' : '') + (nearC ? nearC + ' below your sandbags' : '') + '.' : 'Watch both walls. Ines is sweeping yours with her searchlight.';
  const tp = $('tut'); if (G.tut && !G.tut.done) { tp.hidden = false; $('tutn').textContent = `Tutorial ${G.tut.i + 1} of ${G.tut.total}`; $('tutt').textContent = G.tut.text(); } else tp.hidden = true;
  $('brief').hidden = !(G.briefT > 0 && !G.tut); $('brief').style.opacity = Math.min(1, G.briefT);
  $('lockhint').hidden = !(G.state === 'play' && !locked && !FIXED);
  placeMark(G.state === 'play' ? markTarget() : null);
  $('scope').style.opacity = rifle.ads > .96 ? 1 : 0; $('xh').style.opacity = rifle.ads > .5 ? 0 : 1;
  $('breath').style.opacity = rifle.ads > .9 ? 1 : 0; $('breathbar').style.width = rifle.breath * 100 + '%';
  if (G.hitT <= 0) $('hit').className = ''; $('toast').style.opacity = toastT > 0 ? Math.min(1, toastT * 3) : 0;
  $('torch').textContent = rifle.light ? 'Flashlight on (F)' : 'Flashlight off (F)';
}

// ---------- loop ----------
let last = performance.now(), frames = 0, frozen = !!SHOT, failN = 0, failShown = false; const PERFD = { int: [], upd: [], ren: [] };

function frame(now) {
  // safety net: an exception in one frame is recorded and the loop keeps going; 90 failures in a row stop with a readable card
  try {
    const raw = Math.max(0, (now - last) / 1000); last = now; const dt = FIXED ? 1 / 60 : Math.min(.05, raw);
    if (!frozen) { const a = performance.now(); update(dt); const b = performance.now(); renderer.info.reset(); if (frames % 3 === 0 || FIXED) renderer.shadowMap.needsUpdate = true; composer.render(); if (PERF && Q.get('sync') === '1') { const px = new Uint8Array(4); renderer.getContext().readPixels(0, 0, 1, 1, 6408, 5121, px); } const c = performance.now(); hud();
      if (PERF && perfOn) { PERFD.int.push(raw * 1000); PERFD.upd.push(b - a); PERFD.ren.push(c - b); } }
    else composer.render();
    if (DRS && G.state === 'play' && raw < .25) { drsAcc += raw; drsN++; drsT += raw; if (drsT > 1) { const m = drsAcc / drsN * 1000; drsT = drsAcc = drsN = 0;
      const nd = m > 18.5 ? Math.max(.6, drs - .1) : m < 16.9 && drs < 1 ? Math.min(1, drs + .05) : drs; if (nd !== drs) { drs = nd; resize(); } } }
    failN = 0;
  } catch (e) { failN++; errs.push('frame: ' + (e && e.message || e)); if (!failShown) { failShown = true; noteProblem('frame: ' + (e && e.message || e), e && e.stack); console.error(e); }
    if (failN >= 90) { showStop('The game hit a repeated error and stopped. Your settings and records are saved. Details: ' + (e && e.message || e)); return; } }
  if (G.state === 'stopped') return;
  frames++; requestAnimationFrame(frame);
}
$('load').remove();
if (!SHOT && !AUTO && !Q.get('seq')) title();
if (!AUTO) requestAnimationFrame(frame);

// ---------- test hooks ----------
const api = window.VR3D = { trials: { requested: /(^|,)(hfog|ao|limbs):/.test(Q.get('qo') || ''), hfog: +q.hfog || 0, ao: +q.ao || 0, limbs: !!q.limbs, fogPatched: THREE.ShaderChunk.fog_fragment.includes('vFogWY'), passes: composer.passes.length }, audio, menus: { title, pause, settings, howto }, G, W, player, rifle, inp, boxes, heightAt, rimY, nearWallZ, scene, renderer, camera, spawnEnemy, restart, pause, resize, shoot, quality: qn, texMs, buildMs, errs, guards,
  S, saveStatus: SV.status, begin, endTutorial, markTarget, frame: () => frames,
  step(n, dt = 1 / 60) { for (let i = 0; i < n; i++) update(dt); },
  render() { renderer.info.reset(); renderer.shadowMap.needsUpdate = true; composer.render(); hud(); },
  pose(x, y, z, yaw = 0, pitch = 0) { player.pos.set(x, y ?? player.groundUnder(x, z, 99), z); player.vel.set(0, 0, 0); player.yaw = yaw; player.pitch = pitch; player.update(0, { dx: 0, dy: 0 }, false); },
  aimAt(p) { const e = camera.position, d = p.clone().sub(e); player.yaw = Math.atan2(-d.x, -d.z); player.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); player.update(0, { dx: 0, dy: 0 }, rifle.ads > .5); },
  info() { const i = renderer.info, m = performance.memory; return { drs: +drs.toFixed(2), calls: i.render.calls, tris: i.render.triangles, geoms: i.memory.geometries, textures: i.memory.textures, heapMB: m ? +(m.usedJSHeapSize / 1048576).toFixed(1) : null, size: G.size, quality: qn, assets: !!A, texMs: Math.round(texMs), buildMs: Math.round(buildMs) }; } };

let perfOn = false;
if (PERF) { G.state = 'play'; hideMenu(); const runP = async () => { // representative load: torch on, enemies climbing and on deck, looking over the edge
  api.pose(2, undefined, -13.5, 0, -.35); rifle.toggleLight(); for (let i = 0; i < 6; i++) spawnEnemy(-12 + i * 5, { y: -10 - i * 6 }); G.dawn = 1e9;
  await new Promise(r => setTimeout(r, 3000)); perfOn = true; const t1 = performance.now(); let sw = 0;
  const id = setInterval(() => { player.yaw = Math.sin(sw += .02) * .35; if (Math.random() < .03) shoot(); }, 16);
  await new Promise(r => setTimeout(r, PERF * 1000)); clearInterval(id); perfOn = false;
  const st = a => { const s = a.slice().sort((x, y) => x - y), m = s.reduce((x, y) => x + y, 0) / s.length; return `mean ${m.toFixed(2)} p50 ${s[s.length >> 1].toFixed(2)} p95 ${s[Math.floor(s.length * .95)].toFixed(2)} max ${s[s.length - 1].toFixed(2)}`; };
  const res = `frames=${PERFD.int.length} interval[${st(PERFD.int)}] update[${st(PERFD.upd)}] render${Q.get('sync') === '1' ? '+gpu' : ''}[${st(PERFD.ren)}] info=${JSON.stringify(api.info())} errors=${errs.length}`;
  $('out').textContent = res; document.title = 'PERF ' + res; }; runP(); }

if (SHOT) { G.state = 'play'; hideMenu(); const frames0 = +(Q.get('frames') || 150); import('./shots.js').then(m => { m.runShot(SHOT, api, frames0); frozen = true; hud(); document.title = 'SHOT ' + SHOT + ' ' + JSON.stringify(api.info()) + ' enemies=' + JSON.stringify(G.enemies.map(e => [e.state, +e.x.toFixed(1), +e.y.toFixed(1), +e.z.toFixed(1)])) + ' cam=' + JSON.stringify(camera.position.toArray().map(v => +v.toFixed(1))) + ' errors=' + errs.length; }); }
if (Q.get('seq')) { frozen = true; G.state = 'play'; hideMenu(); import('./shots.js').then(m => { const fr = m.runSeq(api); const box = document.createElement('div'); box.id = 'seq'; box.hidden = true; for (const u of fr) { const i = new Image(); i.className = 'seqf'; i.src = u; box.appendChild(i); } document.body.appendChild(box); document.title = 'SEQ ' + fr.length + ' errors=' + errs.length; }); }
// Browser smoke (?smoke=1 or ?smoke=tut, 26 Nov): the real, unseeded start path a player takes (title frames, then Start, then shots),
// for a real-browser console check. &stay=1 leaves it running for a screenshot. Never runs unless the address asks for it.
if (Q.get('smoke')) { (async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), R = {};
  await wait(2500); R.title = !$('menu').hidden && /Your goal/.test($('menu').textContent);
  begin(Q.get('smoke') === 'tut'); await wait(1500); if (!G.tut) player.pitch = -.05;
  for (let i = 0; i < 3; i++) { rifle.cd = 0; rifle.reload = 0; shoot(); await wait(500); }
  const v = rifle.vm.position, m = rifle.mf.getWorldPosition(new THREE.Vector3()); R.rifleFinite = [v.x, v.y, v.z, m.x, m.y, m.z].every(Number.isFinite);
  Object.assign(R, { state: G.state, tutorial: !!G.tut, step: G.tut && G.tut.step.id, guards, errors: errs.length, firstErrors: errs.slice(0, 3), pass: R.title && R.rifleFinite && errs.length === 0 });
  if (Q.get('stay') !== '1') document.title = 'AUTOTEST SMOKE ' + JSON.stringify(R); })(); }
if (Q.get('soak') === '1') { import('./soak.js').then(async m => { const r = await m.run(api, { rounds: +(Q.get('rounds') || 6) }); $('out').textContent = JSON.stringify(r, null, 1); document.title = 'AUTOTEST SOAK ' + JSON.stringify(r); requestAnimationFrame(frame); }); }
else if (AUTO) { import('./autotest.js').then(async m => { const r = await m.run(api); $('out').textContent = JSON.stringify(r, null, 1); document.title = 'AUTOTEST ' + JSON.stringify({ pass: r.pass, fail: r.fail, errors: errs.length, skipped: r.skipped || [], firstErrors: errs.slice(0, 3), failed: r.checks.filter(c => !c.ok).map(c => c.name + ' [' + c.detail + ']'), info: r.info }); requestAnimationFrame(frame); }); }
