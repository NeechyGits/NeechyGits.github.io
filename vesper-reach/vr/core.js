'use strict';
/* ============ core: helpers, data, state ============ */
const $=id=>document.getElementById(id);
const STAGE=$('stage');
let GLC=$('gl');
const HC=$('hud'),H=HC.getContext('2d');
const S=document.createElement('canvas'),X=S.getContext('2d');
const WW=3200,WH=1800;
let VW=1280,VH=720,DPR=1,SD=1,HD=1,QS=1;
let gl=null,ctx2=null;
/* Graphics quality tiers. px = scene pixel budget; lights = dynamic per-pixel lights; wall = cliff texture
   density; shadow = creature cast shadows; sharp = post sharpening; bloom = bloom levels. Saved per browser. */
const QUAL={low:{label:'Low',px:1.5e6,lights:4,wall:1,shadow:0,sharp:0,bloom:1},
 medium:{label:'Medium',px:2.4e6,lights:6,wall:1,shadow:0,sharp:.25,bloom:2},
 high:{label:'High',px:3.4e6,lights:8,wall:2,shadow:1,sharp:.35,bloom:2},
 ultra:{label:'Ultra',px:5.2e6,lights:8,wall:2,shadow:1,sharp:.4,bloom:2}};
const QORDER=['low','medium','high','ultra'];
let QUALITY='high';try{const q=localStorage.getItem('vr-quality');if(QUAL[q])QUALITY=q}catch(e){}
function QL(){return QUAL[QUALITY]}
function setQuality(q){if(!QUAL[q])return;const wall0=QL().wall;QUALITY=q;try{localStorage.setItem('vr-quality',q)}catch(e){}
 QS=1;resize();if(QL().wall!==wall0&&typeof genWall==='function'){try{genWall()}catch(e){console.error(e)}}}
function gfxButton(){return '<button class="btn ghost" data-act="gfx" title="Low, Medium, High or Ultra. Saved in this browser.">Graphics: '+QL().label+'</button>'}
const lerp=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const sstep=(a,b,v)=>{const k=clamp((v-a)/(b-a),0,1);return k*k*(3-2*k)};
const R=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function hex(h){return[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
function mixc(a,b,k){const A=hex(a),B=hex(b);return 'rgb('+((A[0]+(B[0]-A[0])*k)|0)+','+((A[1]+(B[1]-A[1])*k)|0)+','+((A[2]+(B[2]-A[2])*k)|0)+')'}
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function wrap(g,txt,maxW){const w=String(txt).split(' ');const lines=[];let l='';for(const a of w){const t=l?l+' '+a:a;if(g.measureText(t).width>maxW&&l){lines.push(l);l=a}else l=t}if(l)lines.push(l);return lines}
function fmtT(s){s=Math.max(0,Math.ceil(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
const ROMAN=['I','II','III','IV','V'];
function makeNoise(seed){const r=rng(seed),p=new Uint8Array(512),q=new Uint8Array(256),val=new Float32Array(256);
 for(let i=0;i<256;i++){q[i]=i;val[i]=r()}for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));const t=q[i];q[i]=q[j];q[j]=t}for(let i=0;i<512;i++)p[i]=q[i&255];
 return(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),X0=xi&255,Y0=yi&255,X1=(X0+1)&255,Y1=(Y0+1)&255;
  const a=val[p[p[X0]+Y0]],b=val[p[p[X1]+Y0]],c=val[p[p[X0]+Y1]],d=val[p[p[X1]+Y1]];return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}}
function fbm(n,x,y,o){let s=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){s+=n(x*f,y*f)*a;t+=a;a*=.5;f*=2.03}return s/t}
function resize(){
 const r=STAGE.getBoundingClientRect();DPR=Math.min(window.devicePixelRatio||1,2);VW=Math.max(320,r.width);VH=Math.max(320,r.height);
 SD=Math.max(.5,Math.min(DPR,Math.sqrt(QL().px/(VW*VH)))*QS);
 S.width=Math.round(VW*SD);S.height=Math.round(VH*SD);GLC.width=S.width;GLC.height=S.height;
 HD=DPR;HC.width=Math.round(VW*HD);HC.height=Math.round(VH*HD);
 if(gl&&typeof glResize==='function')glResize();
}
addEventListener('resize',resize);

/* ============ night data ============ */
const NIGHTS=[
 {name:'Landfall',dur:70,iv0:3.8,iv1:2.2,cap:8,fog:.25,storm:0,rain:0,aur:1,w:{skit:1},theme:['#04061a','#12304a','#8a6bd0'],gr:{l:[.012,.02,.035],g:[1,1,1.04],s:1},
  brief:'First night on the ridge. The swarm tests the walls. Hold the right mouse button to scope in, hold Shift to steady your breath, and put far targets on the diamond to correct for wind.'},
 {name:'Static',dur:90,iv0:3.4,iv1:1.8,cap:10,fog:.6,storm:0,rain:.35,aur:.5,w:{skit:.55,leap:.25,drone:.2},theme:['#050a14','#103c4a','#4aa0c0'],gr:{l:[.02,.03,.035],g:[.98,1.02,1.03],s:.85},
  brief:'Fog rolls up out of the Hollow. Leapers clear the gap in one jump, and Harvester drones, colony machines the swarm has rewired, come in low over the wall. Both can be shot in flight. In the fog, press E to fire a flare that lights a wide patch of the Hollow, and F for your lamp.'},
 {name:'Ion Storm',dur:100,iv0:3,iv1:1.6,cap:12,fog:.45,storm:1,rain:1,aur:0,w:{skit:.4,leap:.2,drone:.2,brute:.2},theme:['#060810','#2a2a4a','#9a7ad0'],gr:{l:[.01,.015,.03],g:[.95,1,1.08],s:.8},
  brief:'Lightning shows everything for a heartbeat. Brutes climb in armoured plates. They take four hits, or one clean headshot.'},
 {name:'Red Sun',dur:110,iv0:2.6,iv1:1.25,cap:14,fog:.4,storm:0,rain:0,aur:.4,w:{skit:.3,leap:.28,drone:.2,brute:.22},theme:['#12040a','#5a1a28','#e0604a'],gr:{l:[.035,.01,.012],g:[1.1,.93,.9],s:.95},
  brief:'The red dwarf climbs early and they come thick and fast. Ines is short on rounds. Cover her wall when you can.'},
 {name:'The Chorus',dur:150,iv0:2.8,iv1:1.5,cap:12,fog:.55,storm:1,rain:.8,aur:.6,w:{skit:.35,leap:.25,drone:.2,brute:.2},theme:['#07041a','#3a1a5a','#c070ff'],gr:{l:[.025,.01,.04],g:[1.05,.95,1.08],s:.9},boss:true,
  brief:'Something very large is climbing out of the Hollow. Three sensing nodes glow along its crown. Burn them out while they are open, before it reaches the relays.'}
];
const SCRIPTS=[
 [[2,'COMMAND','Aster, Birch, the convoy is rolling. 120 people on the ridge road behind you. Hold the relays until dawn.'],
  [9,'INES','Birch here. I can see your lamp, Aster. Keep it low.'],
  [18,'SYSTEM','Hold RIGHT MOUSE to scope in. Left click fires. The bolt takes a moment to cycle.'],
  [34,'SYSTEM','Far-wall targets drift with the wind. Put the target on the diamond in your scope.'],
  [52,'INES','Tin says the swarm is learning our schedule. I do not like that.']],
 [[3,'COMMAND','Visibility is dropping. The Hollow is exhaling again.'],
  [14,'INES','If I show a card at my window, zoom in and read it. It will say what I can see and you cannot.'],
  [40,'COMMAND','Harvester drones are back online and they are not ours any more.']],
 [[3,'COMMAND','Storm cell over the ridge. Flashes will light the Hollow. Use them.'],
  [30,'INES','Brutes. Head or four rounds, your choice.']],
 [[3,'INES','Red sun is up. They hate the glare. They come anyway.'],
  [40,'COMMAND','Convoy is one night from the harbour. One more push, both relays.']],
 [[3,'COMMAND','The Hollow is singing. All stations, confirm.'],
  [8,'INES','Birch confirms. Aster, whatever that is, we kill the eyes.'],
  [20,'SYSTEM','The Chorus is rising. Shoot its nodes only when they are open. Watch the growth bar.']]
];
const STORY=[
 {t:'The medic\'s request',x:'Dawn on the ridge. Hale, the convoy medic, comes on the radio. One of her patients, a girl of about nine, will not stop shaking, and the tail trucks are down to a handful of rounds. She asks if you can spare some for her guards. Ines is listening on the open channel.',
  c:[{l:'Send 8 rounds to the convoy',d:'You lose 8 reserve rounds. The rear guard holds, and 4 more people are counted safe.',f:()=>{G.reserve=Math.max(0,G.reserve-8);G.souls=Math.min(120,G.souls+4);G.bond=Math.min(1,G.bond+.06);G.flags.medic='sent';return 'The guards hold the rear trucks. Ines says nothing on the channel, but her lamp blinks twice across the Hollow.'}},
     {l:'Keep your rounds',d:'You need every shot you have. The convoy loses 3 people at the tail.',f:()=>{G.souls=Math.max(0,G.souls-3);G.flags.medic='kept';return 'The rear guard runs dry before the next camp. Three people do not make it. Hale does not call again.'}}]},
 {t:'Six on the cairn',x:'A surveyor patrol of six is pinned at a cairn south of the road. The swarm has not found them yet. Command asks whether you will guide them in with flares or hold your supplies for the relay.',
  c:[{l:'Fire flares to guide them in',d:'Costs 2 flares. Six more people are counted safe.',ok:()=>G.flares>=2,f:()=>{G.flares-=2;G.souls=Math.min(120,G.souls+6);G.flags.cairn='guided';return 'Two red stars drift over the south ridge. Six small lights climb toward the road in a line. Tin counts them out loud.'}},
     {l:'Hold your supplies',d:'The patrol is on its own. Your nerve takes a knock.',f:()=>{G.dread=Math.min(1,G.dread+.12);G.flags.cairn='left';return 'The channel goes quiet near the cairn. You tell yourself it was the right call. You do not sleep.'}}]},
 {t:'Ines on the mast',x:'Relay Birch\'s mast is cracking in the wind. Ines says she can hold one more night if you talk her through the bracing, or she can fall back to the convoy and leave the east wall to chance.',
  c:[{l:'Talk her through the repairs',d:'Costs 20 marks. Relay Birch is mended by 35% and Ines trusts you more.',ok:()=>G.marks>=20,f:()=>{G.marks-=20;G.hpB=Math.min(100,G.hpB+35);G.bond=Math.min(1,G.bond+.15);G.flags.mast='repaired';return 'It takes two hours and a lot of swearing. By the end you can hear her laughing. The mast stops groaning.'}},
     {l:'Tell her to hold on as she is',d:'Relay Birch loses 10% and Ines is not pleased. You earn 10 marks of salvaged parts.',f:()=>{G.hpB=Math.max(10,G.hpB-10);G.bond=Math.max(0,G.bond-.1);G.marks+=10;G.flags.mast='ignored';return 'She holds. She does not thank you. When you ask if she is all right, she says "Ask me at dawn."'}}]},
 {t:'The bridge',x:'Command offers to blow the upper bridge behind the convoy. It will slow the swarm and the Chorus, but ten people are still on the wrong side. Command needs an answer before the sun comes up.',
  c:[{l:'Cut the bridge',d:'Ten people are lost. The last night is slower to build.',f:()=>{G.souls=Math.max(0,G.souls-10);G.flags.bridge='cut';return 'The bridge goes down in a long orange flash. For a minute no one on the channel speaks. Then Ines says, quietly, "Understood."'}},
     {l:'Keep the bridge open',d:'Everyone gets across, but the last night is faster.',f:()=>{G.flags.bridge='open';return 'You tell Command to wait. The stragglers cross at a run with their children under their arms. The bridge is still standing when the last truck passes.'}}]}
];
const SHOP=[
 {id:'ammo',n:'Rifle rounds',d:'+10 rounds in reserve.',c:25,f:()=>{G.reserve+=10},ok:()=>true},
 {id:'flare',n:'Flares',d:'+2 flares. They light a wide patch of the Hollow for a while.',c:20,f:()=>{G.flares+=2},ok:()=>true},
 {id:'fix',n:'Patch Aster',d:'Restore 40 hull to your relay.',c:35,f:()=>{G.hpA=Math.min(100,G.hpA+40)},ok:()=>G.hpA<100},
 {id:'fixb',n:'Send parts to Ines',d:'Restore 40 hull to Relay Birch.',c:35,f:()=>{G.hpB=Math.min(100,G.hpB+40);G.bond=Math.min(1,G.bond+.1)},ok:()=>G.hpB<100},
 {id:'patch',n:'Patch (repair bot)',d:'Slowly repairs Relay Aster during the night.',c:70,f:()=>{UP.patch=true},ok:()=>!UP.patch},
 {id:'tin',n:'Tin (sentry bot)',d:'Shoots anything that reaches your relay. Press Q for overwatch: for 9 seconds Tin hunts whatever is near your crosshair, on either wall.',c:90,f:()=>{UP.tin=true},ok:()=>!UP.tin},
 {id:'tin2',n:'Tin overclock',d:'Tin fires faster, on its own and during overwatch. Two levels.',c:60,f:()=>{UP.tin2++},ok:()=>UP.tin&&UP.tin2<2},
 {id:'scout',n:'Wisp (scout drone)',d:'Press V to send Wisp. It lights your crosshair for 11 seconds with no battery cost. Cooldown 26 seconds.',c:80,f:()=>{UP.scout=true},ok:()=>!UP.scout},
 {id:'lungs',n:'Steady lungs',d:'Hold your breath longer. Up to three levels.',c:50,f:()=>{UP.lungs++},ok:()=>UP.lungs<3},
 {id:'steady',n:'Scope stabiliser',d:'Less scope sway. Up to two levels.',c:60,f:()=>{UP.steady++},ok:()=>UP.steady<2}
];

/* ============ state ============ */
const FAR={x:2450,y:640};
const WFX=1150;
const G={state:'loading',night:1,t:0,dawn:0,marks:0,kills:0,souls:120,hpA:100,hpB:100,clip:5,reserve:20,flares:3,lamp:false,bat:100,
 breath:1,gasp:false,cd:0,reload:0,dread:0,bond:.3,flash:0,shake:0,hurt:0,wind:0,spT:2,inesT:3,tinT:2,sigCd:0,sigT:0,reply:0,
 script:0,chorus:null,boltQueued:false,nightKills:0,reason:'',flareCd:0,hitMark:0,thunderT:0,flashT:5,
 focus:0,focusCd:0,scout:0,scoutCd:0,flags:{},tracer:null,bolt:null,ibx:2150,iby:1050,itr:null,tinTr:null,blink:0,fogB:0,intro:0,
 callT:4,wasScoped:false,wasHold:false,heartT:0,ss:null,ssT:6,kick:0,fireFlash:0,inesFlash:0,tinFlash:0};
const UP={patch:false,tin:false,tin2:0,scout:false,lungs:0,steady:0};
let T_=0,uid=0,SNAP=null,LWARM=0;
let E=[],PA=[],FL=[],CO=[],POP=[],SMK=[],SHS=[],STM=[],CAS=[],SPL=[];
const RAIN=[],MOTE=[],SP=[];
const cam={x:1700,y:800,tx:1700,ty:800,ex:1700,ey:800,zoom:1,zt:1};
const mouse={nx:.5,ny:.45};
let locked=false,lockFailed=false,scopeHeld=false;
const keys={};
let placard={txt:'ALL QUIET',hold:0};
let subs=[],subNow=null;
let whisper={txt:'',x:0,y:0,t:0};
for(let i=0;i<220;i++)RAIN.push({x:Math.random(),y:Math.random(),l:R(14,30),s:R(.9,1.6)});
for(let i=0;i<120;i++)MOTE.push({x:Math.random(),y:Math.random(),z:R(.2,1),ph:Math.random()*6.3});
for(let i=0;i<200;i++)SP.push({x:R(0,WW),y:R(800,1650),vy:R(-16,-5),ph:R(0,6.3),c:Math.random()<.65?0:1,sz:R(.8,2.2)});
function say(who,txt,dur){subs.push({who,txt,dur:dur||Math.max(4,txt.length*.065)})}
function scaleNow(){return VH/900*cam.zoom}
function w2s(x,y){const s=scaleNow();return[(x-cam.ex)*s+VW/2,(y-cam.ey)*s+VH/2]}
function para(pf){return[(cam.ex-1600)*(1-pf),(cam.ey-900)*(1-pf)*.35]}
