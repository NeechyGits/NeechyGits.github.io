'use strict';
const SHBLOB=(()=>{const c=mk(64,64),g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(0,0,0,.85)');r.addColorStop(.45,'rgba(0,0,0,.5)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return c})();
/* ============ creatures, machines, the Chorus ============ */
function bodyCol(v){v=clamp(v,0,1.4);return 'rgb('+(8+30*v|0)+','+(11+36*v|0)+','+(18+46*v|0)+')'}
function rimCol(a){const w=LWARM;return 'rgba('+(lerp(150,255,w)|0)+','+(lerp(208,190,w)|0)+','+(lerp(255,140,w)|0)+','+a+')'}
function eyeDot(x,y,r,c,a){X.fillStyle='rgba('+c+','+a*.2+')';X.beginPath();X.arc(x,y,r*3.4,0,6.3);X.fill();X.fillStyle='rgba('+c+','+a+')';X.beginPath();X.arc(x,y,r,0,6.3);X.fill();X.fillStyle='rgba(255,255,255,'+a*.8+')';X.beginPath();X.arc(x,y,r*.42,0,6.3);X.fill()}
function drawAlien(e,vis,rot,alpha){
 const big=e.big||1,s=e.s*big,px=s*scaleNow();
 X.save();X.translate(e.x,e.y);if(rot)X.rotate(rot);X.scale(s,s);X.globalAlpha=alpha;
 const leaping=e.type==='leap'&&e.p>0,crouch=e.type==='leap'&&e.p<=0,brute=e.type==='brute';
 const ph=T_*(leaping?14:e.att?9:5)+e.ph,br=Math.sin(T_*2.2+e.ph)*.5+.5,rimA=.1+.65*vis;
 const ec=e.type==='leap'?'255,120,255':brute?'255,165,90':e.warn?'255,120,90':'140,255,240';
 X.lineCap='round';X.lineJoin='round';
 if(px<.42){
  X.strokeStyle='#05070c';X.lineWidth=5;
  for(let i=0;i<6;i++){const sd=i%2?1:-1,row=i>>1,a=ph+i*1.3,bx=sd*10,by=-4+row*9,kx=bx+sd*(18+Math.sin(a)*8),ky=by-8+Math.cos(a)*9;X.beginPath();X.moveTo(bx,by);X.lineTo(kx,ky);X.lineTo(kx+sd*14,ky+16);X.stroke()}
  X.fillStyle=bodyCol(vis);X.strokeStyle=rimCol(.15+.6*vis);X.lineWidth=1.5;
  X.beginPath();X.ellipse(0,14,8,12,0,0,6.3);X.fill();X.stroke();X.beginPath();X.ellipse(0,0,11,16,0,0,6.3);X.fill();X.stroke();X.beginPath();X.ellipse(0,-21,7,8,0,0,6.3);X.fill();X.stroke();
  X.globalCompositeOperation='lighter';const ea=(.6+.4*vis)*alpha;eyeDot(-3,-23,2,ec,ea);eyeDot(3,-23,2,ec,ea);X.restore();return}
 X.globalCompositeOperation='lighter';{const g=X.createRadialGradient(0,6,0,0,6,36);g.addColorStop(0,'rgba(80,255,220,'+(.06+.07*br)+')');g.addColorStop(1,'rgba(80,255,220,0)');X.fillStyle=g;X.fillRect(-36,-30,72,72)}
 X.globalCompositeOperation='source-over';
 if(e.type==='leap'){const sp=leaping?1:.28;
  for(const sd of[-1,1]){X.beginPath();X.moveTo(sd*6,-10);X.quadraticCurveTo(sd*42*sp,-34*sp-6,sd*50*sp,4);X.quadraticCurveTo(sd*32*sp,12,sd*7,8);X.closePath();
   X.fillStyle='rgba(190,100,255,'+(.1+.22*vis+(leaping?.08:0))+')';X.fill();X.strokeStyle='rgba(235,170,255,'+(.2+.4*vis)+')';X.lineWidth=.8;X.stroke();
   X.beginPath();for(let k=1;k<4;k++){X.moveTo(sd*6,-8);X.lineTo(sd*(14+k*10)*sp,-26*sp+k*9)}X.stroke()}}
 const lw=brute?1.45:1,legs=[];
 for(let i=0;i<6;i++){const sd=i%2?1:-1,r=i>>1,a=ph+(((r+(sd>0?1:0))%2)?Math.PI:0),lift=Math.max(0,Math.sin(a)),sw=Math.cos(a),am=crouch?.25:1;
  const bx=sd*8.5,by=-7+r*8,kx=bx+sd*(19+r*2),ky=by-13+sw*6*am-(1-r)*5-lift*4*am,ax=kx+sd*(11+sw*3*am),ay=ky+19-lift*7*am;legs.push([bx,by,kx,ky,ax,ay,ax+sd*3.5,ay+7,sd])}
 for(const l of legs){X.strokeStyle='#04060b';X.lineWidth=5.5*lw;X.beginPath();X.moveTo(l[0],l[1]);X.lineTo(l[2],l[3]);X.stroke();
  X.lineWidth=3.6*lw;X.beginPath();X.moveTo(l[2],l[3]);X.lineTo(l[4],l[5]);X.stroke();X.lineWidth=1.8*lw;X.beginPath();X.moveTo(l[4],l[5]);X.lineTo(l[6],l[7]);X.lineTo(l[6]-l[8]*2.5,l[7]+2);X.stroke();
  X.strokeStyle=rimCol(rimA);X.lineWidth=.9;X.beginPath();X.moveTo(l[0],l[1]-1.6);X.lineTo(l[2],l[3]-1.8);X.lineTo(l[4]-l[8]*.8,l[5]-1);X.stroke();
  X.fillStyle=rimCol(rimA*.8);X.beginPath();X.arc(l[2],l[3]-.6,1.2,0,6.3);X.moveTo(l[4]+1,l[5]);X.arc(l[4],l[5]-.3,1,0,6.3);X.fill()}
 const sway=Math.sin(T_*1.6+e.ph);
 for(let k=3;k>=0;k--){const yy=11+k*6.5,xx=sway*k*.9,rx=(9-k*1.5)*lw,ry=6-k*.7+br*.5;
  const g=X.createRadialGradient(xx-rx*.35,yy-ry*.5,0,xx,yy,rx*1.25);g.addColorStop(0,bodyCol(vis*1.25));g.addColorStop(1,'#030409');
  X.fillStyle=g;X.beginPath();X.ellipse(xx,yy,rx,ry,0,0,6.3);X.fill();X.strokeStyle=rimCol(rimA*.8);X.lineWidth=.8;X.beginPath();X.ellipse(xx,yy,rx,ry,0,Math.PI*1.05,Math.PI*1.95);X.stroke()}
 X.beginPath();X.moveTo(0,-15);X.bezierCurveTo(9*lw,-14,12*lw,-4,9*lw,6);X.bezierCurveTo(6,10,-6,10,-9*lw,6);X.bezierCurveTo(-12*lw,-4,-9*lw,-14,0,-15);
 const tg=X.createLinearGradient(-10,-14,10,8);tg.addColorStop(0,bodyCol(vis*1.45));tg.addColorStop(1,'#030409');X.fillStyle=tg;X.fill();X.strokeStyle=rimCol(rimA);X.lineWidth=1;X.stroke();
 X.strokeStyle=rimCol(rimA*.45);X.lineWidth=.7;X.beginPath();X.moveTo(0,-14);X.lineTo(0,8);X.moveTo(-8*lw,-5);X.quadraticCurveTo(0,-1,8*lw,-5);X.moveTo(-8*lw,2);X.quadraticCurveTo(0,6,8*lw,2);X.stroke();
 X.fillStyle='#05070c';for(let i=0;i<3;i++){const y=-11+i*6;X.beginPath();X.moveTo(-1.6,y+2);X.lineTo(0,y-3.5-i);X.lineTo(1.6,y+2);X.fill()}
 X.fillStyle='rgba(255,255,255,'+(.04+.28*vis)+')';X.beginPath();X.ellipse(-4*lw,-8,2.2,4.2,-.4,0,6.3);X.fill();
 if(brute){X.fillStyle='#07090f';for(let i=0;i<3;i++){X.beginPath();X.moveTo(-17,-12+i*7);X.quadraticCurveTo(0,-18+i*7,17,-12+i*7);X.lineTo(15,-6+i*7);X.quadraticCurveTo(0,-11+i*7,-15,-6+i*7);X.closePath();X.fill();X.strokeStyle=rimCol(rimA*.8);X.lineWidth=.8;X.stroke()}
  X.globalCompositeOperation='lighter';const vk=.35+.4*Math.sin(T_*3+e.ph);X.strokeStyle='rgba(255,140,60,'+vk+')';X.lineWidth=1.1;X.beginPath();X.moveTo(-9,-11);X.lineTo(-5,-7);X.lineTo(-7,-2);X.moveTo(6,-12);X.lineTo(9,-6);X.moveTo(2,1);X.lineTo(5,4);X.stroke();X.globalCompositeOperation='source-over';
  X.strokeStyle='#05070c';X.lineWidth=2.6;for(const sd of[-1,1]){X.beginPath();X.moveTo(sd*4,-26);X.quadraticCurveTo(sd*14,-32,sd*12,-42);X.stroke()}}
 X.fillStyle=bodyCol(vis*1.3);X.beginPath();X.ellipse(0,-21,6.5,8.5,0,0,6.3);X.fill();X.strokeStyle=rimCol(rimA);X.lineWidth=.9;X.stroke();
 X.beginPath();X.moveTo(-4,-27);X.quadraticCurveTo(0,-34,4,-27);X.stroke();
 const mo=(.25+.25*Math.sin(T_*7+e.ph))*(e.att?1.8:1);X.lineWidth=1.6;
 for(const sd of[-1,1]){X.strokeStyle='#05070c';X.beginPath();X.moveTo(sd*2.5,-28);X.quadraticCurveTo(sd*(6+mo*4),-33,sd*(2-mo*2),-37);X.stroke();X.strokeStyle=rimCol(rimA*.7);X.lineWidth=.6;X.stroke();X.lineWidth=1.6}
 X.strokeStyle=rimCol(rimA*.8);X.lineWidth=.7;for(const sd of[-1,1]){X.beginPath();X.moveTo(sd*2,-28);X.quadraticCurveTo(sd*9,-40+Math.sin(T_*3+e.ph+sd)*3,sd*(13+Math.sin(T_*2+sd)*2),-50);X.stroke()}
 if(px>.7){/* close-up detail: bristles, joint membranes, wet speculars, thin-film sheen, glow through the abdomen */
  const d=clamp((px-.7)/.6,0,1);X.save();X.globalAlpha=alpha*d;
  X.strokeStyle='#020306';X.lineWidth=.45;X.beginPath();
  for(const l of legs){for(let k=1;k<5;k++){const t=k/5,x=lerp(l[2],l[4],t),y=lerp(l[3],l[5],t),nx=-(l[5]-l[3]),ny=l[4]-l[2],nl=Math.hypot(nx,ny)||1,o=(k%2?2.4:1.8)*l[8];X.moveTo(x,y);X.lineTo(x+nx/nl*o+l[8]*.8,y+ny/nl*o-1)}
   for(let k=1;k<4;k++){const t=k/4,x=lerp(l[0],l[2],t),y=lerp(l[1],l[3],t);X.moveTo(x,y);X.lineTo(x+l[8]*.6,y-2.2)}}X.stroke();
  for(const l of legs){X.fillStyle='rgba(40,18,30,.9)';X.beginPath();X.ellipse(l[2],l[3],2.1,1.5,0,0,6.3);X.fill();X.fillStyle=rimCol(rimA*.6);X.beginPath();X.arc(l[2]-.6,l[3]-.7,.6,0,6.3);X.fill()}
  X.globalCompositeOperation='lighter';
  const sp=(.15+.55*vis);X.fillStyle='rgba(235,245,255,'+sp+')';
  for(let k=0;k<4;k++){const yy=11+k*6.5,xx=sway*k*.9,rx=(9-k*1.5)*lw;X.beginPath();X.ellipse(xx-rx*.45,yy-2.6,rx*.22,.7,-.2,0,6.3);X.fill()}
  X.beginPath();X.ellipse(-3.5*lw,-10,1.1,2.6,-.35,0,6.3);X.ellipse(-2.6,-24.5,.9,1.3,-.4,0,6.3);X.fill();
  const hue=(T_*20+e.ph*40)%360,ir=X.createLinearGradient(-9,-14,9,6);ir.addColorStop(0,'hsla('+hue+',90%,60%,0)');ir.addColorStop(.5,'hsla('+((hue+60)%360)+',90%,60%,'+(.05+.12*vis)+')');ir.addColorStop(1,'hsla('+((hue+140)%360)+',90%,60%,0)');
  X.fillStyle=ir;X.beginPath();X.moveTo(0,-15);X.bezierCurveTo(9*lw,-14,12*lw,-4,9*lw,6);X.bezierCurveTo(6,10,-6,10,-9*lw,6);X.bezierCurveTo(-12*lw,-4,-9*lw,-14,0,-15);X.fill();
  X.strokeStyle='rgba(110,255,225,'+(.12+.18*br)+')';X.lineWidth=.5;X.beginPath();for(let k=0;k<4;k++){const yy=11+k*6.5,xx=sway*k*.9,rx=(9-k*1.5)*lw;X.moveTo(xx-rx*.7,yy+.5);X.quadraticCurveTo(xx,yy+2.4,xx+rx*.7,yy+.5);X.moveTo(xx,yy-4);X.lineTo(xx+Math.sin(k+e.ph)*1.5,yy+4)}X.stroke();
  X.globalCompositeOperation='source-over';
  if(e.att){X.strokeStyle='rgba(170,230,215,.35)';X.lineWidth=.35;X.beginPath();for(const sd of[-1,1]){const dy=6+4*Math.sin(T_*2+sd+e.ph);X.moveTo(sd*2,-35);X.quadraticCurveTo(sd*2.6,-35+dy*.6,sd*1.4,-35+dy)}X.stroke()}
  X.restore()}
 X.globalCompositeOperation='lighter';const ea=(.6+.4*vis)*alpha;
 eyeDot(-2.6,-23,1.7,ec,ea);eyeDot(2.6,-23,1.7,ec,ea);eyeDot(-4.6,-20,1,ec,ea*.8);eyeDot(4.6,-20,1,ec,ea*.8);eyeDot(-1.3,-26.5,.8,ec,ea*.7);eyeDot(1.3,-26.5,.8,ec,ea*.7);
 for(let k=0;k<4;k++){const yy=11+k*6.5,xx=sway*k*.9,rx=(9-k*1.5)*lw,a=(.2+.6*Math.max(0,Math.sin(T_*3-k*.9+e.ph)))*alpha;X.fillStyle='rgba(110,255,230,'+a+')';X.beginPath();X.arc(xx-rx*.5,yy,.9,0,6.3);X.arc(xx+rx*.5,yy,.9,0,6.3);X.fill()}
 X.globalCompositeOperation='source-over';X.restore();
}
function drawDrone(e,vis,alpha){
 const s=e.s,px=s*scaleNow();X.save();X.translate(e.x,e.y);
 if(!e.att&&!e.dead&&e.p!==undefined&&alpha>.5){const ang=Math.PI/2+Math.sin(T_*1.3+e.ph)*.55,len=360*s+140,ex=Math.cos(ang)*len,ey=Math.sin(ang)*len;
  X.save();X.globalCompositeOperation='lighter';X.strokeStyle='rgba(255,60,50,.35)';X.lineWidth=Math.max(.8,1.4*s);X.beginPath();X.moveTo(0,4*s);X.lineTo(ex,ey);X.stroke();addGlow(ex,ey,16*s+8,'255,60,50',.45);X.restore()}
 X.scale(s,s);X.globalAlpha=alpha;X.rotate(Math.sin(T_*1.7+e.ph)*.08);X.lineCap='round';
 X.save();X.globalCompositeOperation='lighter';for(const sd of[-1,1])addGlow(sd*26,4,18,'255,150,80',.25+.1*Math.sin(T_*20));X.restore();
 X.strokeStyle='#05070c';X.lineWidth=4;for(const sd of[-1,1]){X.beginPath();X.moveTo(sd*12,-3);X.lineTo(sd*26,-4);X.stroke()}
 for(const sd of[-1,1]){X.fillStyle='#0a0f18';X.beginPath();X.ellipse(sd*26,-4,12,4.5,0,0,6.3);X.fill();X.strokeStyle='rgba(150,200,255,'+(.25+.5*vis)+')';X.lineWidth=.9;X.stroke();
  if(px>.35){X.strokeStyle='rgba(170,200,240,'+(.18+.2*vis)+')';X.lineWidth=.7;X.beginPath();for(let k=0;k<3;k++){const a=T_*40*sd+k*2.09;X.moveTo(sd*26,-4);X.lineTo(sd*26+Math.cos(a)*11,-4+Math.sin(a)*4)}X.stroke()}}
 const g=X.createLinearGradient(0,-10,0,8);g.addColorStop(0,bodyCol(vis*1.6));g.addColorStop(1,'#04060b');X.fillStyle=g;
 X.beginPath();X.moveTo(-22,-3);X.lineTo(-14,-10);X.lineTo(14,-10);X.lineTo(22,-3);X.lineTo(16,7);X.lineTo(-16,7);X.closePath();X.fill();
 X.strokeStyle='rgba(150,200,255,'+(.25+.55*vis)+')';X.lineWidth=1;X.beginPath();X.moveTo(-22,-3);X.lineTo(-14,-10);X.lineTo(14,-10);X.lineTo(22,-3);X.stroke();
 if(px>.35){X.strokeStyle='rgba(150,200,255,'+(.1+.2*vis)+')';X.lineWidth=.6;X.beginPath();X.moveTo(-8,-10);X.lineTo(-10,7);X.moveTo(8,-10);X.lineTo(10,7);X.moveTo(-18,0);X.lineTo(18,0);X.stroke();
  X.fillStyle='rgba(200,220,255,'+(.2+.4*vis)+')';for(let i=-3;i<=3;i++)X.fillRect(i*5-.4,-8.6,.8,.8);
  X.fillStyle='#0b111c';X.beginPath();X.ellipse(0,-10,8,4,0,Math.PI,6.3);X.fill();X.strokeStyle='rgba(150,200,255,.3)';X.beginPath();X.moveTo(-3,-13);X.lineTo(-5,-20);X.moveTo(4,-13);X.lineTo(6,-18);X.stroke()}
 X.globalCompositeOperation='lighter';
 if(e.veins&&px>.3){X.strokeStyle='rgba(200,90,255,'+(.4+.3*Math.sin(T_*2+e.ph))+')';X.lineWidth=.8;for(const v of e.veins){X.beginPath();v.forEach((q,i)=>i?X.lineTo(q[0],q[1]):X.moveTo(q[0],q[1]));X.stroke()}
  X.fillStyle='rgba(255,110,230,.6)';for(const v of e.veins){const q=v[v.length-1];X.beginPath();X.arc(q[0],q[1],1.2,0,6.3);X.fill()}}
 X.globalCompositeOperation='source-over';
 X.strokeStyle='rgba(60,20,70,.9)';X.lineWidth=1.4;for(let i=0;i<3;i++){const tx=-8+i*8,sw=Math.sin(T_*2+i+e.ph)*4;X.beginPath();X.moveTo(tx,7);X.quadraticCurveTo(tx+sw,16,tx+sw*1.5,24+i*3);X.stroke()}
 X.globalCompositeOperation='lighter';
 for(let i=0;i<3;i++){const sw=Math.sin(T_*2+i+e.ph)*4;X.fillStyle='rgba(255,100,230,.6)';X.beginPath();X.arc(-8+i*8+sw*1.5,24+i*3,1.2,0,6.3);X.fill()}
 const pul=.6+.4*Math.sin(T_*5+e.ph);addGlow(0,3,22,'255,60,50',.55*pul*alpha);
 X.fillStyle='#200404';X.beginPath();X.arc(0,3,5,0,6.3);X.fill();
 const ig=X.createRadialGradient(0,3,0,0,3,4.2);ig.addColorStop(0,'rgba(255,240,200,1)');ig.addColorStop(.4,'rgba(255,80,50,1)');ig.addColorStop(1,'rgba(120,10,10,1)');X.fillStyle=ig;X.beginPath();X.arc(0,3,4,0,6.3);X.fill();
 X.fillStyle='rgba(255,255,255,.8)';X.beginPath();X.arc(-1.3,1.7,.8,0,6.3);X.fill();
 if(Math.sin(T_*6+e.ph)>.2){X.fillStyle='#fff';X.beginPath();X.arc(18,-1,1.4,0,6.3);X.fill();addGlow(18,-1,6,'255,255,255',.5)}
 if(e.hp<2&&Math.random()<.15)burst(e.x+R(-10,10)*s,e.y,2,'#ffe0a0',160,1.2);
 X.globalCompositeOperation='source-over';X.restore();
}
function drawEntity(e){
 /* with WebGL the per-pixel lights already brighten creatures, so the baked 2D lighting is halved to avoid double lighting */
 let vis=lightAt(e.x,e.y)*(gl?.55:1);if(e.side==='far'&&e.type!=='drone')vis*=1-.4*(NIGHTS[Math.min(G.night,5)-1].fog||0);
 const a=e.alpha===undefined?1:e.alpha;
 /* soft cast shadow on the rock, offset away from the key light (upper left). A pre-rendered sprite:
    canvas shadowBlur on every creature stroke cost ~70 ms/frame on the M1, so it is not used. */
 if(gl&&QL().shadow&&e.type!=='ghost'&&!e.dead){const dr=e.type==='drone',r=(dr?46:36)*e.s*(e.big||1),off=(dr?22:9)*e.s*(e.big||1);
  X.globalAlpha=(dr?.45:.7)*a;X.drawImage(SHBLOB,e.x+off*.9-r,e.y+off*1.2-r*.75,r*2,r*1.5);X.globalAlpha=1}
 if(e.type==='drone')drawDrone(e,vis,a);
 else if(e.type==='ghost'){const f=.5+.5*Math.sin(T_*23+e.ph);X.save();X.translate(1.6,0);drawAlien(e,vis*.4,0,a*.25*f);X.translate(-3.2,0);drawAlien(e,vis*.4,0,a*.25);X.translate(1.6,0);drawAlien(e,vis*.6,0,a*.4*f);X.restore()}
 else drawAlien(e,vis,0,a*(e.flee?.5:1));
}
function drawCorpse(c){const e={x:c.x,y:c.y,s:c.s,big:c.big,type:c.type,p:c.type==='leap'?1:0,ph:c.ph,att:false,veins:c.veins,dead:true,hp:2},a=clamp(c.life/1.2,0,1)*.8;if(c.type==='drone')drawDrone(e,.1,a);else drawAlien(e,.1,c.rot,a)}
function drawChorus(){
 const c=G.chorus;if(!c)return;const gs=.35+.65*c.g,topY=1500-c.g*1000,t=T_;
 X.save();X.globalCompositeOperation='lighter';addGlow(1700,topY+200,900*gs+260,'190,90,255',.26);X.globalCompositeOperation='source-over';
 const tend=[];
 for(let i=0;i<13;i++){const bx=1700+(i-6)*90,h=(1560-topY)*(.55+.45*(1-Math.abs(i-6)/6))+120*gs,pts=[];
  for(let k=0;k<=16;k++){const u=k/16;pts.push([bx+(i-6)*u*u*60*gs+Math.sin(t*.8+i*1.3+u*4)*30*u*gs+Math.sin(t*1.9+i)*8*u,1580-u*h])}tend.push(pts)}
 X.fillStyle='rgba(140,60,200,.1)';
 for(let i=0;i<tend.length-1;i++){const a=tend[i],b=tend[i+1];X.beginPath();X.moveTo(a[0][0],a[0][1]);for(let k=0;k<=10;k++)X.lineTo(a[k][0],a[k][1]);for(let k=10;k>=0;k--)X.lineTo(b[k][0],b[k][1]);X.closePath();X.fill()}
 X.lineCap='round';
 tend.forEach((pts,i)=>{const w0=(44+(i*37)%26)*gs;
  for(let k=0;k<16;k++){X.strokeStyle='#05050b';X.lineWidth=w0*(1-k/17);X.beginPath();X.moveTo(pts[k][0],pts[k][1]);X.lineTo(pts[k+1][0],pts[k+1][1]);X.stroke()}
  X.strokeStyle='rgba(190,120,255,'+(.22+G.flash*.4)+')';X.lineWidth=1.6;X.beginPath();for(let k=0;k<=16;k++){const off=w0*(1-k/17)*.45;k?X.lineTo(pts[k][0]-off,pts[k][1]):X.moveTo(pts[k][0]-off,pts[k][1])}X.stroke();
  X.strokeStyle='rgba(190,120,255,.12)';X.lineWidth=1;X.beginPath();for(let k=1;k<16;k+=2){const w=w0*(1-k/17)*.45;X.moveTo(pts[k][0]-w,pts[k][1]);X.lineTo(pts[k][0]+w,pts[k][1]+3)}X.stroke()});
 X.globalCompositeOperation='lighter';
 tend.forEach((pts,i)=>{for(let k=2;k<16;k+=2){const pu=Math.sin(t*3-k*.7+i)*.5+.5;X.fillStyle='rgba(255,110,230,'+(.15+.5*pu)+')';X.beginPath();X.arc(pts[k][0],pts[k][1],(3+3*pu)*gs,0,6.3);X.fill()}});
 X.globalCompositeOperation='source-over';
 const cx=1700,cy=topY+120*gs;
 X.fillStyle='#04040a';X.beginPath();X.ellipse(cx,cy,540*gs,240*gs,0,0,6.3);X.fill();
 for(let i=0;i<9;i++){X.beginPath();X.arc(cx+(i-4)*110*gs,cy-150*gs-Math.abs(Math.sin(i*1.9))*60*gs,(70+(i*23)%40)*gs,0,6.3);X.fill()}
 X.strokeStyle='rgba(200,130,255,'+(.3+G.flash*.4)+')';X.lineWidth=2;X.beginPath();X.ellipse(cx,cy,540*gs,240*gs,0,Math.PI*1.05,Math.PI*1.95);X.stroke();
 X.globalCompositeOperation='lighter';
 for(const n of c.nodes){if(n.dead)continue;const x=cx+n.dx*gs,y=topY+n.dy*gs;X.strokeStyle='rgba(255,90,220,'+(.25+.2*Math.sin(t*2+n.ph))+')';X.lineWidth=2;
  X.beginPath();for(let k=0;k<6;k++){const a=k*1.05+n.ph;let px=x,py=y;X.moveTo(px,py);for(let j=0;j<5;j++){px+=Math.cos(a+Math.sin(j*1.7+k))*30*gs;py+=Math.sin(a+Math.sin(j*1.7+k))*30*gs;X.lineTo(px,py)}}X.stroke()}
 for(const ey of c.eyes){const bl=Math.sin(t*.9+ey.ph)>-.6;if(!bl)continue;eyeDot(cx+ey.dx*gs,topY+ey.dy*gs,ey.r*.5*gs+.5,'255,150,90',.7)}
 X.globalCompositeOperation='source-over';
 for(const n of c.nodes){const x=cx+n.dx*gs,y=topY+n.dy*gs,r=44*gs;
  if(n.dead){X.fillStyle='#0b0710';X.beginPath();X.arc(x,y,r*.85,0,6.3);X.fill();X.globalCompositeOperation='lighter';addGlow(x,y,r,'255,120,60',.1+.08*Math.sin(t*3+n.ph));X.globalCompositeOperation='source-over';continue}
  const so=Math.sin(t*.7+n.ph),op=clamp((so+.35)*3,0,1);
  X.fillStyle='#08040c';X.beginPath();X.arc(x,y,r*1.28,0,6.3);X.fill();X.strokeStyle='rgba(200,130,255,.35)';X.lineWidth=2;X.stroke();
  const sg=X.createRadialGradient(x,y,r*.2,x,y,r);sg.addColorStop(0,'#3a0c2c');sg.addColorStop(1,'#0c0412');X.fillStyle=sg;X.beginPath();X.arc(x,y,r,0,6.3);X.fill();
  X.strokeStyle='rgba(255,60,120,.4)';X.lineWidth=1;X.beginPath();for(let k=0;k<12;k++){const a=k*.52+n.ph;let px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;X.moveTo(px,py);for(let j=0;j<3;j++){px-=Math.cos(a+Math.sin(j*3+k))*r*.17;py-=Math.sin(a+Math.sin(j*3+k))*r*.17;X.lineTo(px,py)}}X.stroke();
  X.globalCompositeOperation='lighter';
  const ig=X.createRadialGradient(x,y,0,x,y,r*.62);ig.addColorStop(0,'rgba(255,240,200,'+(.95+(n.flash||0))+')');ig.addColorStop(.35,'rgba(255,110,230,.95)');ig.addColorStop(.8,'rgba(255,150,70,.7)');ig.addColorStop(1,'rgba(255,150,70,0)');
  X.fillStyle=ig;X.beginPath();X.arc(x,y,r*.62,0,6.3);X.fill();addGlow(x,y,r*2.6,'255,80,210',.35*op+(n.flash||0));
  X.globalCompositeOperation='source-over';
  X.fillStyle='#000';X.beginPath();X.ellipse(x,y,r*.1*(1+.5*Math.sin(t*2+n.ph)),r*.5,0,0,6.3);X.fill();
  X.fillStyle='rgba(255,255,255,.75)';X.beginPath();X.arc(x-r*.25,y-r*.25,r*.08,0,6.3);X.fill();
  if(op<1){const cov=(1-op)*r*1.05;X.fillStyle='#0a0510';X.beginPath();X.rect(x-r*1.1,y-r*1.1,r*2.2,cov);X.rect(x-r*1.1,y+r*1.1-cov,r*2.2,cov);X.fill();
   X.strokeStyle='rgba(200,130,255,.5)';X.lineWidth=2;X.beginPath();X.moveTo(x-r,y-r*1.1+cov);X.quadraticCurveTo(x,y-r*1.1+cov+r*.25,x+r,y-r*1.1+cov);X.stroke()}
  X.fillStyle='rgba(255,255,255,.7)';for(let k=0;k<n.hp;k++)X.fillRect(x-14+k*8,y+r*1.4,6,4);
  n.flash=Math.max(0,(n.flash||0)-.02);
 }
 X.restore();
}
