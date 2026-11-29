'use strict';
/* ============ actions, spawning, simulation ============ */
function snapshot(){SNAP={night:G.night,marks:G.marks,souls:G.souls,hpA:G.hpA,hpB:G.hpB,reserve:G.reserve,flares:G.flares,bond:G.bond,kills:G.kills,dread:G.dread,flags:Object.assign({},G.flags),UP:Object.assign({},UP)}}
function restoreSnap(){if(!SNAP)return;const u=SNAP.UP;Object.assign(G,SNAP);delete G.UP;Object.assign(UP,u);G.flags=Object.assign({},SNAP.flags)}
function clearWorld(){E=[];PA=[];FL=[];CO=[];POP=[];SMK=[];CAS=[];SPL=[];subs=[];subNow=null}
function resetAll(){
 Object.assign(G,{night:1,t:0,dawn:0,marks:0,kills:0,souls:120,hpA:100,hpB:100,clip:5,reserve:20,flares:3,lamp:false,bat:100,breath:1,gasp:false,cd:0,reload:0,dread:0,bond:.3,chorus:null,flags:{},focus:0,focusCd:0,scout:0,scoutCd:0,tracer:null,bolt:null});
 Object.assign(UP,{patch:false,tin:false,tin2:0,scout:false,lungs:0,steady:0});clearWorld();SNAP=null;
}
function startNight(){
 hidePanel();snapshot();
 G.hpA=Math.min(100,G.hpA+(G.night>1?15:0));G.hpB=Math.min(100,G.hpB+(G.night>1?15:0));
 Object.assign(G,{state:'play',t:0,dawn:0,clip:5,cd:0,reload:0,lamp:false,bat:100,breath:1,gasp:false,spT:2,inesT:3,tinT:2,script:0,chorus:null,flash:0,
  focus:0,focusCd:0,scout:0,scoutCd:0,tracer:null,bolt:null,itr:null,tinTr:null,nightKills:0,flareCd:0,thunderT:0,flashT:R(6,12),intro:5});
 G.dread=Math.max(0,G.dread-.4);clearWorld();
 cam.x=cam.tx=1700;cam.y=cam.ty=820;cam.zoom=cam.zt=1;placard={txt:'ALL QUIET',hold:0};SFX.blip();
}
function aimPoint(){return{x:cam.ex,y:cam.ey}}
function startReload(){if(G.reload>0||G.clip>=5||G.reserve<=0)return;G.reload=1.7;SFX.bolt();sfxNoise(.05,.3,'bandpass',1400,1400,.3,0,.9)}
function toggleLamp(){if(G.lamp){G.lamp=false;SFX.blip();return}if(G.bat>25){G.lamp=true;SFX.blip()}}
function launchFlare(){if(G.flares<=0||G.flareCd>0){SFX.dry();return}G.flares--;G.flareCd=1.2;const a=aimPoint();FL.push({x:a.x,y:a.y-90,vy:12,life:15,ph:Math.random()*9});SFX.flare()}
function signal(){
 if(G.sigCd>0)return;G.sigCd=8;G.sigT=1.2;SFX.beep(880);SFX.beep(880,.2);SFX.beep(880,.4);
 G.dread=Math.max(0,G.dread-.18);G.bond=Math.min(1,G.bond+.04);
 setTimeout(()=>{G.reply=1.4;SFX.beep(660);SFX.beep(660,.2)},1100);
 if(Math.random()<.5)setTimeout(()=>say('INES',pick(['Still here, Aster.','Got your light.','Breathe. I have your wall.','Two lamps, one night.']),3.2),1500);
}
function crewFocus(){if(!UP.tin){say('SYSTEM','Tin is not on your crew yet. You can buy it at the next resupply.',3.5);return}if(G.focusCd>0||G.focus>0){SFX.dry();return}G.focus=9;G.focusCd=22;SFX.servo();say('TIN','Overwatch. I will take what is near your crosshair.',3.5)}
function scoutOrder(){if(!UP.scout){say('SYSTEM','Wisp is not on your crew yet. You can buy it at the next resupply.',3.5);return}if(G.scoutCd>0||G.scout>0){SFX.dry();return}G.scout=11;G.scoutCd=26;SFX.beep(1200);SFX.beep(1500,.12);say('WISP','Light is on your crosshair.',3)}
function makeBolt(){const pts=[];let x=R(600,2800);for(let y=-20;y<=700;y+=30){pts.push([x,y]);x+=R(-60,60)}const br=[];const k=6+Math.floor(R(0,8));let bx=pts[k][0],by=pts[k][1];br.push([bx,by]);for(let i=0;i<8;i++){bx+=R(-70,30);by+=R(25,45);br.push([bx,by])}return{pts,br}}
function depthOf(e){if(e.type==='leap'&&e.p>0)return lerp(1,.1,e.p);if(e.type==='drone')return lerp(.9,.1,e.p);return e.side==='far'?1:.08}
function rangeAt(x,y){let best=null,bd=1e9;for(const e of E){if(e.dead||e.type==='ghost')continue;const d=Math.hypot(e.x-x,e.y-y);if(d<70*Math.max(.5,e.s)&&d<bd){bd=d;best=e}}
 if(best)return Math.round(lerp(22,430,depthOf(best)));if(y<rimAt(clamp(x,0,WW)))return null;if(y<1450)return Math.round(400+(y-640)*.08);return Math.round(lerp(190,25,clamp((y-1450)/330,0,1)))}
/* round 12, 28 Nov 2026: unscoped, the crosshair cannot reach down your own wall (the view stops above the deck), so the
   first unscoped miss while a climber on the near cliff is below the crosshair gets one tip (respects Settings > tips) */
let lowMissTipShown=false;
function lowMissTip(a){if(lowMissTipShown||!SET.tips||cam.zoom>1.6)return;
 for(const e of E){if(e.dead||e.flee||e.side!=='near'||e.type==='ghost'||e.type==='drone')continue;
  if(e.y>a.y+40&&Math.abs(e.x-a.x)<VW/scaleNow()*.6){lowMissTipShown=true;say('SYSTEM','Too low: hold RIGHT MOUSE to scope down the wall.',4.5);return}}}
function fire(){
 if(G.reload>0||G.cd>0)return;
 if(G.clip<=0){SFX.dry();startReload();return}
 G.clip--;G.cd=.95;G.boltQueued=true;SFX.shot();rumble(.6,.25,140);
 const sc0=scaleNow();G.tracer={x0:cam.ex+VW/2/sc0*.4,y0:cam.ey+VH/2/sc0*1.05,x1:cam.ex+G.wind*20,y1:cam.ey,t:.18};
 G.kick=1;G.fireFlash=1;
 for(let i=0;i<6;i++)SMK.push({x:cam.ex+VW/2/sc0*.4+R(-6,6),y:cam.ey+VH/2/sc0*.8,vx:R(-20,20),vy:R(-30,-10),r:R(6,12)/sc0,life:1.2,max:1.2,a:.16,sc:1});
 const a=aimPoint();let best=null;const tg=[];
 for(const e of E){if(e.dead||e.flee)continue;tg.push({e,x:e.x,y:e.y,s:e.s*(e.big||1),kind:e.type})}
 if(G.chorus&&G.chorus.alive)for(const nd of chorusNodes())tg.push({node:nd,x:nd.x,y:nd.y,s:1.4,kind:'node',r:nd.r});
 for(const t of tg){
  const dep=t.node?1:depthOf(t.e),bx=a.x+G.wind*36*dep,by=a.y;let hit=false,head=false;
  if(t.node)hit=Math.hypot(bx-t.x,by-t.y)<t.r*1.05&&t.node.open;
  else{const br=Math.max(15,28*t.s),hr=Math.max(9,10*t.s);
   if(t.kind!=='drone'&&Math.hypot(bx-t.x,by-(t.y-21*t.s))<hr){hit=true;head=true}else if(Math.hypot(bx-t.x,by-t.y)<br)hit=true}
  if(hit&&(!best||t.s>best.s)){best=t;best.head=head;best.dep=dep}
 }
 if(!best){lowMissTip(a);return}
 G.hitMark=.25;const dly=best.dep>.5?.28:0;
 if(best.node){const nd=best.node;nd.hp--;burst(nd.x,nd.y,22,'#ff8cf0',260,3.5);SFX.hit(0,dly);nd.flash=.4;
  if(nd.hp<=0){nd.dead=true;POP.push({x:nd.x,y:nd.y-40,txt:'NODE DOWN',life:1.6,c:'#ff8cf0'});SFX.boom();G.shake=.8;G.flash=.5*flashK();checkChorus()}return}
 const e=best.e;
 if(e.type==='ghost'){e.fade=true;POP.push({x:e.x,y:e.y-30,txt:'NOTHING THERE',life:1.4,c:'#c58bff'});G.dread=Math.min(1,G.dread+.04);G.hitMark=0;return}
 e.hp-=best.head?99:1;SFX.hit(clamp((e.x-cam.ex)/900,-1,1),dly);
 burst(e.x,e.y-(best.head?20*e.s:0),14,e.type==='drone'?'#ffd27f':'#7fffe8',180,2.6);
 if(e.type==='drone')burst(e.x,e.y,8,'#ffffff',260,1.4);
 if(best.head)POP.push({x:e.x,y:e.y-30*e.s,txt:'HEADSHOT',life:1.2,c:'#ffb347'});
 if(e.hp<=0)killE(e,best.head);
}
function killE(e,head){
 if(e.dead)return;e.dead=true;G.kills++;G.nightKills++;
 const m={skit:6,leap:12,drone:14,brute:25}[e.type]||0,g=Math.round(m*(head?1.5:1));G.marks+=g;
 if(g)POP.push({x:e.x+20,y:e.y-10,txt:'+'+g,life:1.1,c:'#9fe8ff'});
 CO.push({x:e.x,y:e.y,s:e.s,big:e.big||1,type:e.type,side:e.side,vy:0,life:1.6,rot:0,ph:e.ph,veins:e.veins});
 burst(e.x,e.y,20,e.type==='drone'?'#ffcf7a':'#6ffff0',240,3);
 if(e.type==='drone'){sfxNoise(.5,.4,'lowpass',2500,200,clamp((e.x-cam.ex)/900,-1,1),.6);for(let i=0;i<5;i++)SMK.push({x:e.x,y:e.y,vx:R(-30,30),vy:R(-40,-10),r:R(8,16)*e.s,life:2,max:2,a:.2,sc:1})}
 if(e.side==='far'&&e.att){G.bond=Math.min(1,G.bond+.03);if(Math.random()<.5)say('INES',pick(['Got it off me. Thank you.','Good shot, Aster.','That was close.']),3)}
}
function burst(x,y,n,col,spd,sz){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=R(.2,1)*spd;PA.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,life:R(.4,1.1),col,sz:R(1,sz)})}}
function spawn(type,side){
 const e={id:++uid,type,side,p:0,hp:1,x:0,y:0,s:.4,ph:Math.random()*9,wob:Math.random()*6.3,att:false,attT:0,dead:false,off:R(-170,170),sx:0,sy:0,stalk:0,flee:false,big:1,fade:false,alpha:1,warn:false};
 if(type==='skit')e.T=side==='near'?R(12,16):R(17,24);
 if(type==='brute'){e.side='near';e.T=R(22,28);e.hp=4;e.big=1.35}
 if(type==='leap'){e.side='far';e.sx=R(1500,2800);e.sy=R(900,1180);e.stalk=R(4,9);e.T=2.2}
 if(type==='drone'){e.side='near';e.hp=2;e.T=R(9,12);e.sx=R(300,3000);e.sy=R(480,800);
  const vr=rng(e.id*13+7);e.veins=[];for(let k=0;k<5;k++){let x=(vr()-.5)*30,y=(vr()-.5)*10;const pts=[[x,y]];for(let j=0;j<5;j++){x+=(vr()-.5)*10;y+=(vr()-.5)*6;pts.push([x,y])}e.veins.push(pts)}}
 if(type==='ghost'){e.T=R(9,13);e.side=Math.random()<.5?'far':'near';e.gl=0}
 if(e.side==='near'&&type!=='drone'&&type!=='leap')e.sx=R(650,2600);
 if(e.side==='far'&&type!=='leap')e.sx=R(1500,3000);
 if(type==='skit'&&e.side==='near'&&Math.random()<.5)SFX.screech((e.sx-1600)/1600);
 if(type==='drone')SFX.drone((e.sx-1600)/1600);
 posE(e);E.push(e);return e;
}
function posE(e){
 const p=e.p,t=T_;
 if(e.type==='leap'){if(p<=0){e.x=e.sx+Math.sin(t*3+e.wob)*3;e.y=e.sy;e.s=.4;return}
  e.x=lerp(e.sx,1600+e.off*.6,p);e.y=lerp(e.sy,1765,p)-Math.sin(Math.PI*p)*260;e.s=lerp(.4,2.4,Math.pow(p,1.4));return}
 if(e.type==='drone'){const q=p*p*(3-2*p);e.x=lerp(e.sx,1600+e.off*.8,q)+Math.sin(p*9+e.wob)*40*(1-p*.6);e.y=lerp(e.sy,1690,q)+Math.sin(p*7+e.wob)*26*(1-p);e.s=lerp(.35,2.1,Math.pow(p,1.3));return}
 if(e.side==='near'){e.x=lerp(e.sx,1600+e.off,Math.pow(p,.8))+Math.sin(t*2+e.wob)*18*(1-p);e.y=lerp(1400,1772,Math.pow(p,1.15));e.s=lerp(.3,2.3,Math.pow(p,1.6));return}
 const tx=FAR.x+e.off*.25;e.x=lerp(e.sx,tx,Math.pow(p,.9))+Math.sin(t*2.4+e.wob)*12*(1-p);e.y=lerp(1330,FAR.y+10,p)+Math.sin(t*3+e.wob)*5;e.s=.38;
}
function spawnLogic(dt){
 const N=NIGHTS[G.night-1];G.spT-=dt;if(G.spT>0)return;
 const pr=Math.min(1,G.t/N.dur);G.spT=lerp(N.iv0,N.iv1,pr)*R(.7,1.3)*(G.flags.bridge==='cut'&&G.night===5?1.3:1);
 if(E.filter(e=>!e.dead&&e.type!=='ghost').length>=N.cap)return;
 let tot=0;for(const k in N.w)tot+=N.w[k];let r=Math.random()*tot,type='skit';for(const k in N.w){r-=N.w[k];if(r<=0){type=k;break}}
 spawn(type,Math.random()<.5?'near':'far');
 if(G.night>=4&&Math.random()<.25)spawn('skit',Math.random()<.5?'near':'far');
}
function chorusNodes(){const c=G.chorus;if(!c)return[];const gs=.35+.65*c.g,topY=1500-c.g*1000;
 return c.nodes.filter(n=>!n.dead).map(n=>{n.x=1700+n.dx*gs;n.y=topY+n.dy*gs;n.r=44*gs;n.open=Math.sin(T_*.7+n.ph)>-.35;return n})}
function checkChorus(){const c=G.chorus;if(!c)return;if(c.nodes.every(n=>n.dead)){c.alive=false;G.flash=flashK();G.shake=1.5;SFX.boom();say('INES','It is quiet. Aster, it is quiet.',5);beginDawn()}}
function beginDawn(){G.state='dawning';G.dawn=0;SFX.dawn();for(const e of E)if(!e.dead){e.flee=true;e.fleeT=R(.5,3)}say('COMMAND','Sunrise on the ridge. All stations hold fire.',5)}
function gameOver(reason){if(G.state==='over')return;G.reason=reason;G.state='over';overPanel();if(document.pointerLockElement)document.exitPointerLock()}
function finishNight(){if(document.pointerLockElement)document.exitPointerLock();if(G.night>=5){G.state='win';eraseCampaign();winPanel()}else{G.marks+=20;G.state='story';storyPanel()}}
function onAttach(e){
 const loss={skit:1,leap:2,drone:2,brute:4}[e.type]||0;
 if(e.type!=='ghost'){G.souls=Math.max(0,G.souls-loss);if(loss)POP.push({x:e.x,y:e.y-50*e.s,txt:'-'+loss+' on the road',life:2,c:'#ff8b7a'})}
 if(e.side==='near'){G.shake=1;SFX.hurt(clamp((e.x-cam.ex)/900,-1,1));G.hurt=1;rumble(.9,.6,250)}
}
function addSplat(){if(SPL.length>8)SPL.shift();SPL.push({x:R(.18,.82),y:R(.22,.78),r:R(70,170),k:Math.floor(R(0,4)),life:18,rot:R(0,6.3)})}
function lightAt(x,y){
 let L=.1+G.flash*.9,W=0;L+=clamp((cam.zoom-1)/1.8,0,1)*.3;
 const a=aimPoint();
 if(G.lamp){const d=Math.hypot(x-a.x,y-a.y)/260;if(d<1){const l=1-d*d;L=Math.max(L,l);W=Math.max(W,l)}}
 if(G.scout>0){const d=Math.hypot(x-a.x,y-a.y)/340;if(d<1)L=Math.max(L,(1-d*d)*.9)}
 for(const f of FL){const k=Math.min(1,f.life/3),d=Math.hypot(x-f.x,y-f.y)/430;if(d<1){const l=(1-d*d)*.95*k;L=Math.max(L,l);W=Math.max(W,l)}}
 if(G.hpB>0){const d=Math.hypot(x-G.ibx,y-G.iby)/180;if(d<1){const l=(1-d*d)*.8;L=Math.max(L,l);W=Math.max(W,l*.8)}}
 LWARM=W;return clamp(L,0,1);
}
function skyK(){const N=NIGHTS[Math.min(G.night,5)-1];if(G.state==='dawning')return clamp(G.dawn/6,0,1);if(G.state==='play'&&!N.boss)return sstep(.8,1,G.t/N.dur)*.45;if(G.state==='win')return 1;return 0}

function update(dt){
 T_+=dt;pollPad(dt);
 const playing=G.state==='play'||G.state==='dawning';
 const N=NIGHTS[Math.min(G.night,5)-1];
 if(!playing){
  if(G.state!=='paused'){cam.tx=1700+Math.sin(T_*.06)*700;cam.ty=760+Math.sin(T_*.045)*230}
  cam.zoom+=(1-cam.zoom)*(1-Math.exp(-6*dt));
 }else{
  cam.zt=(scopeHeld||padScope)&&G.state==='play'?2.8:1;cam.zoom+=(cam.zt-cam.zoom)*(1-Math.exp(-9*dt));
  const s=scaleNow(),hw=VW/2/s,hh=VH/2/s;if(!locked&&!padActive){cam.tx=hw+mouse.nx*(WW-2*hw);cam.ty=hh+mouse.ny*(WH-2*hh)}
 }
 const s2=scaleNow(),hw2=VW/2/s2,hh2=VH/2/s2;
 cam.tx=clamp(cam.tx,hw2,WW-hw2);cam.ty=clamp(cam.ty,hh2,WH-hh2);
 const sm=playing?(locked||padActive?1:1-Math.exp(-(cam.zoom>1.5?10:14)*dt)):1-Math.exp(-1.2*dt);
 cam.x+=(cam.tx-cam.x)*sm;cam.y+=(cam.ty-cam.y)*sm;
 let sw=0,swy=0;
 if(playing){
  let amp=(cam.zoom>1.4?7:2)/(1+UP.steady*.45)*(1+G.dread*1.2);
  const holding=(keys['shift']||padBreath)&&cam.zoom>1.4&&!G.gasp&&G.breath>0;
  if(holding!==G.wasHold){G.wasHold=holding;if(holding)SFX.inhale();else{SFX.exhale();G.fogB=Math.max(G.fogB,.8)}}
  if(holding){amp*=.1;G.breath-=dt*.3/(1+UP.lungs*.45);if(G.breath<=0){G.breath=0;G.gasp=true;sfxNoise(.5,.3,'bandpass',500,300,0,.2)}}
  else{G.breath=Math.min(1,G.breath+dt*.22);if(G.gasp&&G.breath>.4)G.gasp=false;if(G.gasp)amp*=1.6}
  sw=(Math.sin(T_*1.3)+Math.sin(T_*2.7+1))*amp/s2;swy=(Math.cos(T_*1.1)+Math.sin(T_*3.1))*amp/s2*.8+Math.sin(T_*1.6)*(cam.zoom<1.4?1.2:.4)/s2;
 }
 G.shake=Math.max(0,G.shake-dt*1.6);G.hurt=Math.max(0,G.hurt-dt*1.5);G.flash=Math.max(0,G.flash-dt*(G.flash>.6?2.2:1.4));G.hitMark=Math.max(0,G.hitMark-dt);
 G.kick=Math.max(0,G.kick-dt*4);G.fireFlash=Math.max(0,G.fireFlash-dt*5);G.blink=Math.max(0,G.blink-dt*5);G.fogB=Math.max(0,G.fogB-dt*.35);G.intro=Math.max(0,G.intro-dt);
 if(G.tracer)G.tracer.t-=dt;if(G.itr)G.itr.t-=dt;if(G.tinTr)G.tinTr.t-=dt;
 const shk=G.shake*14/s2,kick=Math.sin(G.kick*Math.PI)*16/s2;
 cam.ex=cam.x+sw+(Math.random()-.5)*shk;cam.ey=cam.y+swy+(Math.random()-.5)*shk-kick;
 const scoped=cam.zoom>1.6;if(scoped!==G.wasScoped){G.wasScoped=scoped;if(scoped){G.blink=1;SFX.scopeIn()}else SFX.scopeOut()}
 if(cam.zoom<1.3&&playing&&Math.sin(T_*1.6)>.995)G.fogB=Math.max(G.fogB,.25);
 G.wind=Math.sin(T_*.13)*.6+Math.sin(T_*.37+2)*.4;
 /* audio mix */
 if(AC&&windG){const tA=AC.currentTime;windG.gain.setTargetAtTime(.06+.08*(N.fog||0)+(N.storm?.06:0),tA,.5);droneG.gain.setTargetAtTime(.035+.12*G.dread,tA,.5);
  whispG.gain.setTargetAtTime(G.dread>.5?(G.dread-.5)*.35:0,tA,.5);whispPan.pan.value=Math.sin(T_*.4);rainG.gain.setTargetAtTime(N.rain>.5?.16*N.rain:N.rain*.05,tA,.8);
  const wd=Math.abs(cam.ex-WFX);waterG.gain.setTargetAtTime(.05*clamp(1-wd/1800,.15,1),tA,.3);waterPan.pan.value=clamp((WFX-cam.ex)/-1200,-1,1);
  const ten=clamp(E.filter(e=>!e.dead&&!e.flee&&e.type!=='ghost').length/8+G.dread*.4+(G.chorus&&G.chorus.alive?.5:0),0,1);musicTick(playing?ten:.15);
  G.callT-=dt;if(G.callT<=0){G.callT=R(3,9)*(1-G.dread*.5);SFX.call()}}
 /* ambient world */
 for(const m of MOTE){m.x+=dt*.01*(1+G.wind*2)*m.z;m.y+=dt*.006*m.z;if(m.x>1)m.x-=1;if(m.x<0)m.x+=1;if(m.y>1)m.y-=1}
 for(const p of SP){p.y+=p.vy*dt;p.x+=(G.wind*12+Math.sin(T_*.7+p.ph)*7)*dt;if(p.y<620||p.x<-20||p.x>WW+20){p.y=R(1420,1660);p.x=R(0,WW)}}
 G.smT=(G.smT||0)-dt;if(G.smT<=0){G.smT=.22;if(G.hpB>0)SMK.push({x:FAR.x-22,y:FAR.y-238,vx:0,vy:-14,r:3,life:5,max:5,a:.14,sc:1,g:1});SHS.push({x:SHIP.x-200,y:SHIP.y-30,vx:0,vy:-10,r:4,life:9,max:9})}
 for(let i=SMK.length-1;i>=0;i--){const p=SMK[i];p.life-=dt;p.x+=(p.vx+G.wind*(p.g?28:8))*dt;p.y+=p.vy*dt;p.r+=dt*(p.g?5:9);if(p.life<=0)SMK.splice(i,1)}
 for(let i=SHS.length-1;i>=0;i--){const p=SHS[i];p.life-=dt;p.x+=(G.wind*14+4)*dt;p.y+=p.vy*dt;p.r+=dt*4;if(p.life<=0)SHS.splice(i,1)}
 G.stT=(G.stT||0)-dt;if(G.stT<=0){G.stT=.18;STM.push({x:R(-3,3),y:0,life:2.2,r:2})}
 for(let i=STM.length-1;i>=0;i--){const p=STM[i];p.life-=dt;p.y-=12*dt;p.x+=Math.sin(T_*2+p.r)*4*dt+G.wind*2*dt;p.r+=dt*3;if(p.life<=0)STM.splice(i,1)}
 for(let i=CAS.length-1;i>=0;i--){const c=CAS[i];c.life-=dt;c.vy+=900*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.rot+=c.vr*dt;if(c.y>VH*.865&&c.vy>0){c.y=VH*.865;c.vy*=-.35;c.vx*=.6;c.vr*=.5}if(c.life<=0)CAS.splice(i,1)}
 for(let i=SPL.length-1;i>=0;i--){SPL[i].life-=dt;if(SPL[i].life<=0)SPL.splice(i,1)}
 G.ssT-=dt;if(G.ssT<=0){G.ssT=R(5,14);G.ss={x:R(0,3600),y:R(20,260),vx:R(-900,-500),vy:R(180,340),life:.9}}
 if(G.ss){G.ss.life-=dt;G.ss.x+=G.ss.vx*dt;G.ss.y+=G.ss.vy*dt;if(G.ss.life<=0)G.ss=null}
 /* Ines' searchlight target */
 {const atk=E.find(e=>e.side==='far'&&e.att&&!e.dead&&!e.flee);let tx,ty;
  if(atk){tx=atk.x;ty=atk.y}else{const fc=E.filter(e=>e.side==='far'&&!e.dead&&!e.flee&&e.type!=='ghost').sort((a,b)=>b.p-a.p)[0];
   if(fc&&Math.sin(T_*.3)>-.2){tx=fc.x;ty=fc.y}else{tx=FAR.x-500+Math.sin(T_*.23)*650;ty=FAR.y+430+Math.sin(T_*.41)*240}}
  G.ibx+=(tx-G.ibx)*(1-Math.exp(-1.6*dt));G.iby+=(ty-G.iby)*(1-Math.exp(-1.6*dt))}
 if(!playing){for(let i=PA.length-1;i>=0;i--){const p=PA[i];p.life-=dt;if(p.life<=0)PA.splice(i,1)}return}
 /* timers */
 G.cd=Math.max(0,G.cd-dt);G.sigCd=Math.max(0,G.sigCd-dt);G.sigT=Math.max(0,G.sigT-dt);G.reply=Math.max(0,G.reply-dt);G.flareCd=Math.max(0,G.flareCd-dt);
 if(G.boltQueued&&G.cd<.45){G.boltQueued=false;SFX.bolt();SFX.casing();CAS.push({x:VW*.70,y:VH*.83,vx:R(140,260),vy:R(-420,-300),rot:0,vr:R(10,20),life:2.2})}
 if(G.reload>0){G.reload-=dt;if(G.reload<=0){const n=Math.min(5-G.clip,G.reserve);G.clip+=n;G.reserve-=n}}
 if(G.clip<=0&&G.reload<=0&&G.reserve>0&&G.cd<=0)startReload();
 if(G.lamp){G.bat-=dt*18;if(G.bat<=0){G.bat=0;G.lamp=false}}else G.bat=Math.min(100,G.bat+dt*10);
 for(let i=FL.length-1;i>=0;i--){const f=FL[i];f.life-=dt;f.y+=f.vy*dt;if(Math.random()<dt*14)SMK.push({x:f.x,y:f.y,vx:R(-6,6),vy:-8,r:3,life:2.5,max:2.5,a:.12,sc:1});if(f.life<=0)FL.splice(i,1)}
 if(N.storm){G.flashT-=dt;if(G.flashT<=0){G.flashT=R(5,12);G.flash=flashK();G.thunderT=R(.5,2);G.bolt=makeBolt()}if(G.thunderT>0){G.thunderT-=dt;if(G.thunderT<=0)SFX.thunder()}}
 if(G.state==='play'){
  G.t+=dt;const sc=SCRIPTS[G.night-1];
  while(G.script<sc.length&&G.t>=sc[G.script][0]){say(sc[G.script][1],sc[G.script][2]);SFX.blip();G.script++}
  spawnLogic(dt);
  if(!N.boss){if(G.t>=N.dur)beginDawn()}
  else{
   if(!G.chorus&&G.t>=14){const ey=[];for(let i=0;i<28;i++)ey.push({dx:R(-430,430),dy:R(-60,220),ph:R(0,6.3),r:R(3,8)});
    G.chorus={g:0,alive:true,eyes:ey,nodes:[{dx:-330,dy:40,hp:4,ph:0,dead:false,flash:0},{dx:0,dy:-110,hp:4,ph:2.1,dead:false,flash:0},{dx:330,dy:60,hp:4,ph:4.2,dead:false,flash:0}]};SFX.boom();G.shake=1;G.flash=.6*flashK()}
   if(G.chorus&&G.chorus.alive){G.chorus.g+=dt/(G.flags.bridge==='cut'?95:G.flags.bridge==='open'?78:85);
    if(Math.random()<dt*.5)SFX.screech(R(-.8,.8));
    if(Math.random()<dt*6){const nd=chorusNodes();if(nd.length){const n=pick(nd);PA.push({x:n.x+R(-20,20),y:n.y+n.r,vx:R(-10,10),vy:R(20,60),life:1.2,col:'#c070ff',sz:R(1.5,3)})}}
    if(G.chorus.g>=1){gameOver('The Chorus reaches the ridge. Both relays go dark in the same second, and the road behind you is open.');return}}
  }
 }else{G.dawn+=dt;if(G.dawn>6.5){finishNight();return}}
 /* dread */
 let dr=-.004;const lookDown=cam.y>1250,lit=lightAt(cam.ex,cam.ey);
 if(lookDown&&lit<.35)dr+=.03;if(lookDown&&lit>=.35)dr-=.01;if(G.lamp)dr-=.012;
 if(Math.abs(cam.x-FAR.x)<420&&Math.abs(cam.y-FAR.y)<400&&cam.zoom>1.4&&G.hpB>0)dr-=.05;
 dr+=E.filter(e=>!e.dead&&e.att).length*.012;
 if(G.state==='play')G.dread=clamp(G.dread+dr*dt,0,1);else G.dread=Math.max(0,G.dread-dt*.1);
 G.heartT-=dt;if(G.dread>.45&&G.heartT<=0){SFX.heart(.4+G.dread*.6);G.heartT=lerp(1.2,.45,G.dread)}
 if(G.dread>.55&&G.state==='play'&&Math.random()<dt*(G.dread-.45)*.9&&E.filter(e=>e.type==='ghost'&&!e.dead).length<3)spawn('ghost',Math.random()<.5?'far':'near');
 if(G.dread>.75&&whisper.t<=0&&Math.random()<dt*.25)whisper={txt:pick(['THE DRONES ARE LISTENING','COUNT THE SOULS AGAIN','LOOK DOWN','IT KNOWS THE ROAD','ARE YOU STILL HUMAN']),x:R(.15,.65),y:R(.2,.7),t:3};
 whisper.t=Math.max(0,whisper.t-dt);
 /* entities */
 for(const e of E){
  if(e.dead)continue;
  if(e.flee){e.fleeT-=dt;if(e.fleeT<=0){e.dead=true;CO.push({x:e.x,y:e.y,s:e.s,big:e.big||1,type:e.type,side:e.side,vy:0,life:1.4,rot:0,ph:e.ph,veins:e.veins})}continue}
  if(e.type==='ghost'){e.p+=dt/e.T;const L=lightAt(e.x,e.y),a=aimPoint(),close=Math.hypot(e.x-a.x,e.y-a.y)<140&&cam.zoom>1.8;
   if(L>.55||close)e.gl+=dt;else e.gl=Math.max(0,e.gl-dt*.5);if(e.gl>.5||e.p>=.85)e.fade=true;if(e.fade){e.alpha-=dt*2.2;if(e.alpha<=0)e.dead=true}posE(e);continue}
  if(e.type==='leap'&&e.p<=0){e.stalk-=dt;if(e.stalk<=0&&!e.leaping){e.leaping=true;e.p=.0001;SFX.leap((e.sx-1600)/1600)}if(!e.leaping){posE(e);continue}}
  if(!e.att){e.p+=dt/e.T;
   if(e.type==='skit'&&e.side==='near'&&e.p>.5&&Math.random()<dt*.8)SFX.scrabble((e.x-cam.ex)/900,.05+e.p*.12);
   if(e.type==='drone'&&Math.random()<dt*.4)SFX.drone((e.x-cam.ex)/900);
   if(e.p>=1){e.p=1;e.att=true;onAttach(e)}}
  else{e.attT+=dt;const iv={skit:1.1,leap:1,drone:.7,brute:1.6}[e.type]||1.1,dm={skit:4,leap:6,drone:3,brute:9}[e.type]||4;
   if(e.attT>=iv){e.attT=0;
    if(e.side==='far'){G.hpB-=dm*.7;if(G.hpB<=0){G.hpB=0;gameOver('Relay Birch goes dark. Ines\' lamp does not come back on.');return}}
    else{G.hpA-=dm;G.hurt=1;G.shake=.7;SFX.hurt(clamp((e.x-cam.ex)/900,-1,1));rumble(.7,.4,160);if(e.type!=='drone'&&Math.random()<.55)addSplat();if(e.type==='drone')burst(e.x,e.y+20,6,'#ffe0a0',200,1.4);
     if(G.hpA<=0){G.hpA=0;gameOver('Relay Aster is overrun. The convoy loses its eyes on the east ridge.');return}}}}
  posE(e);
 }
 E=E.filter(e=>!e.dead);
 /* Ines */
 G.inesT-=dt;
 if(G.inesT<=0&&G.hpB>0){G.inesT=Math.max(1.8,3.4-G.bond*1.2-G.night*.1)+R(0,1.2);
  const far=E.filter(e=>e.side==='far'&&e.type!=='ghost'&&!e.flee&&!e.dead&&!(e.type==='leap'&&e.leaping));
  far.sort((a,b)=>(b.att?1:0)-(a.att?1:0)||b.p-a.p);
  if(far.length&&(far[0].att||far[0].p>.35||Math.random()<.4)){const t=far[0];G.inesFlash=.15;SFX.partner();G.itr={x0:FAR.x-40,y0:FAR.y-196,x1:t.x,y1:t.y,t:.16};
   if(Math.random()<.68+G.bond*.15){const m0=G.marks;killE(t,false);G.kills--;G.nightKills--;G.marks=m0;POP.pop()}}}
 G.inesFlash=Math.max(0,G.inesFlash-dt);
 /* crew */
 G.focus=Math.max(0,G.focus-dt);G.focusCd=Math.max(0,G.focusCd-dt);G.scout=Math.max(0,G.scout-dt);G.scoutCd=Math.max(0,G.scoutCd-dt);
 if(UP.patch&&G.state==='play')G.hpA=Math.min(100,G.hpA+dt*1.3);
 if(UP.tin){G.tinT-=dt;if(G.tinT<=0){G.tinT=G.focus>0?Math.max(.45,.85-UP.tin2*.2):Math.max(1.4,2.6-UP.tin2*.6);
  let t=null;
  if(G.focus>0){let bd=520;for(const e of E){if(e.dead||e.flee||e.type==='ghost')continue;const d=Math.hypot(e.x-cam.ex,e.y-cam.ey);if(d<bd){bd=d;t=e}}}
  else t=E.filter(e=>e.side==='near'&&!e.dead&&!e.flee&&e.type!=='ghost'&&(e.att||e.p>.82)).sort((a,b)=>b.p-a.p)[0];
  if(t){t.hp-=1;SFX.servo();burst(t.x,t.y,8,'#9fe8ff',140,2);G.tinTr={x:t.x,y:t.y,t:.14};if(t.hp<=0)killE(t,false);G.tinFlash=.2}}}
 G.tinFlash=Math.max(0,G.tinFlash-dt);
 if(G.souls<=0){gameOver('The road behind you is empty. There is no one left to hold the relays for.');return}
 /* placard */
 placard.hold-=dt;
 if(placard.hold<=0){const att=E.some(e=>e.att&&e.side==='near'&&!e.dead),farAtt=E.some(e=>e.att&&e.side==='far'&&!e.dead);let txt='ALL QUIET';
  if(att)txt='BELOW YOU';else if(E.some(e=>e.type==='drone'&&!e.dead&&!e.flee))txt='DRONE INBOUND';else if(E.some(e=>e.type==='leap'&&e.leaping&&!e.dead))txt='LEAPER';
  else if(farAtt)txt='ON ME. COVER';else if(G.hpB<35)txt='WALL FAILING';else if(E.some(e=>e.type==='brute'&&!e.dead))txt='BRUTE CLIMBING';
  else if(G.chorus&&G.chorus.alive)txt='EYES. SHOOT EYES';else if(E.some(e=>e.type==='ghost'&&!e.dead))txt='NOTHING THERE';
  else if(E.some(e=>e.side==='near'&&e.p>.5&&!e.dead))txt='CLIMBING';else if(E.some(e=>!e.dead&&!e.flee))txt='CONTACT';
  placard.txt=txt;placard.hold=2.2}
 if(!subNow&&subs.length){subNow=subs.shift();subNow.t=0}
 if(subNow){subNow.t+=dt;if(subNow.t>subNow.dur)subNow=null}
 for(let i=PA.length-1;i>=0;i--){const p=PA[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=260*dt;if(p.life<=0)PA.splice(i,1)}
 for(let i=CO.length-1;i>=0;i--){const c=CO[i];c.life-=dt;if(c.side==='far'||c.type==='leap'){c.vy+=520*dt;c.y+=c.vy*dt;c.rot+=dt*3}else{c.s*=1-.8*dt;c.y-=60*dt;c.rot+=dt*2}if(c.life<=0)CO.splice(i,1)}
 for(let i=POP.length-1;i>=0;i--){const p=POP[i];p.life-=dt;p.y-=26*dt;if(p.life<=0)POP.splice(i,1)}
}
