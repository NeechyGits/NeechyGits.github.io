'use strict';
/* ============ meta: settings, campaign save, settings panel, first-night tips (added 25 Nov 2026) ============
   Settings live in 'vesper-settings'; the campaign checkpoint (saved at each night's briefing) lives in 'vesper-save'.
   Both are validated field by field on load. Unreadable data is copied once to '<key>-corrupt', replaced by defaults,
   and the title screen says so. Nothing leaves the device. The 3D slice's 'vr3d-*' keys are never touched here. */
const SKEY='vesper-settings',CKEY='vesper-save',SVER=1;
const SET_DEF={vol:1,music:.7,muted:false,sens:1,reduceFlashes:false,tips:true};
const SET=Object.assign({},SET_DEF);
let META_NOTICE='',SAVE_OK=true;
const mNum=(v,lo,hi,d)=>typeof v==='number'&&isFinite(v)?Math.min(hi,Math.max(lo,v)):d,mInt=(v,lo,hi,d)=>Math.round(mNum(v,lo,hi,d)),mBool=(v,d)=>typeof v==='boolean'?v:d;
function mStore(){try{return window.localStorage||null}catch(e){return null}}
function mRead(key){const ls=mStore();if(!ls){SAVE_OK=false;return{status:'unavailable'}}let txt;try{txt=ls.getItem(key)}catch(e){SAVE_OK=false;return{status:'unavailable'}}
 if(txt===null)return{status:'new'};let o;try{o=JSON.parse(txt)}catch(e){o=undefined}
 if(!o||typeof o!=='object'||Array.isArray(o)){try{ls.setItem(key+'-corrupt',String(txt).slice(0,4000));ls.removeItem(key)}catch(e){}return{status:'corrupt'}}
 return{status:'ok',o}}
function mWrite(key,o){const ls=mStore();if(!ls)return false;try{ls.setItem(key,JSON.stringify(o));return true}catch(e){return false}}
function cleanSet(o){return{vol:mNum(o.vol,0,1,1),music:mNum(o.music,0,1,.7),muted:mBool(o.muted,false),sens:mNum(o.sens,.2,3,1),reduceFlashes:mBool(o.reduceFlashes,false),tips:mBool(o.tips,true)}}
function saveSettings(){mWrite(SKEY,Object.assign({v:SVER},SET))}
const FLAGS_OK={medic:['sent','kept'],cairn:['guided','left'],mast:['repaired','ignored'],bridge:['cut','open']};
function cleanCampaign(o){if(!o||typeof o!=='object')return null;const f={},u=o.UP&&typeof o.UP==='object'?o.UP:{};
 for(const k in FLAGS_OK)if(o.flags&&FLAGS_OK[k].includes(o.flags[k]))f[k]=o.flags[k];
 return{v:SVER,night:mInt(o.night,1,5,1),marks:mInt(o.marks,0,1e5,0),souls:mInt(o.souls,0,120,120),hpA:mNum(o.hpA,1,100,100),hpB:mNum(o.hpB,1,100,100),reserve:mInt(o.reserve,0,999,20),flares:mInt(o.flares,0,99,3),
  bond:mNum(o.bond,0,1,.3),kills:mInt(o.kills,0,1e6,0),dread:mNum(o.dread,0,1,0),flags:f,
  UP:{patch:mBool(u.patch,false),tin:mBool(u.tin,false),tin2:mInt(u.tin2,0,2,0),scout:mBool(u.scout,false),lungs:mInt(u.lungs,0,3,0),steady:mInt(u.steady,0,2,0)},firstRunDone:mBool(o.firstRunDone,false),at:typeof o.at==='string'?o.at.slice(0,40):''}}
let CHECKPOINT=null,FIRST_DONE=false;
(function loadMeta(){
 const s=mRead(SKEY);if(s.status==='ok'){Object.assign(SET,cleanSet(s.o))}else if(s.status==='corrupt')META_NOTICE='Your saved settings could not be read, so they were reset to the defaults.';
 const c=mRead(CKEY);if(c.status==='ok'){CHECKPOINT=cleanCampaign(c.o);if(CHECKPOINT)FIRST_DONE=CHECKPOINT.firstRunDone||CHECKPOINT.night>1}else if(c.status==='corrupt')META_NOTICE='Your saved campaign could not be read. It has been put aside, and you can start a new one.';
 if(!SAVE_OK)META_NOTICE='This browser is not allowing saves (for example in a private window). Progress and settings will last until you close the tab.';
 muted=SET.muted;
})();
function saveCampaign(){CHECKPOINT=cleanCampaign({night:G.night,marks:G.marks,souls:G.souls,hpA:G.hpA,hpB:G.hpB,reserve:G.reserve,flares:G.flares,bond:G.bond,kills:G.kills,dread:G.dread,flags:G.flags,UP:UP,firstRunDone:FIRST_DONE,at:new Date().toISOString()});mWrite(CKEY,CHECKPOINT)}
function loadCampaign(){if(!CHECKPOINT)return false;resetAll();const c=CHECKPOINT;Object.assign(G,{night:c.night,marks:c.marks,souls:c.souls,hpA:c.hpA,hpB:c.hpB,reserve:c.reserve,flares:c.flares,bond:c.bond,kills:c.kills,dread:c.dread,flags:Object.assign({},c.flags)});Object.assign(UP,c.UP);return true}
function eraseCampaign(){CHECKPOINT=null;const ls=mStore();if(ls)try{ls.removeItem(CKEY)}catch(e){}}
/* audio: apply saved levels to the existing buses */
function applyAudio(){if(MASTER)MASTER.gain.value=muted?0:.85*SET.vol;if(musicG)musicG.gain.value=.55*SET.music}
function toggleMute(){muted=!muted;SET.muted=muted;applyAudio();saveSettings()}
{const _ai=audioInit;audioInit=function(){_ai();applyAudio()}}
/* flashes: lightning, node bursts and the Chorus flash are dimmed when 'Fewer bright flashes' is on */
function flashK(){return SET.reduceFlashes?.3:1}
/* save a checkpoint each time a night's briefing opens (new game, next night, continue) */
{const _bp=briefPanel;briefPanel=function(){saveCampaign();_bp()}}
/* first-night tips for a first-time player, so the goal is clear in the first minute */
const TIPS=[[1.2,'SYSTEM','Your goal: keep Relay Aster (your post) and Relay Birch (Ines, across the Hollow) standing until dawn. Shoot whatever climbs the walls.',7],
 [8.5,'SYSTEM','Move the mouse to look along both cliffs. Hold RIGHT MOUSE to scope in, LEFT CLICK to fire.',6],
 [15,'SYSTEM','The bars at the bottom are your relay and Ines\'s relay. The clock at the top counts down to dawn.',6]];
let tipI=0;
{const _sn=startNight;startNight=function(){_sn();tipI=(G.night===1&&!FIRST_DONE&&SET.tips)?0:TIPS.length}}
{const _up=update;update=function(dt){_up(dt);if(G.state==='play'&&tipI<TIPS.length&&G.t>=TIPS[tipI][0]){const t=TIPS[tipI++];say(t[1],t[2],t[3])}
 if(!FIRST_DONE&&G.state==='play'&&G.t>40){FIRST_DONE=true;if(CHECKPOINT){CHECKPOINT.firstRunDone=true;mWrite(CKEY,CHECKPOINT)}}}}
/* ---- panels ---- */
const pctS=v=>Math.round(v*100)+'%';
function goalBox(){return '<div class="goal"><p class="eyebrow">Your goal</p><p>Five nights. Each night, shoot what climbs the cliffs before it reaches <b>Relay Aster</b> (you) or <b>Relay Birch</b> (Ines, across the Hollow). Keep both standing until dawn so the 120 people on the road get through.</p></div>'}
function touchOnly(){try{return matchMedia('(pointer: coarse)').matches&&!matchMedia('(any-pointer: fine)').matches}catch(e){return false}}
function metaTitleExtras(){const n=(touchOnly()?'<p class="notice" role="status">Vesper Reach plays with a mouse and keyboard. Gamepad support is included but has not been tested on real controllers yet. On a touch screen alone you cannot scope, fire flares or pause.</p>':'')+(META_NOTICE?'<p class="notice" role="status">'+META_NOTICE.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c])+'</p>':'');
 const cont=CHECKPOINT?'<button class="btn" data-meta="continue">Continue: Night '+ROMAN[CHECKPOINT.night-1]+'</button>':'';
 return{goal:goalBox(),notice:n,cont,newLabel:CHECKPOINT?'New campaign':'Begin the watch',settings:'<button class="btn ghost" data-meta="settings">Settings</button>'}}
let metaBack='title';
function settingsPanel(from){metaBack=from||metaBack;
 showPanel('<p class="eyebrow">Settings</p><h2>Settings</h2>'+
 '<fieldset class="aud"><legend>Sound</legend><button type="button" class="btn ghost sm" data-meta="mute" aria-pressed="'+muted+'">'+(muted?'Sound off':'Sound on')+'</button>'+
 '<div class="pair"><label for="mvol">Volume <output id="mvolo">'+pctS(SET.vol)+'</output></label><input type="range" id="mvol" min="0" max="100" step="5" value="'+Math.round(SET.vol*100)+'"></div>'+
 '<div class="pair"><label for="mmus">Music <output id="mmuso">'+pctS(SET.music)+'</output></label><input type="range" id="mmus" min="0" max="100" step="5" value="'+Math.round(SET.music*100)+'"></div><p class="dim">M also mutes. Saved in this browser.</p></fieldset>'+
 '<fieldset class="aud"><legend>Controls</legend><label for="msens">Aim speed <output id="msenso">'+SET.sens.toFixed(1)+'×</output></label><input type="range" id="msens" min="2" max="30" step="1" value="'+Math.round(SET.sens*10)+'"><p class="dim">Applies to the mouse and the gamepad sticks.</p></fieldset>'+
 '<fieldset class="aud"><legend>Display</legend>'+gfxButton()+'<label class="chk"><input type="checkbox" id="mflash"'+(SET.reduceFlashes?' checked':'')+'> Fewer bright flashes (dims lightning and explosions)</label><label class="chk"><input type="checkbox" id="mtips"'+(SET.tips?' checked':'')+'> First-night tips</label></fieldset>'+
 '<fieldset class="aud"><legend>Progress</legend><button class="btn ghost sm" data-meta="erase"'+(CHECKPOINT?'':' disabled')+'>Erase saved campaign</button><p class="dim">The campaign saves at the start of each night. Saved only in this browser; nothing is sent anywhere.</p></fieldset>'+
 '<div class="row"><button class="btn" data-meta="back">Back</button></div>')}
$('ui').addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-meta]');if(!b||b.disabled)return;const a=b.dataset.meta;
 if(a==='settings')settingsPanel(G.state==='paused'?'pause':'title');
 else if(a==='back'){if(metaBack==='pause')pausePanel();else titlePanel()}
 else if(a==='mute'){toggleMute();b.setAttribute('aria-pressed',muted);b.textContent=muted?'Sound off':'Sound on'}
 else if(a==='continue'){if(loadCampaign()){G.state='brief';briefPanel()}}
 else if(a==='new'){if(CHECKPOINT&&b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='Click again: replace the saved campaign';return}resetAll();G.state='brief';briefPanel()}
 else if(a==='erase'){if(b.dataset.armed!=='1'){b.dataset.armed='1';b.textContent='Click again to erase';return}eraseCampaign();META_NOTICE='';settingsPanel()}
});
$('ui').addEventListener('input',e=>{const id=e.target.id,v=+e.target.value;
 if(id==='mvol'){SET.vol=mNum(v/100,0,1,1);applyAudio();saveSettings();$('mvolo').textContent=pctS(SET.vol)}
 if(id==='mmus'){SET.music=mNum(v/100,0,1,.7);applyAudio();saveSettings();$('mmuso').textContent=pctS(SET.music)}
 if(id==='msens'){SET.sens=mNum(v/10,.2,3,1);saveSettings();$('msenso').textContent=SET.sens.toFixed(1)+'×'}});
$('ui').addEventListener('change',e=>{const id=e.target.id;if(id==='mflash'){SET.reduceFlashes=!!e.target.checked;saveSettings()}if(id==='mtips'){SET.tips=!!e.target.checked;saveSettings()}});
/* Browser smoke (?smoke=1, ?smoke=settings; &stay=1 keeps it on screen for a screenshot), 26 Nov: records console errors and
   warnings, then takes the real path a new player takes (title, Begin, Take position, three shots). Runs only when asked. */
if(/[?&]smoke=/.test(location.search)){const SE=[],q=new URLSearchParams(location.search),mode=q.get('smoke');addEventListener('error',e=>SE.push(String(e.message)));
 for(const l of['error','warn']){const o=console[l].bind(console);console[l]=(...a)=>{SE.push(l+': '+a.map(String).join(' ').slice(0,200));o(...a)}}
 const w=ms=>new Promise(r=>setTimeout(r,ms));
 (async()=>{await w(2500);const R={title:G.state==='title'&&/Your goal/.test($('ui').textContent)};
  if(mode==='settings'){$('ui').querySelector('[data-meta=settings]').click();R.settings=/Aim speed/.test($('ui').textContent)}
  else{$('ui').querySelector('[data-act=begin],[data-meta=continue]').click();await w(300);const go=$('ui').querySelector('[data-act=go]');if(go)go.click();await w(+(q.get('wait')||5000));
   for(let i=0;i<3;i++){G.cd=0;G.reload=0;fire();await w(400)}}
  Object.assign(R,{state:G.state,night:G.night,t:+G.t.toFixed(2),subtitle:subNow&&subNow.txt?String(subNow.txt).slice(0,60):null,queued:subs.length,webgl:!!gl,errors:SE.length,firstErrors:SE.slice(0,3)});R.pass=R.title&&SE.length===0&&(mode==='settings'?R.settings:R.state==='play');
  if(q.get('stay')!=='1')document.title='AUTOTEST SMOKE '+JSON.stringify(R)})()}
