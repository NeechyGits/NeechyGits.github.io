'use strict';
/* ============ world drawing: sky, parallax layers, environment, Relay Birch ============ */
function addGlow(x,y,r,rgb,a){const g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(1,'rgba('+rgb+',0)');X.fillStyle=g;X.fillRect(x-r,y-r,r*2,r*2)}
function drawSky(N,dk,vx0,vx1){
 const fog=N.fog||0;
 const g=X.createLinearGradient(0,0,0,760);g.addColorStop(0,mixc(N.theme[0],'#2b4a8a',dk));g.addColorStop(.7,mixc(N.theme[1],'#e98a5a',dk));g.addColorStop(1,mixc(N.theme[1],'#ffb070',dk));
 X.fillStyle=g;X.fillRect(vx0-10,-60,vx1-vx0+20,860);
 const p=para(.12);X.save();X.translate(p[0],0);
 X.globalAlpha=(1-dk)*(1-.55*fog)*(N.storm?.45:1);X.drawImage(SKY,-800,0);X.globalAlpha=1;
 if(N.aur&&dk<.8){X.save();X.globalCompositeOperation='lighter';const seg=100,w=4000/seg,strips=[[AURA,150,.9],[AURA,205,.55],[G.night>=4?AURB:AURA,115,.5]];
  strips.forEach((st,k)=>{for(let i=0;i<seg;i++){const x=-800+i*w,ph=x*.0011+T_*.05*(k+1)+k*2,y=st[1]+Math.sin(ph)*55+Math.sin(x*.004+T_*.2+k)*12,h=180+Math.sin(ph*1.7+T_*.3)*70;
   X.globalAlpha=(.05+.08*Math.pow(Math.sin(x*.003+T_*.15+k*1.3)*.5+.5,2))*st[2]*N.aur*(1-dk)*(1-fog*.5);X.drawImage(st[0],x,y-h,w+1.5,h)}});X.restore()}
 /* satellite + shooting star */
 const sx=((T_*7)%4600)-800,sy=110+Math.sin(sx*.001)*30;X.fillStyle='rgba(255,255,255,'+(Math.sin(T_*5)>.6?.9:.35)*(1-dk)+')';X.fillRect(sx,sy,2,2);
 if(G.ss){const s=G.ss,k=s.life/.9;X.save();X.globalCompositeOperation='lighter';const lg=X.createLinearGradient(s.x,s.y,s.x-s.vx*.12,s.y-s.vy*.12);lg.addColorStop(0,'rgba(220,235,255,'+k+')');lg.addColorStop(1,'rgba(220,235,255,0)');
  X.strokeStyle=lg;X.lineWidth=2;X.beginPath();X.moveTo(s.x,s.y);X.lineTo(s.x-s.vx*.12,s.y-s.vy*.12);X.stroke();X.restore()}
 /* planet */
 X.save();X.globalCompositeOperation='lighter';addGlow(880,230,380,'160,120,255',.17*(1-dk*.5));X.restore();
 X.globalAlpha=1-dk*.65;X.drawImage(genPlanet(N.theme[2]),880-380,230-210);
 X.globalAlpha=1-dk*.5;X.drawImage(MOON,2150-45,170-45);X.globalAlpha=1;
 X.save();X.globalCompositeOperation='lighter';addGlow(2150,170,90,'200,215,255',.12);X.restore();
 /* clouds */
 const co=(T_*5*(1+Math.abs(G.wind)*.4))%4000,ca=clamp(.45+.35*fog+(N.storm?.4:0),0,1);
 X.globalAlpha=ca;X.drawImage(CLOUD,-800-co,110);X.drawImage(CLOUD,-800-co+4000,110);
 if(G.flash>.05){X.save();X.globalCompositeOperation='lighter';X.globalAlpha=G.flash*.9;X.drawImage(CLOUD,-800-co,110);X.drawImage(CLOUD,-800-co+4000,110);X.restore()}
 X.globalAlpha=1;
 if(G.bolt&&G.flash>.25&&N.storm){X.save();X.globalCompositeOperation='lighter';X.lineJoin='round';
  for(const w of[[16,.15],[6,.4],[2,1]]){X.strokeStyle='rgba(205,218,255,'+w[1]*G.flash+')';X.lineWidth=w[0];X.beginPath();G.bolt.pts.forEach((q,i)=>i?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]));X.stroke();
   X.lineWidth=w[0]*.5;X.beginPath();G.bolt.br.forEach((q,i)=>i?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]));X.stroke()}X.restore()}
 X.restore();
}
function drawLayer(cv,pf,y0,extra){const p=para(pf);X.save();X.translate(p[0],p[1]);X.drawImage(cv,-800,y0);if(extra){X.translate(-800,y0);extra()}X.restore()}
function m1Extra(){const hx=3700,hy=M1H[hx/4|0]+30;X.save();X.globalCompositeOperation='lighter';addGlow(hx,hy,110,'255,190,120',.22);
 for(let i=0;i<14;i++){X.fillStyle='rgba(255,210,150,'+(.5+.4*Math.sin(T_*1.5+i))+')';X.fillRect(hx-50+i*7,hy-4+Math.sin(i*2.3)*6,2,2)}X.restore()}
function m2Extra(){
 for(const p of SHS){const k=p.life/p.max;X.fillStyle='rgba(60,70,90,'+(.12*k)+')';X.beginPath();X.arc(p.x,p.y,p.r,0,6.3);X.fill()}
 X.save();X.translate(SHIP.x,SHIP.y);X.rotate(SHIP.rot);X.globalCompositeOperation='lighter';
 SHIP.lights.forEach((l,i)=>{const on=Math.sin(T_*(1.2+i*.3)+i*2)>.3;if(on){X.fillStyle=i%2?'rgba(255,80,60,.95)':'rgba(255,200,140,.9)';X.fillRect(l[0]-1.5,l[1]-1.5,3,3);addGlow(l[0],l[1],14,i%2?'255,80,60':'255,200,140',.35)}});
 if(Math.sin(T_*.7)>.92){addGlow(-180,-10,40,'120,200,255',.35)}
 X.restore();
 X.strokeStyle='rgba(8,10,18,.85)';X.lineWidth=1.4;
 for(let i=0;i<14;i++){const cx=2300+Math.sin(T_*.05+i*.4)*500+Math.cos(i*1.7)*60,cy=150+Math.sin(T_*.09+i)*40+Math.sin(i*2.1)*20,f=Math.sin(T_*9+i)*3;
  X.beginPath();X.moveTo(cx-6,cy+f);X.lineTo(cx,cy);X.lineTo(cx+6,cy+f);X.stroke()}
}
function m3Extra(){
 X.save();X.globalCompositeOperation='lighter';
 for(const b of BULBS3){const k=.25+.25*Math.sin(T_*1.3+b.ph);X.fillStyle='rgba(110,255,220,'+k+')';X.beginPath();X.arc(b.x,b.y,b.r*.7,0,6.3);X.fill()}
 const prog=(G.night-1+(G.state==='play'?clamp(G.t/NIGHTS[G.night-1].dur,0,1):G.state==='dawning'||G.state==='shop'||G.state==='story'?1:0))/5;
 const head=lerp(1200,3300,prog);
 for(let i=0;i<14;i++){const x=head-i*26,y=M3H[clamp(x/4|0,0,M3H.length-1)]+14;
  X.fillStyle='rgba(255,230,180,.95)';X.fillRect(x+3,y,2.5,1.6);X.fillStyle='rgba(255,60,40,.8)';X.fillRect(x-4,y,1.6,1.6);
  addGlow(x+4,y+1,14,'255,200,130',.28);
  X.fillStyle='rgba(255,225,170,.06)';X.beginPath();X.moveTo(x+5,y);X.lineTo(x+40,y-6);X.lineTo(x+40,y+8);X.fill()}
 X.restore();
}
function fogBand(y0,h,alpha,speed,sc,vx0,vx1,tint){
 /* FOGBP is the fog tile feathered top and bottom, so bands have no hard horizontal edges */
 if(!FOGBP||alpha<=0)return;X.save();X.globalAlpha=Math.min(1,alpha*.8);const ox=(T_*speed)%1024;
 X.translate(ox*sc,y0);X.scale(sc,h/512);X.fillStyle=FOGBP;X.fillRect(vx0/sc-ox,0,(vx1-vx0)/sc,512);
 X.restore();
}
function drawVeins(){X.save();X.globalCompositeOperation='lighter';X.globalAlpha=Math.min(1,(.2+.12*Math.sin(T_*.9))*(gl?.7:1)*(1+G.dread*.8+(G.chorus?1.2:0)));X.drawImage(VEIN,0,640);X.restore()}
function drawFlora(){X.save();X.globalCompositeOperation='lighter';for(const f of FLORA){const k=.3+.3*Math.sin(T_*1.1+f.ph);X.fillStyle='rgba(120,255,225,'+k+')';X.beginPath();X.arc(f.x,f.y,f.r*.75,0,6.3);X.fill();
 X.fillStyle='rgba(120,255,225,'+k*.15+')';X.beginPath();X.arc(f.x,f.y,f.r*4,0,6.3);X.fill()}X.restore()}
function drawWaterfall(){
 const x=WFX,top=rimAt(x)+2,bot=1480;
 X.save();X.beginPath();X.moveTo(x-9,top);X.lineTo(x+9,top);X.quadraticCurveTo(x+20,top+300,x+40,bot);X.lineTo(x-36,bot);X.quadraticCurveTo(x-18,top+300,x-9,top);X.closePath();
 const g=X.createLinearGradient(0,top,0,bot);g.addColorStop(0,'rgba(150,175,215,'+(gl?.2:.3)+')');g.addColorStop(.6,'rgba(110,140,190,'+(gl?.09:.15)+')');g.addColorStop(1,'rgba(120,160,210,.02)');X.fillStyle=g;X.fill();
 X.clip();X.globalCompositeOperation='lighter';X.globalAlpha=(gl?.22:.4)+G.flash*.5;X.translate(0,(T_*320)%256);X.fillStyle=WFP;X.fillRect(x-50,top-256,100,bot-top+512);X.restore();
 X.save();for(let i=0;i<5;i++){const mx=x+Math.sin(T_*.4+i*1.7)*40,my=bot-30+Math.sin(T_*.6+i)*12,r=60+i*14;const mg=X.createRadialGradient(mx,my,0,mx,my,r);mg.addColorStop(0,'rgba(150,180,220,.10)');mg.addColorStop(1,'rgba(150,180,220,0)');X.fillStyle=mg;X.fillRect(mx-r,my-r,r*2,r*2)}X.restore();
 X.save();X.globalCompositeOperation='lighter';X.strokeStyle='rgba(200,225,255,.18)';X.lineWidth=1;X.beginPath();X.moveTo(x-9,top);X.lineTo(x+9,top);X.stroke();X.restore();
}
function drawAbyss(){
 const k=.14+.08*Math.sin(T_*.8)+(G.chorus&&G.chorus.alive?.12:0);X.save();X.globalCompositeOperation='lighter';
 [[900,1420,'120,70,255'],[1700,1470,'60,200,200'],[2500,1400,'200,60,220']].forEach((s,i)=>addGlow(s[0],s[1],540,s[2],k*(gl?.3:1)*(.8+.4*Math.sin(T_*.6+i*2))));X.restore();
}
function drawSpores(){X.save();X.globalCompositeOperation='lighter';
 for(const p of SP){const tw=.5+.5*Math.sin(T_*3+p.ph),c=p.c?'210,140,255':'120,255,230',a=(.25+.45*tw)*clamp((1650-p.y)/200,0,1)*clamp((p.y-640)/220,0,1);
  X.fillStyle='rgba('+c+','+a+')';X.beginPath();X.arc(p.x,p.y,p.sz,0,6.3);X.fill();X.fillStyle='rgba('+c+','+a*.14+')';X.beginPath();X.arc(p.x,p.y,p.sz*4,0,6.3);X.fill()}X.restore()}
function drawCable(){
 const ax=FAR.x+14,ay=FAR.y-292,bx=1180,by=1960,cx=1900,cy=1180;
 X.save();X.lineCap='round';
 X.strokeStyle='#04060b';X.lineWidth=3.4;X.beginPath();X.moveTo(ax,ay);X.quadraticCurveTo(cx,cy,bx,by);X.stroke();
 X.lineWidth=2;X.beginPath();X.moveTo(ax-8,ay+60);X.quadraticCurveTo(cx-60,cy+120,bx-120,by);X.stroke();
 X.strokeStyle='rgba(150,188,240,'+(.14+G.flash*.4)+')';X.lineWidth=1;X.beginPath();X.moveTo(ax,ay-1.5);X.quadraticCurveTo(cx,cy-1.5,bx,by-1.5);X.stroke();
 X.globalCompositeOperation='lighter';
 for(let i=1;i<10;i++){const t=i/10,u=1-t,x=u*u*ax+2*u*t*cx+t*t*bx,y=u*u*ay+2*u*t*cy+t*t*by;const on=Math.sin(T_*3-i*.8)>.55;
  if(on){X.fillStyle='rgba(255,70,50,.95)';X.beginPath();X.arc(x,y,2.4+t*3,0,6.3);X.fill();addGlow(x,y,14+t*24,'255,70,50',.35)}}
 X.restore();
}
function drawInesBeam(fog){
 if(G.hpB<=0)return;const ox=FAR.x+42,oy=FAR.y-206,tx=G.ibx,ty=G.iby,ang=Math.atan2(ty-oy,tx-ox),nx=-Math.sin(ang),ny=Math.cos(ang),wd=130;
 X.save();X.globalCompositeOperation='lighter';const k=.55+fog*.7;
 if(!gl){const g=X.createLinearGradient(ox,oy,tx,ty);g.addColorStop(0,'rgba(255,232,190,'+.22*k+')');g.addColorStop(1,'rgba(255,232,190,'+.035*k+')');
 X.fillStyle=g;X.beginPath();X.moveTo(ox+nx*4,oy+ny*4);X.lineTo(tx+nx*wd,ty+ny*wd);X.lineTo(tx-nx*wd,ty-ny*wd);X.lineTo(ox-nx*4,oy-ny*4);X.fill()}
 addGlow(tx,ty,190,'255,225,180',gl?.06:.2);addGlow(ox,oy,26,'255,240,210',.9);X.restore();
}
function drawSmoke(){for(const p of SMK){if(p.sc!==1)continue;const k=p.life/p.max;X.fillStyle='rgba(70,80,100,'+(p.a*k)+')';X.beginPath();X.arc(p.x,p.y,p.r,0,6.3);X.fill()}}
function drawBirch(){
 const x=FAR.x,b=FAR.y,t=T_,att=E.some(e=>e.side==='far'&&e.att&&!e.dead),on=G.hpB>0,strobe=att&&Math.sin(t*18)>0,ml=.25+G.flash*.6;
 X.save();X.lineCap='round';X.lineJoin='round';
 X.fillStyle='#06090f';X.beginPath();X.moveTo(x-74,b+14);X.lineTo(x-58,b-4);X.lineTo(x+58,b-4);X.lineTo(x+74,b+14);X.fill();
 for(let row=0;row<2;row++)for(let i=0;i<9-row;i++){X.fillStyle=(i+row)%2?'#0b0f17':'#0e131c';X.beginPath();X.ellipse(x-56+i*14+row*7,b-6-row*8,8,5,0,0,6.3);X.fill();X.strokeStyle='rgba(150,180,230,'+(.08+ml*.1)+')';X.lineWidth=.8;X.stroke()}
 const xl=y=>lerp(x-42,x-15,(b-4-y)/168),xr=y=>lerp(x+42,x+15,(b-4-y)/168);
 X.strokeStyle='#04070d';X.lineWidth=6;X.beginPath();X.moveTo(x-42,b-4);X.lineTo(x-15,b-172);X.moveTo(x+42,b-4);X.lineTo(x+15,b-172);X.stroke();
 X.lineWidth=2.2;X.beginPath();for(let k=0;k<5;k++){const y0=b-4-k*34,y1=y0-34;X.moveTo(xl(y0),y0);X.lineTo(xr(y1),y1);X.moveTo(xr(y0),y0);X.lineTo(xl(y1),y1);X.moveTo(xl(y1),y1);X.lineTo(xr(y1),y1)}X.stroke();
 X.strokeStyle='rgba(150,185,235,'+(.14+ml*.22)+')';X.lineWidth=1.1;X.beginPath();X.moveTo(x-44,b-4);X.lineTo(x-17,b-172);X.stroke();
 X.strokeStyle='#05080e';X.lineWidth=1.2;X.beginPath();for(let y=b-12;y>b-170;y-=9){X.moveTo(xr(y)+2,y);X.lineTo(xr(y)+9,y)}X.moveTo(xr(b-4)+9,b-4);X.lineTo(xr(b-170)+9,b-170);X.stroke();
 const cy=b-218;
 const cg=X.createLinearGradient(x-36,cy,x+36,cy+48);cg.addColorStop(0,'#0e1522');cg.addColorStop(1,'#060a12');X.fillStyle=cg;X.fillRect(x-36,cy,72,48);
 X.strokeStyle='rgba(150,185,240,.12)';X.lineWidth=.8;X.beginPath();for(let i=1;i<6;i++){X.moveTo(x-36+i*12,cy);X.lineTo(x-36+i*12,cy+48)}X.stroke();
 X.strokeStyle='rgba(150,185,240,'+(.2+ml*.2)+')';X.lineWidth=1.3;X.beginPath();X.moveTo(x-36,cy+48);X.lineTo(x-36,cy);X.lineTo(x+36,cy);X.stroke();
 X.fillStyle='#070b13';X.beginPath();X.moveTo(x-42,cy);X.lineTo(x,cy-17);X.lineTo(x+42,cy);X.closePath();X.fill();
 X.strokeStyle='rgba(150,185,240,.14)';X.lineWidth=.7;X.beginPath();for(let i=-4;i<=4;i++){X.moveTo(x+i*9,cy-17+Math.abs(i)*3.9);X.lineTo(x+i*10.4,cy)}X.stroke();
 const glow=on?(strobe?1:(.8+.2*Math.sin(t*3)))+(G.reply>0?Math.sin(t*20)*.4:0):0;
 if(on){const wg=X.createLinearGradient(0,cy+8,0,cy+30);wg.addColorStop(0,'rgba(255,200,120,'+clamp(.6+glow*.35,0,1)+')');wg.addColorStop(1,'rgba(255,150,70,'+clamp(.5+glow*.35,0,1)+')');X.fillStyle=wg;X.fillRect(x-26,cy+8,52,22);
  X.fillStyle='#160d06';const hx=x-6+Math.sin(t*.5)*2;X.beginPath();X.arc(hx,cy+17,4.6,0,6.3);X.fill();X.beginPath();X.moveTo(hx-9,cy+30);X.quadraticCurveTo(hx,cy+20,hx+9,cy+30);X.fill();
  X.strokeStyle='#160d06';X.lineWidth=2.4;X.beginPath();X.moveTo(hx-4,cy+24);X.lineTo(x-44,cy+27);X.stroke();
  X.strokeStyle='rgba(30,20,10,.8)';X.lineWidth=1.2;X.beginPath();X.moveTo(x,cy+8);X.lineTo(x,cy+30);X.stroke()}
 else{X.fillStyle='#0a0f18';X.fillRect(x-26,cy+8,52,22)}
 X.fillStyle='#0c121c';X.fillRect(x+34,cy+6,12,12);X.strokeStyle='rgba(150,185,240,.3)';X.strokeRect(x+34,cy+6,12,12);
 X.strokeStyle='#05080f';X.lineWidth=3;X.beginPath();X.moveTo(x+14,cy-12);X.lineTo(x+14,b-300);X.stroke();
 const dw=Math.abs(Math.cos(t*.6))*12+2;X.lineWidth=2;X.beginPath();X.ellipse(x-14,cy-24,dw,9,0,0,6.3);X.stroke();X.beginPath();X.moveTo(x-14,cy-24);X.lineTo(x-14,cy-14);X.stroke();
 X.fillStyle='#0b1220';X.save();X.translate(x+46,cy-6);X.rotate(-.5);X.fillRect(-16,-4,32,8);X.strokeStyle='rgba(140,180,240,'+(.25+G.flash*.5)+')';X.lineWidth=.6;X.strokeRect(-16,-4,32,8);X.restore();
 X.strokeStyle='#05080f';X.lineWidth=1.5;X.beginPath();X.moveTo(x-38,cy);X.lineTo(x-38,cy-42);X.stroke();
 const wl=24*(.35+Math.abs(G.wind)*.9),wd=G.wind>=0?1:-1;
 for(let i=0;i<4;i++){const a=i/4,b2=(i+1)/4,fl=Math.sin(t*9+i)*2*(1-Math.abs(G.wind)*.5),hw=5*(1-a*.6),hw2=5*(1-b2*.6);
  X.fillStyle=i%2?'rgba(220,214,196,.9)':'rgba(255,130,60,.9)';X.beginPath();X.moveTo(x-38+wd*wl*a,cy-40-hw+fl*a);X.lineTo(x-38+wd*wl*b2,cy-40-hw2+fl*b2+wl*.15*b2);X.lineTo(x-38+wd*wl*b2,cy-40+hw2+fl*b2+wl*.15*b2);X.lineTo(x-38+wd*wl*a,cy-40+hw+fl*a);X.fill()}
 X.globalCompositeOperation='lighter';
 X.fillStyle=(Math.sin(t*2)>0)?'rgba(255,80,60,1)':'rgba(80,20,14,.6)';X.beginPath();X.arc(x+14,b-302,3,0,6.3);X.fill();if(Math.sin(t*2)>0)addGlow(x+14,b-302,24,'255,70,50',.5);
 if(on){addGlow(x,cy+19,150,'255,170,70',(gl?.2:.38)*glow);for(let i=0;i<7;i++){const lk=.5+.5*Math.sin(t*1.5+i*.9);X.fillStyle='rgba(255,200,130,'+lk+')';X.beginPath();X.arc(x-33+i*11,cy+50+Math.sin(i*1.3)*2,1.4,0,6.3);X.fill()}}
 if(on&&G.inesFlash>0){X.fillStyle='rgba(255,235,170,.95)';X.beginPath();X.arc(x-46,cy+27,9,0,6.3);X.fill();addGlow(x-46,cy+27,60,'255,220,150',.7)}
 X.globalCompositeOperation='source-over';
 if(on){X.save();X.translate(x-106,cy+12);X.rotate(Math.sin(t*1.3)*.03);X.fillStyle='#dcd6c2';X.fillRect(0,0,64,36);X.strokeStyle='#05080f';X.lineWidth=1;X.strokeRect(0,0,64,36);
  X.fillStyle='#14161c';X.font='700 9.5px "Space Mono",monospace';X.textAlign='center';X.textBaseline='middle';const ls=wrap(X,placard.txt,58),lh=11,y0=18-(ls.length-1)*lh/2;ls.forEach((l,i)=>X.fillText(l,32,y0+i*lh));X.restore()}
 X.restore();
}
