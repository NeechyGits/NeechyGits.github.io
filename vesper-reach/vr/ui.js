'use strict';
/* ============ panels, input, gamepad ============ */
function showPanel(html){const u=$('ui');u.innerHTML='<div class="card">'+html+'</div>';u.hidden=false}
function hidePanel(){$('ui').hidden=true}
function tryLock(){if(lockFailed||!STAGE.requestPointerLock)return;try{const p=STAGE.requestPointerLock();if(p&&p.catch)p.catch(()=>{lockFailed=true})}catch(e){lockFailed=true}}
document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===STAGE;if(!locked&&G.state==='play')pause()});
document.addEventListener('pointerlockerror',()=>{lockFailed=true;locked=false});
function titlePanel(){const m=metaTitleExtras();
 showPanel('<p class="eyebrow">Colony world · Ridge Road 9</p><h1>Vesper <span>Reach</span></h1>'+
 '<p>A convoy of 120 people is crawling along the ridge road behind you. Two relay stations face each other across the Hollow, and something that is not from here is climbing out of it. Hold your relay until dawn.</p>'+m.goal+m.notice+
 '<div class="row">'+(m.cont?m.cont+'<button class="btn ghost" data-meta="new">'+m.newLabel+'</button>':'<button class="btn" data-act="begin">'+m.newLabel+'</button>')+m.settings+gfxButton()+'</div>'+
 '<div class="cast"><div class="h"><b>People</b>You, the marksman on Relay Aster, and Ines on Relay Birch across the gap. 120 evacuees on the road.</div>'+
 '<div class="r"><b>Robots</b>Tin, Patch and Wisp, your salvaged crew. Harvester drones, rewired by the swarm, are not on your side.</div>'+
 '<div class="a"><b>Aliens</b>Skitters, leapers, brutes, and a thing that sings from the bottom of the Hollow.</div></div>'+
 '<div class="keys"><span><kbd>Mouse</kbd>aim</span><span><kbd>Left click</kbd>fire</span><span><kbd>Right mouse</kbd>hold to scope</span><span><kbd>Shift</kbd>hold breath</span>'+
 '<span><kbd>R</kbd>reload</span><span><kbd>F</kbd>lamp</span><span><kbd>E</kbd>flare</span><span><kbd>C</kbd>signal Ines</span><span><kbd>Q</kbd>Tin overwatch</span><span><kbd>V</kbd>send Wisp</span><span><kbd>P</kbd>pause</span><span><kbd>M</kbd>mute</span></div>'+
 '<p class="dim"><b>Gamepad</b> (support is included but has not been tested on real controllers yet): right stick aim, left stick fine aim, RT fire, LT scope, LB hold breath, X reload, Y lamp, B flare, A signal Ines, RB Tin overwatch, D-pad up Wisp, Start pause. Map Elite paddles to any of these. Menus: D-pad and A.</p>'+
 '<p class="dim">Headphones recommended. Look down the wall to find what is climbing toward you.</p>'+
 
 '<p class="dim">Saves stay in this browser; nothing is sent anywhere. <a href="proto-3d/index.html" style="color:var(--steel)">Try the 3D slice</a> (needs its launcher).</p>');
}
function briefPanel(){
 const N=NIGHTS[G.night-1];
 showPanel('<p class="eyebrow">Night '+ROMAN[G.night-1]+' of V</p><h2>'+N.name+'</h2><p>'+N.brief+'</p>'+
 '<div class="stats"><span>Souls on the road <b>'+G.souls+'</b></span><span>Rounds <b>'+(G.clip+G.reserve)+'</b></span><span>Flares <b>'+G.flares+'</b></span></div>'+
 '<div class="row"><button class="btn" data-act="go">Take position</button></div>');
}
function shopPanel(){
 let h='<p class="eyebrow">Dawn · Night '+ROMAN[G.night-1]+' survived</p><h2>Resupply</h2>'+
 '<div class="stats"><span>Marks <b>'+G.marks+'</b></span><span>Souls on the road <b>'+G.souls+'</b></span><span>Rounds <b>'+(G.clip+G.reserve)+'</b></span><span>Flares <b>'+G.flares+'</b></span><span>Aster <b>'+Math.round(G.hpA)+'%</b></span><span>Birch <b>'+Math.round(G.hpB)+'%</b></span></div><div class="shop">';
 for(const s of SHOP){const ok=s.ok(),can=ok&&G.marks>=s.c;
  h+='<div class="item"><div><b>'+s.n+'</b>'+(ok?s.d:'Already done.')+'</div><button class="btn ghost" data-buy="'+s.id+'"'+(can?'':' disabled')+'>'+s.c+' marks</button></div>'}
 showPanel(h+'</div><div class="row"><button class="btn" data-act="next">Next night</button></div>');
}
function storyPanel(){
 const st=STORY[G.night-1];
 let h='<p class="eyebrow">Dispatch · After night '+ROMAN[G.night-1]+'</p><h2>'+st.t+'</h2><p>'+st.x+'</p><div class="shop">';
 st.c.forEach((c,i)=>{const ok=!c.ok||c.ok();h+='<div class="item"><div><b>'+c.l+'</b>'+c.d+'</div><button class="btn ghost" data-story="'+i+'"'+(ok?'':' disabled')+'>Choose</button></div>'});
 showPanel(h+'</div>');
}
function epilogue(){const f=G.flags,b=[];
 if(f.medic==='sent')b.push('Hale still has the shell casings you sent. She keeps them in her medical bag.');
 if(f.cairn==='guided')b.push('Six surveyors walk into Harbour Nine behind the last truck.');
 if(f.mast==='repaired')b.push('Ines says the mast you talked her through is still standing.');
 if(f.bridge==='cut')b.push('The names of the ten on the bridge are read out at the harbour.');
 if(f.bridge==='open')b.push('No one on the bridge was left behind.');
 return b.join(' ')||'Not every choice went the way it could have.'}
function overPanel(){showPanel('<p class="eyebrow">Watch lost · Night '+ROMAN[G.night-1]+'</p><h2>The line breaks</h2><p>'+G.reason+'</p><div class="row"><button class="btn" data-act="retry">Retry this night</button><button class="btn ghost" data-act="restart">Start over</button></div>')}
function winPanel(){const s=G.souls;let end;
 if(s>=100)end='Almost everyone made it. The convoy rolls into Harbour Nine at sunrise and the children are asleep in the cargo bays. On the ridge, Ines lifts her lamp across the Hollow. You answer it.';
 else if(s>=60)end='The convoy reaches Harbour Nine with '+s+' of its 120 people. There are names to read out, and there will be time to read them. On the ridge, Ines lifts her lamp across the Hollow. You answer it.';
 else end='Only '+s+' of the 120 reach Harbour Nine. It is not the number you wanted. It is not zero. Across the Hollow, Ines lifts her lamp. You answer it.';
 showPanel('<p class="eyebrow">Dawn over Vesper Reach</p><h2>The Chorus is silent</h2><p>'+end+'</p><p class="dim">'+epilogue()+'</p>'+
 '<div class="stats"><span>Souls safe <b>'+s+'</b></span><span>Aliens and machines down <b>'+G.kills+'</b></span><span>Bond with Ines <b>'+Math.round(G.bond*100)+'%</b></span></div><div class="row"><button class="btn" data-act="restart">Play again</button></div>')}
function pausePanel(){showPanel('<p class="eyebrow">Paused</p><h2>Holding position</h2><p class="dim">Your relay will be here when you get back.</p><div class="row"><button class="btn" data-act="resume">Resume</button><button class="btn ghost" data-act="restart">Quit to title</button><button class="btn ghost" data-meta="settings">Settings</button>'+gfxButton()+'</div><p class="dim">Quitting keeps your checkpoint from the start of this night.</p>')}
$('ui').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;audioInit();
 const a=b.dataset.act;
 if(b.dataset.buy){const s=SHOP.find(x=>x.id===b.dataset.buy);if(s&&G.marks>=s.c&&s.ok()){G.marks-=s.c;s.f();SFX.blip();shopPanel()}return}
 if(b.dataset.story!==undefined){const st=STORY[G.night-1],ch=st.c[+b.dataset.story];if(!ch)return;const res=ch.f();SFX.blip();
  showPanel('<p class="eyebrow">Dispatch · After night '+ROMAN[G.night-1]+'</p><h2>'+st.t+'</h2><p>'+res+'</p><div class="stats"><span>Souls on the road <b>'+G.souls+'</b></span><span>Rounds <b>'+(G.clip+G.reserve)+'</b></span><span>Flares <b>'+G.flares+'</b></span></div><div class="row"><button class="btn" data-act="toshop">To the resupply</button></div>');return}
 if(a==='toshop'){G.state='shop';shopPanel()}
 else if(a==='begin'){G.state='brief';briefPanel()}
 else if(a==='go'){startNight();tryLock()}
 else if(a==='next'){G.night++;G.state='brief';briefPanel()}
 else if(a==='retry'){restoreSnap();startNight();tryLock()}
 else if(a==='restart'){resetAll();G.state='title';titlePanel();if(document.pointerLockElement)document.exitPointerLock()}
 else if(a==='resume'){hidePanel();G.state='play';tryLock()}
 else if(a==='gfx'){const i=QORDER.indexOf(QUALITY);setQuality(QORDER[(i+1)%QORDER.length]);SFX.blip();if($('ui').querySelector('#msens'))settingsPanel();else if(G.state==='paused')pausePanel();else titlePanel()}
});
function pause(){if(G.state!=='play')return;G.state='paused';pausePanel();if(document.pointerLockElement)document.exitPointerLock()}

/* ---- mouse / keyboard ---- */
addEventListener('mousemove',e=>{
 if(Math.abs(e.movementX||0)+Math.abs(e.movementY||0)>0)padActive=false;
 if(G.state!=='play'&&G.state!=='dawning'){mouse.nx=e.clientX/VW;mouse.ny=e.clientY/VH;return}
 if(locked){const s=scaleNow()/SET.sens;cam.tx+=(e.movementX||0)*1.05/s;cam.ty+=(e.movementY||0)*1.05/s}else{mouse.nx=e.clientX/VW;mouse.ny=e.clientY/VH}
});
STAGE.addEventListener('mousedown',e=>{
 if(e.target.closest&&e.target.closest('#ui'))return;audioInit();
 if(G.state!=='play')return;
 if(!locked&&!lockFailed&&STAGE.requestPointerLock){tryLock();if(e.button===0)return}
 if(e.button===0)fire();else if(e.button===2)scopeHeld=true;
});
addEventListener('mouseup',e=>{if(e.button===2)scopeHeld=false});
STAGE.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();keys[k]=true;
 if(k==='m')toggleMute();
 if(k==='p'||k==='escape'){if(G.state==='play')pause();else if(G.state==='paused'){hidePanel();G.state='play';tryLock()}}
 if(G.state!=='play')return;
 if(k==='r')startReload();if(k==='f')toggleLamp();if(k==='e')launchFlare();if(k==='c')signal();if(k==='q')crewFocus();if(k==='v')scoutOrder();if(k==='z')scopeHeld=true;
 if(k===' ')e.preventDefault();
});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();keys[k]=false;if(k==='z')scopeHeld=false});
addEventListener('blur',()=>{scopeHeld=false;if(G.state==='play')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.state==='play')pause()});

/* ---- gamepad ---- */
let padActive=false,padScope=false,padBreath=false,padUi=-1;const padPrev={};
function getPad(){try{const l=navigator.getGamepads?navigator.getGamepads():[];for(const p of l)if(p&&p.connected)return p}catch(e){}return null}
function padBtn(p,i){const b=p.buttons[i];return !!b&&(b.pressed||b.value>.5)}
function dz(v){const a=Math.abs(v||0);if(a<.14)return 0;const k=(a-.14)/.86;return Math.sign(v)*k*k*(.35+.65*k)}
function rumble(a,b,d){try{const p=getPad();if(p&&p.vibrationActuator&&p.vibrationActuator.playEffect)p.vibrationActuator.playEffect('dual-rumble',{startDelay:0,duration:d,strongMagnitude:a,weakMagnitude:b})}catch(e){}}
addEventListener('gamepadconnected',()=>{if(G.state==='play')say('SYSTEM','Gamepad connected. Right stick aims, RT fires, LT scopes.',4)});
function pollPad(dt){
 const p=getPad();padScope=false;padBreath=false;if(!p)return;
 const edge=i=>{const d=padBtn(p,i),was=!!padPrev[i];padPrev[i]=d;return d&&!was};
 const A=edge(0),B=edge(1),Xb=edge(2),Y=edge(3),RB=edge(5),RT=edge(7),back=edge(8),start=edge(9),up=edge(12),down=edge(13);
 const lx=dz(p.axes[0]),ly=dz(p.axes[1]),rx=dz(p.axes[2]),ry=dz(p.axes[3]);
 const ui=$('ui');
 if(!ui.hidden&&G.state!=='play'&&G.state!=='dawning'){
  const bs=[...ui.querySelectorAll('button:not([disabled])')];
  if(bs.length){if(down){padUi=Math.min(bs.length-1,padUi+1);bs[padUi].focus()}if(up){padUi=Math.max(0,padUi-1);bs[padUi].focus()}
   if(A){const prim=bs.find(b=>!b.classList.contains('ghost'));const t=padUi>=0&&bs[padUi]?bs[padUi]:(prim||bs[0]);padUi=-1;t.click()}}
  if(start&&G.state==='paused'){hidePanel();G.state='play'}
  return}
 padUi=-1;
 if(start){if(G.state==='play')pause();else if(G.state==='paused'){hidePanel();G.state='play'}return}
 if(back)toggleMute();
 if(G.state!=='play'&&G.state!=='dawning')return;
 if(lx||ly||rx||ry)padActive=true;
 const k=1250*dt/Math.pow(cam.zoom,1.15)*SET.sens;cam.tx+=(rx+lx*.3)*k;cam.ty+=(ry+ly*.3)*k;
 padScope=padBtn(p,6);padBreath=padBtn(p,4)||padBtn(p,10);
 if(G.state!=='play')return;
 if(RT)fire();if(Xb)startReload();if(Y)toggleLamp();if(B)launchFlare();if(A)signal();if(RB)crewFocus();if(up)scoutOrder();
}
