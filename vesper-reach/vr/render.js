'use strict';
let AEREF=.010,LASTTR=null;const RSPL=[];
function rockImpact(x,y){const g=T.getContext('2d'),r=R(2.2,3.6);g.save();g.setTransform(1,0,0,1,0,0);
 const hl=g.createRadialGradient(x,y,0,x,y,r*4.5);hl.addColorStop(0,'rgba(150,160,180,.16)');hl.addColorStop(1,'rgba(150,160,180,0)');g.fillStyle=hl;g.fillRect(x-r*5,y-r*5,r*10,r*10);
 g.fillStyle='rgba(2,2,4,.92)';g.beginPath();for(let k=0;k<9;k++){const a=k/9*6.283,q=r*(.65+Math.random()*.55);k?g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):g.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fill();
 g.strokeStyle='rgba(175,190,215,.38)';g.lineWidth=.7;g.beginPath();g.arc(x-.4,y-.4,r*1.08,Math.PI*.95,Math.PI*1.75);g.stroke();
 g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=.5;g.beginPath();for(let k=0;k<4;k++){let a=Math.random()*6.283,cx=x+Math.cos(a)*r,cy=y+Math.sin(a)*r;g.moveTo(cx,cy);for(let j=0;j<3;j++){a+=(Math.random()-.5)*.8;cx+=Math.cos(a)*R(1.5,3.5);cy+=Math.sin(a)*R(1.5,3.5);g.lineTo(cx,cy)}}g.stroke();g.restore();
 for(let i=0;i<7;i++)SMK.push({x:x+R(-3,3),y:y+R(-3,3),vx:R(-18,18),vy:R(-26,-4),r:R(4,10),life:R(1,1.8),max:1.8,a:.2,sc:1});
 burst(x,y,9,'#ffd9a0',230,1.3)}
const CAMP={x:0,y:0,t:-1,z:1};
const LIGHTP=new Float32Array(32),LIGHTC=new Float32Array(32),BEAMO=new Float32Array(8),BEAMW=new Float32Array(8),BEAMC=new Float32Array(8);
/* ============ scene composition, weather, cockpit ============ */
function render(){
 const s=scaleNow(),ox=cam.ex,oy=cam.ey,hw=VW/2/s,vx0=ox-hw-8,vx1=ox+hw+8;
 const N=NIGHTS[Math.min(G.night,5)-1],fog=N.fog||0,dk=skyK(),DL=!!gl;
 X.setTransform(SD,0,0,SD,0,0);X.fillStyle='#02030a';X.fillRect(0,0,VW,VH);
 X.setTransform(SD*s,0,0,SD*s,SD*(VW/2-ox*s),SD*(VH/2-oy*s));
 drawSky(N,dk,vx0,vx1);
 drawLayer(M1,.3,300,m1Extra);drawLayer(M2,.5,320,m2Extra);
 fogBand(380,240,.1+.2*fog,3,1.6,vx0-600,vx1+600);
 drawLayer(M3,.72,340,m3Extra);
 fogBand(520,240,.16+.28*fog,5,1.4,vx0,vx1);
 X.drawImage(T,0,0);
 /* sub-pixel rock detail that only appears as the scope magnifies the cliff */
 {const zk=sstep(1.3,2.4,cam.zoom);if(zk>0&&gl&&FINEP&&RIMPATH){X.save();X.clip(RIMPATH);X.globalCompositeOperation='overlay';X.globalAlpha=.42*zk;X.scale(1/3,1/3);X.fillStyle=FINEP;X.fillRect(vx0*3,(cam.ey-VH/s)*3,(vx1-vx0)*3,VH/s*6);X.restore()}}
 /* persistent bullet chips, dust and sparks where a missed round strikes the rock */
 if(G.tracer&&G.tracer!==LASTTR){LASTTR=G.tracer;const tx=G.tracer.x1,ty=G.tracer.y1;if(!(G.hitMark>0)&&RIM.length&&ty>rimAt(tx)+4&&ty<1540)rockImpact(tx,ty)}
 drawVeins();drawFlora();drawWaterfall();drawAbyss();drawSmoke();drawBirch();drawInesBeam(fog);
 fogBand(1000,520,.24+.5*fog,6,1.2,vx0,vx1);
 for(const e of E)if(e.side==='far'&&e.p<1&&!(e.type==='leap'&&e.p>0)&&e.type!=='drone')drawEntity(e);
 for(const c of CO)if(c.side==='far'&&c.type!=='leap')drawCorpse(c);
 fogBand(1250,420,.22+.4*fog,-9,1.6,vx0,vx1);
 drawChorus();drawSpores();drawCable();
 for(const e of E)if(!(e.side==='far'&&e.p<1&&!(e.type==='leap'&&e.p>0)&&e.type!=='drone'))drawEntity(e);
 for(const c of CO)if(!(c.side==='far'&&c.type!=='leap'))drawCorpse(c);
 X.save();X.globalCompositeOperation='lighter';
 for(const d of DECKL){const k=.6+.4*Math.sin(T_*2+d.ph);X.fillStyle='rgba(255,200,130,'+k+')';X.beginPath();X.arc(d.x,d.y+Math.sin(T_*1.3+d.ph)*2,2.5,0,6.3);X.fill();addGlow(d.x,d.y,26,'255,190,120',.22*k)}
 const a=aimPoint();
 if(G.lamp){const hh=VH/2/s,sx0=a.x+hw*.5,sy0=a.y+hh*1.15,ang=Math.atan2(a.y-sy0,a.x-sx0),nx=-Math.sin(ang),ny=Math.cos(ang);
  if(DL){const o=w2s(sx0,sy0),t=w2s(a.x,a.y);BEAMO.set([o[0]/VW,1-o[1]/VH,t[0]/VW,1-t[1]/VH],0);BEAMW.set([10*s/VH,130*s/VH,.15+fog*.06,0],0);BEAMC.set([1,.93,.8,0],0)}
  else{const bg=X.createLinearGradient(sx0,sy0,a.x,a.y);bg.addColorStop(0,'rgba(255,240,210,'+(.12+fog*.08)+')');bg.addColorStop(1,'rgba(255,240,210,.04)');
  X.fillStyle=bg;X.beginPath();X.moveTo(sx0+nx*8,sy0+ny*8);X.lineTo(a.x+nx*120,a.y+ny*120);X.lineTo(a.x-nx*120,a.y-ny*120);X.lineTo(sx0-nx*8,sy0-ny*8);X.fill()}
  const g=X.createRadialGradient(a.x,a.y,0,a.x,a.y,260);g.addColorStop(0,'rgba(255,240,210,'+(DL?.12:.5)+')');g.addColorStop(.6,'rgba(255,230,190,'+(DL?.04:.18)+')');g.addColorStop(1,'rgba(255,230,190,0)');X.fillStyle=g;X.fillRect(a.x-260,a.y-260,520,520)}
 if(G.scout>0){const k=Math.min(1,G.scout/2);addGlow(a.x,a.y,340,'150,225,255',(DL?.1:.36)*k);
  const wx=a.x+Math.sin(T_*1.7)*70,wy=a.y-120+Math.sin(T_*2.3)*14;X.fillStyle='rgba(190,240,255,'+k+')';X.beginPath();X.ellipse(wx,wy,9,3.5,0,0,6.3);X.fill();X.beginPath();X.arc(wx,wy+2,3,0,6.3);X.fill();addGlow(wx,wy,30,'190,240,255',.5*k);
  X.strokeStyle='rgba(190,240,255,'+.22*k+')';X.lineWidth=1.5;X.beginPath();X.moveTo(wx,wy+4);X.lineTo(a.x,a.y);X.stroke()}
 if(G.tracer&&G.tracer.t>0){const tr=G.tracer,k=tr.t/.18;X.strokeStyle='rgba(255,230,180,'+.75*k+')';X.lineWidth=2.4/Math.max(1,cam.zoom*.6);X.beginPath();X.moveTo(tr.x0,tr.y0);X.lineTo(tr.x1,tr.y1);X.stroke()}
 if(G.itr&&G.itr.t>0){const tr=G.itr,k=tr.t/.16;X.strokeStyle='rgba(255,220,160,'+.8*k+')';X.lineWidth=1.6;X.beginPath();X.moveTo(tr.x0,tr.y0);X.lineTo(tr.x1,tr.y1);X.stroke()}
 for(const f of FL){const k=Math.min(1,f.life/3)*(.85+.15*Math.sin(T_*30+f.ph));
  const g=X.createRadialGradient(f.x,f.y,0,f.x,f.y,430);g.addColorStop(0,'rgba(255,200,150,'+(DL?.2:.6)*k+')');g.addColorStop(.3,'rgba(255,120,80,'+(DL?.05:.2)*k+')');g.addColorStop(1,'rgba(255,100,60,0)');X.fillStyle=g;X.fillRect(f.x-430,f.y-430,860,860);
  X.fillStyle='rgba(255,255,255,'+k+')';X.beginPath();X.arc(f.x,f.y,5,0,6.3);X.fill();addGlow(f.x,f.y,40,'255,220,180',.8*k)}
 for(const p of PA){const k=clamp(p.life/.8,0,1);X.fillStyle=p.col;X.globalAlpha=k;X.beginPath();X.arc(p.x,p.y,p.sz,0,6.3);X.fill()}
 X.restore();
 for(const p of SMK){if(p.sc!==1||p.g)continue;}
 fogBand(1520,300,.12+.22*fog,8,2,vx0,vx1);
 /* screen space */
 X.setTransform(SD,0,0,SD,0,0);
 if(G.flash>0){X.fillStyle='rgba(210,225,255,'+(G.flash*.28)+')';X.fillRect(0,0,VW,VH)}
 drawWeather(N);drawCockpit();
 /* light-shaft source for the post pass */
 let best={x:880,y:230,k:.12*(1-dk*.3)};
 const cand=[];for(const f of FL)cand.push({x:f.x,y:f.y,k:1.1*Math.min(1,f.life/3)});
 if(G.lamp)cand.push({x:a.x,y:a.y,k:.6});if(G.hpB>0)cand.push({x:FAR.x,y:FAR.y-196,k:.5});if(G.chorus&&G.chorus.alive)cand.push({x:1700,y:1500-G.chorus.g*900,k:.9});
 if(G.flash>.3)cand.push({x:G.bolt?G.bolt.pts[8][0]+para(.12)[0]:1600,y:200,k:1.2*G.flash});
 for(const c of cand){const sp=w2s(c.x,c.y),on=sp[0]>-VW*.2&&sp[0]<VW*1.2&&sp[1]>-VH*.2&&sp[1]<VH*1.2;if(on&&c.k>best.k)best=c}
 const bp=w2s(best.x+(best===cand[0]?0:0),best.y);
 if(best.x===880&&best.y===230){const pp=para(.12);const q=w2s(880+pp[0],230);bp[0]=q[0];bp[1]=q[1]}
 RAYL.x+=((bp[0]/VW)-RAYL.x)*.2;RAYL.y+=((1-bp[1]/VH)-RAYL.y)*.2;RAYL.k+=((best.k*.2*(1+fog*.6))-RAYL.k)*.1;
 const gr=N.gr,dg=dk;
 /* dynamic lights for the post pass: world position, radius (world px), intensity, colour, height above the surface */
 const LT=[];if(!G.lamp||!DL)BEAMW[2]=0;
 if(DL&&G.hpB>0){const ox=FAR.x+42,oy=FAR.y-206,o=w2s(ox,oy),t=w2s(G.ibx,G.iby);BEAMO.set([o[0]/VW,1-o[1]/VH,t[0]/VW,1-t[1]/VH],4);BEAMW.set([5*s/VH,140*s/VH,.1+fog*.05,0],4);BEAMC.set([1,.9,.72,0],4)}else BEAMW[6]=0;
 const pushS=(ux,uy,ru,I,r,g,b,z)=>{if(I>.01&&ux>-ru*1.8&&ux<1+ru*1.8&&uy>-ru&&uy<1+ru)LT.push([ux,uy,ru,I,r,g,b,z])};
 const pushL=(wx,wy,rad,I,r,g,b,z)=>{const sp=w2s(wx,wy);pushS(sp[0]/VW,1-sp[1]/VH,rad*s/VH,I,r,g,b,z)};
 if(DL){
  if(G.lamp)pushL(a.x,a.y,270,.75,1,.93,.82,.6);
  for(const f of FL){const k=Math.min(1,f.life/3)*(.85+.15*Math.sin(T_*30+f.ph));pushL(f.x,f.y,560,1.35*k,1,.52,.3,.5)}
  if(G.hpB>0){pushL(G.ibx,G.iby,240,.55+fog*.35,1,.9,.74,.65);pushL(FAR.x,FAR.y-199,190,.7,1,.6,.28,.35);
   if(G.inesFlash>0)pushL(FAR.x-46,FAR.y-191,260,1.6*G.inesFlash,1,.82,.55,.4)}
  if(G.scout>0){const k=Math.min(1,G.scout/2);pushL(a.x,a.y-110,340,.6*k,.55,.85,1,.6)}
  /* the Hollow's glow lights the lower rock from below instead of veiling it */
  {const k=.14+.08*Math.sin(T_*.8)+(G.chorus&&G.chorus.alive?.12:0);[[900,1420,.47,.27,1],[1700,1470,.24,.78,.78],[2500,1400,.78,.24,.86]].forEach((q,i)=>pushL(q[0],q[1],720,k*1.6*(.8+.4*Math.sin(T_*.6+i*2)),q[2],q[3],q[4],.25))}
  if(G.chorus&&G.chorus.alive)pushL(1700,1500-G.chorus.g*900,760,.9,.7,.32,1,.45);
  if(G.fireFlash>.05)pushS(.53,.2,1.3,1.8*G.fireFlash,1,.82,.55,.35);
  if(G.tracer&&G.tracer.t>0)pushL(G.tracer.x1,G.tracer.y1,120,G.tracer.t/.18*.8,1,.85,.6,.5);
  LT.sort((p,q)=>q[3]-p[3]);LT.length=Math.min(LT.length,QL().lights);
 }
 const Lp=LIGHTP,Lc=LIGHTC;Lp.fill(0);Lc.fill(0);LT.forEach((l,i)=>{Lp.set([l[0],l[1],l[2],l[3]],i*4);Lc.set([l[4],l[5],l[6],l[7]],i*4)});
 const lm=[gr.l[0],gr.l[1],gr.l[2]],lmm=(lm[0]+lm[1]+lm[2])/3||1;
 const shT=lm.map((x,i)=>lerp(1+(x/lmm-1)*.22,[1.03,1,.96][i],dg));
 /* camera velocity for motion blur (screen uv per frame, half shutter), and the eye-adaptation step */
 const fdt=CAMP.t<0?1/60:clamp(T_-CAMP.t,0,.1);let mvx=0,mvy=0;
 if(CAMP.t>=0&&fdt>0&&Math.abs(cam.zoom-CAMP.z)<.02){mvx=clamp((cam.ex-CAMP.x)*s/VW*.5,-.02,.02);mvy=clamp(-(cam.ey-CAMP.y)*s/VH*.5,-.02,.02)}
 CAMP.x=cam.ex;CAMP.y=cam.ey;CAMP.t=T_;CAMP.z=cam.zoom;
 const cockA=G.state==='title'||G.state==='loading'?0:1-sstep(1.15,1.9,cam.zoom);
 composite({scope:sstep(1.3,2.3,cam.zoom),scopeR:Math.min(VW,VH)*.46/VH,
  offx:clamp(((cam.ex-cam.x)*s*1.4+(cam.tx-cam.x)*s*.05)/VW,-.05,.05),offy:-clamp(((cam.ey-cam.y)*s*1.4+(cam.ty-cam.y)*s*.05)/VH,-.06,.06),
  rain:G.state==='title'?0:N.rain,breath:clamp(G.fogB,0,1),blink:G.blink*.85,sat:gr.s*(1-G.dread*.1),expo:(N.expo||1.05)+G.flash*.15,bloomK:.32,
  gain:[lerp(gr.g[0],1.1,dg),lerp(gr.g[1],1.03,dg),lerp(gr.g[2],.94,dg)],shT,hiT:[1,1,1],
  ambK:[.5*G.flash,.6*G.flash,.95*G.flash],nl:LT.length,Lp,Lc,fogK:1+fog*3,mask:cockA,mv:QL().sharp>0?[mvx,mvy]:[0,0],aeRef:AEREF,aeK:G.state==='title'?0:.8,aeRate:1-Math.exp(-(fdt||1/60)*1.6),aeRead:!!window.__aeRead,Bo:BEAMO,Bw:BEAMW,Bc:BEAMC,win:[.065,.915,.935,.145]});
}
function drawWeather(N){
 if(N.rain>.5){
  /* rain streaks catch the light near lamps, flares and beams (last frame's light list), in three brightness buckets */
  const LL=[];if(gl)for(let i=0;i<8;i++){const I=LIGHTP[i*4+3];if(I>.05)LL.push([LIGHTP[i*4]*VW,(1-LIGHTP[i*4+1])*VH,LIGHTP[i*4+2]*VH*1.1,I])}
  const bk=[[],[],[]];
  for(const r of RAIN){r.y+=r.s*.014;r.x-=.003+G.wind*.002;if(r.y>1){r.y=-.05;r.x=Math.random()*1.1}const x=r.x*VW,y=r.y*VH;let k=0;
   for(const l of LL){const d=Math.hypot(x-l[0],y-l[1])/l[2];if(d<1)k+=l[3]*(1-d)*(1-d)}bk[k>.5?2:k>.12?1:0].push(r)}
  const zr=1-.6*sstep(1.3,2.3,cam.zoom),cols=['rgba(170,200,240,'+(.18*zr)+')','rgba(215,225,240,'+(.3*zr)+')','rgba(255,240,215,'+(.48*zr)+')'];
  bk.forEach((b,i)=>{if(!b.length)return;X.strokeStyle=cols[i];X.lineWidth=i?1.3:1;X.beginPath();for(const r of b){const x=r.x*VW,y=r.y*VH;X.moveTo(x,y);X.lineTo(x-r.l*(.25+G.wind*.2),y+r.l)}X.stroke()});
  /* splashes on the sill */
  const ca=1-sstep(1.15,1.9,cam.zoom);if(ca>.05&&G.state!=='title'){for(let i=0;i<3;i++)if(Math.random()<N.rain*.8)RSPL.push({x:R(VW*.1,VW*.9),y:VH*.857+R(-2,3),t:0});
   X.strokeStyle='rgba(190,210,240,'+(.35*ca)+')';X.lineWidth=.8;X.beginPath();for(let i=RSPL.length-1;i>=0;i--){const p=RSPL[i];p.t+=1/60;if(p.t>.18){RSPL.splice(i,1);continue}const q=p.t/.18,w=2+q*6;X.moveTo(p.x-w,p.y);X.quadraticCurveTo(p.x,p.y-4*(1-q)-1,p.x+w,p.y)}X.stroke()}}
 X.fillStyle='rgba(200,220,255,.5)';
 for(const m of MOTE){X.globalAlpha=.1+m.z*.22;const sz=m.z*1.6;X.fillRect(m.x*VW+Math.sin(T_+m.ph)*6,m.y*VH,sz,sz)}X.globalAlpha=1;
}
function rivet(x,y,r){X.fillStyle='#05070b';X.beginPath();X.arc(x,y,r,0,6.3);X.fill();X.fillStyle='rgba(190,210,240,.28)';X.beginPath();X.arc(x-r*.3,y-r*.3,r*.45,0,6.3);X.fill()}
function drawCockpit(){
 const a=1-sstep(1.15,1.9,cam.zoom);if(a<.01||G.state==='title'||G.state==='loading')return;
 const s=scaleNow(),ox=-(cam.ex-cam.x)*s*.35,oy=-(cam.ey-cam.y)*s*.35+Math.sin(T_*1.6)*1.4,W=VW,Hh=VH;
 const L=W*.08,Tp=Hh*.085,B=Hh*.855,lampK=G.lamp?.5:0,fl=G.flash,hx=Math.min(W,Hh)/900;
 X.save();X.globalAlpha=a;
 X.globalAlpha=a*(.1+fl*.35+lampK*.15+(FL.length?.12:0));X.drawImage(GLASS,0,0,W,Hh);X.globalAlpha=a;
 X.save();X.globalCompositeOperation='lighter';addGlow(W*.8,Hh*.24,Hh*.25,'255,180,110',.05);X.restore();
 for(const sp of SPL){const k=clamp(sp.life/4,0,1);X.save();X.globalAlpha=a*k*.85;X.translate(sp.x*W,sp.y*Hh+(18-sp.life)*3);X.rotate(sp.rot);X.drawImage(SPLAT[sp.k],-sp.r,-sp.r,sp.r*2,sp.r*2);X.restore()}
 X.translate(ox,oy);
 const post=(pts,gx0,gx1)=>{const g=X.createLinearGradient(gx0,0,gx1,0);g.addColorStop(0,'#04060a');g.addColorStop(.7,'#0d131e');g.addColorStop(1,'#1a2333');X.fillStyle=g;X.beginPath();pts.forEach((p,i)=>i?X.lineTo(p[0],p[1]):X.moveTo(p[0],p[1]));X.closePath();X.fill()};
 post([[-40,-40],[L,-40],[L*.55,Hh+40],[-40,Hh+40]],0,L);post([[W+40,-40],[W-L,-40],[W-L*.55,Hh+40],[W+40,Hh+40]],W,W-L);
 const gt=X.createLinearGradient(0,0,0,Tp);gt.addColorStop(0,'#04060a');gt.addColorStop(1,'#141c2a');X.fillStyle=gt;X.beginPath();X.moveTo(-40,-40);X.lineTo(W+40,-40);X.lineTo(W-L,Tp);X.lineTo(L,Tp);X.fill();
 const rim='rgba('+(150+lampK*100|0)+','+(185+lampK*40|0)+','+(235-lampK*60|0)+','+(.25+fl*.4)+')';
 X.strokeStyle=rim;X.lineWidth=1.5;X.beginPath();X.moveTo(L,Tp);X.lineTo(W-L,Tp);X.moveTo(L,Tp);X.lineTo(L*.55+L*.35*.02,Hh);X.moveTo(W-L,Tp);X.lineTo(W-L*.55,Hh);X.stroke();
 X.strokeStyle='rgba(0,0,0,.7)';X.lineWidth=4;X.beginPath();X.moveTo(L+2,Tp+2);X.lineTo(W-L-2,Tp+2);X.stroke();
 for(let i=0;i<9;i++){const t=i/8;rivet(lerp(L*.55,L*.92,1-t)-8*hx,lerp(Tp+20,B-20,t),3*hx);rivet(W-lerp(L*.55,L*.92,1-t)+8*hx,lerp(Tp+20,B-20,t),3*hx)}
 for(let i=0;i<14;i++)rivet(lerp(L+20,W-L-20,i/13),Tp*.55,3*hx);
 X.strokeStyle='rgba(190,210,240,.06)';X.lineWidth=1;X.setLineDash([3,5]);X.beginPath();X.moveTo(L*.5,0);X.lineTo(L*.32,Hh);X.moveTo(W-L*.5,0);X.lineTo(W-L*.32,Hh);X.stroke();X.setLineDash([]);
 {const bx=W*.82,by=Tp+Hh*.03;X.strokeStyle='#05070b';X.lineWidth=1.5;X.beginPath();X.moveTo(bx,Tp);X.lineTo(bx,by);X.stroke();X.fillStyle='#0b1018';X.fillRect(bx-6*hx,by,12*hx,6*hx);
  X.save();X.globalCompositeOperation='lighter';const fk=.7+.3*Math.sin(T_*13)*Math.sin(T_*3.1);X.fillStyle='rgba(255,210,150,'+fk+')';X.beginPath();X.arc(bx,by+12*hx,5*hx,0,6.3);X.fill();addGlow(bx,by+12*hx,60*hx,'255,180,110',.35*fk);X.restore();
  X.strokeStyle='#05070b';X.lineWidth=1;X.beginPath();for(let k=-2;k<=2;k++){X.moveTo(bx+k*2.5*hx,by+5*hx);X.lineTo(bx+k*3*hx,by+18*hx)}X.stroke()}
 {X.save();X.translate(L*.62,Hh*.5);X.rotate(-.06);X.fillStyle='#e8e2d0';X.fillRect(-22*hx,-28*hx,44*hx,52*hx);X.fillStyle='#2b2a35';X.fillRect(-18*hx,-24*hx,36*hx,36*hx);
  const pg=X.createLinearGradient(0,-24*hx,0,12*hx);pg.addColorStop(0,'#6b5a7a');pg.addColorStop(1,'#d79a6a');X.fillStyle=pg;X.fillRect(-18*hx,-24*hx,36*hx,36*hx);
  X.fillStyle='#1a1418';for(const p of[[-8,2,6],[4,0,7],[12,5,4]]){X.beginPath();X.arc(p[0]*hx,(p[1]-p[2]*1.7)*hx,p[2]*.45*hx,0,6.3);X.fill();X.fillRect((p[0]-p[2]*.5)*hx,(p[1]-p[2]*1.2)*hx,p[2]*hx,p[2]*1.6*hx)}
  X.fillStyle='rgba(220,210,180,.55)';X.fillRect(-10*hx,-34*hx,20*hx,9*hx);X.restore()}
 const sg=X.createLinearGradient(0,B,0,Hh);sg.addColorStop(0,'#1a2232');sg.addColorStop(.15,'#0f1520');sg.addColorStop(1,'#04060a');
 X.fillStyle=sg;X.beginPath();X.moveTo(L*.4,Hh+40);X.lineTo(L*.9,B);X.lineTo(W-L*.9,B);X.lineTo(W-L*.4,Hh+40);X.fill();
 X.strokeStyle=rim;X.lineWidth=1.5;X.beginPath();X.moveTo(L*.9,B);X.lineTo(W-L*.9,B);X.stroke();
 {const rx=W*.16,ry=B+Hh*.012,rw=W*.085,rh=Hh*.07;X.fillStyle='#111826';X.fillRect(rx,ry,rw,rh);X.strokeStyle='rgba(150,185,235,.25)';X.lineWidth=1;X.strokeRect(rx,ry,rw,rh);
  X.strokeStyle='rgba(0,0,0,.6)';X.beginPath();for(let i=0;i<7;i++){X.moveTo(rx+6,ry+8+i*4*hx);X.lineTo(rx+rw*.45,ry+8+i*4*hx)}X.stroke();
  X.save();X.globalCompositeOperation='lighter';const talk=subNow?1:0;
  for(let i=0;i<8;i++){const lv=talk*(.3+.7*Math.abs(Math.sin(T_*(9+i*1.7)+i)));X.fillStyle=i<6?'rgba(110,255,170,'+(.12+lv*.8*(i/8<lv?1:.15))+')':'rgba(255,120,80,'+(.1+lv*.5)+')';X.fillRect(rx+rw*.55+i*rw*.05,ry+rh*.62,rw*.035,rh*.18)}
  const leds=[[G.hpA,rx+rw*.6],[G.hpB,rx+rw*.75],[G.souls/1.2,rx+rw*.9]];for(const l of leds){const c=l[0]>60?'110,255,150':l[0]>30?'255,190,80':'255,80,70';X.fillStyle='rgba('+c+',.95)';X.beginPath();X.arc(l[1],ry+rh*.3,2.6*hx,0,6.3);X.fill();addGlow(l[1],ry+rh*.3,12*hx,c,.4)}
  if(G.sigT>0)addGlow(rx+rw*.5,ry,140*hx,'255,180,80',.4*Math.abs(Math.sin(G.sigT*10)));X.restore()}
 {const mx=W*.33,my=B+Hh*.03;X.fillStyle='#2a1f1a';X.fillRect(mx-9*hx,my,18*hx,20*hx);X.strokeStyle='rgba(255,200,150,.2)';X.strokeRect(mx-9*hx,my,18*hx,20*hx);X.strokeStyle='#2a1f1a';X.lineWidth=3*hx;X.beginPath();X.arc(mx+11*hx,my+9*hx,5*hx,-1.4,1.4);X.stroke();
  for(const p of STM){const k=p.life/2.2;X.fillStyle='rgba(220,225,235,'+(.08*k)+')';X.beginPath();X.arc(mx+p.x*hx,my+p.y*hx*3,p.r*hx*2,0,6.3);X.fill()}}
 for(let i=0;i<Math.min(G.flares,6);i++){const fx=W*.4+i*12*hx,fy=B+Hh*.06;X.save();X.translate(fx,fy);X.rotate(-.2);X.fillStyle='#8a1d18';X.fillRect(-2.5*hx,-14*hx,5*hx,24*hx);X.fillStyle='#d8d0c0';X.fillRect(-2.5*hx,-16*hx,5*hx,4*hx);X.restore()}
 for(let i=0;i<Math.min(G.reserve,12);i++){const cx=W*.735+i*8*hx,cy=B+Hh*.012;const cg=X.createLinearGradient(cx-2.5*hx,0,cx+2.5*hx,0);cg.addColorStop(0,'#6a4a18');cg.addColorStop(.5,'#e8b860');cg.addColorStop(1,'#7a5520');
  X.fillStyle=cg;X.fillRect(cx-2.5*hx,cy,5*hx,18*hx);X.fillStyle='#9aa0a8';X.beginPath();X.moveTo(cx-2.5*hx,cy);X.quadraticCurveTo(cx,cy-9*hx,cx+2.5*hx,cy);X.fill()}
 if(UP.tin){const bx=W*.25,by=B+Hh*.045,tr=G.tinTr&&G.tinTr.t>0?G.tinTr:null;X.fillStyle='#152034';X.strokeStyle='rgba(127,211,255,.6)';X.lineWidth=1.5;
  X.beginPath();if(X.roundRect)X.roundRect(bx-18*hx,by-15*hx,36*hx,26*hx,6*hx);else X.rect(bx-18*hx,by-15*hx,36*hx,26*hx);X.fill();X.stroke();
  X.fillStyle='#0a0f18';X.fillRect(bx-13*hx,by-10*hx,26*hx,11*hx);let ex=0;if(tr){const sp=w2s(tr.x,tr.y);ex=clamp((sp[0]-bx)/W*30,-8,8)}
  X.save();X.globalCompositeOperation='lighter';X.fillStyle=G.focus>0?'rgba(255,90,70,1)':'rgba(127,211,255,.95)';X.beginPath();X.arc(bx+ex*hx,by-4.5*hx,3.2*hx,0,6.3);X.fill();addGlow(bx+ex*hx,by-4.5*hx,16*hx,G.focus>0?'255,90,70':'127,211,255',.5);
  if(tr){const sp=w2s(tr.x,tr.y);X.strokeStyle='rgba(127,211,255,'+(tr.t/.14)+')';X.lineWidth=2;X.beginPath();X.moveTo(bx+16*hx,by-6*hx);X.lineTo(sp[0],sp[1]);X.stroke();addGlow(bx+16*hx,by-6*hx,30*hx,'200,240,255',.8)}X.restore();
  X.strokeStyle='rgba(127,211,255,.6)';X.lineWidth=1.2;X.beginPath();X.moveTo(bx-8*hx,by-15*hx);X.lineTo(bx-12*hx,by-26*hx);X.stroke();X.fillStyle='#7fd3ff';X.beginPath();X.arc(bx-12*hx,by-27*hx,2*hx,0,6.3);X.fill();
  X.fillStyle='#0a0f18';X.fillRect(bx-20*hx,by+10*hx,40*hx,6*hx)}
 if(UP.patch){const px=W*(.3+.1*Math.sin(T_*.2)),py=B+Hh*.075;X.strokeStyle='#1a2436';X.lineWidth=2*hx;X.beginPath();for(let i=0;i<4;i++){const sd=i<2?-1:1,lf=Math.sin(T_*6+i)*2*hx;X.moveTo(px+sd*6*hx,py);X.lineTo(px+sd*12*hx,py-6*hx+lf);X.lineTo(px+sd*16*hx,py+6*hx)}X.stroke();
  X.fillStyle='#152034';X.strokeStyle='rgba(255,179,71,.6)';X.lineWidth=1.2;X.beginPath();X.ellipse(px,py,10*hx,7*hx,0,0,6.3);X.fill();X.stroke();
  if(G.hpA<100&&Math.random()<.5){X.save();X.globalCompositeOperation='lighter';addGlow(px+10*hx,py-4*hx,14*hx,'190,230,255',.9);X.restore()}}
 {const rec=(G.fireFlash||0)*16*hx+(G.reload>0?Math.sin(clamp(1-G.reload/1.7,0,1)*Math.PI)*30*hx:0),bolt=G.cd>0&&G.cd<.8?Math.sin(clamp((.8-G.cd)/.5,0,1)*Math.PI):0;
  X.save();X.translate(rec*.6,rec*.4);
  X.fillStyle='#0a0d13';X.beginPath();X.moveTo(W*.99,Hh+10);X.lineTo(W*.80,Hh*.905);X.lineTo(W*.74,Hh*.93);X.lineTo(W*.76,Hh+10);X.fill();
  X.strokeStyle='rgba(150,185,235,.18)';X.lineWidth=1;X.beginPath();X.moveTo(W*.80,Hh*.905);X.lineTo(W*.99,Hh*.99);X.stroke();
  X.fillStyle='#0c1018';X.beginPath();X.moveTo(W*.745,Hh*.93);X.lineTo(W*.62,Hh*.86);X.lineTo(W*.615,Hh*.84);X.lineTo(W*.73,Hh*.895);X.closePath();X.fill();X.stroke();
  X.strokeStyle='#07090e';X.lineCap='round';X.lineWidth=Hh*.011;X.beginPath();X.moveTo(W*.62,Hh*.85);X.lineTo(W*.535,Hh*.806);X.stroke();
  X.strokeStyle='rgba(170,200,240,.25)';X.lineWidth=1;X.beginPath();X.moveTo(W*.62,Hh*.846);X.lineTo(W*.536,Hh*.802);X.stroke();
  X.fillStyle='#0a0d13';X.save();X.translate(W*.535,Hh*.806);X.rotate(.48);X.fillRect(-Hh*.012,-Hh*.009,Hh*.024,Hh*.018);X.restore();
  X.strokeStyle='#080b11';X.lineWidth=Hh*.036;X.beginPath();X.moveTo(W*.735,Hh*.865);X.lineTo(W*.61,Hh*.8);X.stroke();
  X.strokeStyle='rgba(170,200,240,.22)';X.lineWidth=Hh*.006;X.beginPath();X.moveTo(W*.735,Hh*.852);X.lineTo(W*.61,Hh*.787);X.stroke();
  X.fillStyle='#080b11';X.beginPath();X.ellipse(W*.605,Hh*.797,Hh*.012,Hh*.025,.48,0,6.3);X.fill();
  X.save();X.globalCompositeOperation='lighter';const lg=.25+(G.lamp?.4:0)+G.flash*.6+(FL.length?.3:0);X.fillStyle='rgba(140,220,255,'+lg+')';X.beginPath();X.ellipse(W*.603,Hh*.797,Hh*.005,Hh*.016,.48,0,6.3);X.fill();X.restore();
  X.fillStyle='#0c1018';X.fillRect(W*.665,Hh*.81,Hh*.016,Hh*.016);X.fillRect(W*.675,Hh*.835,Hh*.014,Hh*.012);
  const bxp=W*.72-bolt*W*.02,byp=Hh*.885;X.strokeStyle='#12161f';X.lineWidth=Hh*.007;X.beginPath();X.moveTo(bxp,byp);X.lineTo(bxp+W*.012,byp+Hh*.03);X.stroke();X.fillStyle='#1a1f2a';X.beginPath();X.arc(bxp+W*.012,byp+Hh*.03,Hh*.008,0,6.3);X.fill();
  {/* metal and glass: specular streaks that respond to the light around the rifle, knurled turret, coated objective */
   const shine=clamp(.12+(G.lamp?.25:0)+G.flash*.8+(FL.length?.35:0)+G.fireFlash*.6,0,1);X.save();X.globalCompositeOperation='lighter';
   X.strokeStyle='rgba(200,215,240,'+shine*.5+')';X.lineWidth=Hh*.0025;X.beginPath();X.moveTo(W*.73,Hh*.849);X.lineTo(W*.614,Hh*.786);X.stroke();
   X.strokeStyle='rgba(200,215,240,'+shine*.35+')';X.lineWidth=Hh*.0014;X.beginPath();X.moveTo(W*.618,Hh*.844);X.lineTo(W*.538,Hh*.8);X.stroke();
   X.strokeStyle='rgba(150,170,200,'+(.12+shine*.3)+')';X.lineWidth=1;X.beginPath();for(let k=0;k<5;k++){X.moveTo(W*.665+k*Hh*.003,Hh*.81);X.lineTo(W*.665+k*Hh*.003,Hh*.826)}X.stroke();
   const lg=X.createLinearGradient(W*.598,Hh*.78,W*.61,Hh*.815);lg.addColorStop(0,'rgba(120,255,170,'+(.12+shine*.3)+')');lg.addColorStop(1,'rgba(200,120,255,'+(.08+shine*.25)+')');X.fillStyle=lg;X.beginPath();X.ellipse(W*.604,Hh*.797,Hh*.004,Hh*.013,.48,0,6.3);X.fill();X.restore()}
  if(G.fireFlash>.4){X.globalCompositeOperation='lighter';addGlow(W*.53,Hh*.8,Hh*.2,'255,220,160',G.fireFlash);X.fillStyle='rgba(255,240,200,'+G.fireFlash+')';X.beginPath();X.moveTo(W*.535,Hh*.806);for(let i=0;i<7;i++){const ang=-2.67+(i-3)*.18,ln=(i%2?.04:.08)*Hh;X.lineTo(W*.53+Math.cos(ang)*ln,Hh*.803+Math.sin(ang)*ln)}X.closePath();X.fill()}
  X.restore()}
 for(const c of CAS){X.save();X.translate(c.x,c.y);X.rotate(c.rot);X.fillStyle='#d9a750';X.fillRect(-2.5*hx,-7*hx,5*hx,14*hx);X.restore()}
 X.restore();
}
