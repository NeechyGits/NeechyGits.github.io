'use strict';
/* ============ procedural pre-render: sky, planet, mountains, walls, textures ============ */
const SKY=mk(4000,760),M1=mk(4000,700),M2=mk(4000,700),M3=mk(4000,700),T=mk(WW,WH),VEIN=mk(WW,900),CLOUD=mk(4000,440);
const FOGT=mk(1024,512),GLASS=mk(1024,576),WFT=mk(64,256),AURA=mk(4,256),AURB=mk(4,256),MOON=mk(90,90);
const SPLAT=[],PLANETS={};
let FOGP=null,FOGBP=null,FINEP=null,RIMPATH=null,WFP=null,RIM=[],M1H=[],M2H=[],M3H=[],SHIP=null,FLORA=[],BULBS3=[],DECKL=[];
function rimAt(x){const i=clamp(x/16,0,RIM.length-1.001),a=Math.floor(i),k=i-a;return lerp(RIM[a][1],RIM[a+1][1],k)}
function img(lw,lh,fn){const c=mk(lw,lh),g=c.getContext('2d'),id=g.createImageData(lw,lh),d=id.data;for(let y=0;y<lh;y++)for(let x=0;x<lw;x++)fn(x,y,d,(y*lw+x)*4);g.putImageData(id,0,0);return c}

function genSky(){
 const g=SKY.getContext('2d'),n1=makeNoise(3),n2=makeNoise(8),Hh=760;
 const lo=img(1000,190,(x,y,d,i)=>{const X0=x*4,Y0=y*4;
  const band=Math.exp(-Math.pow((Y0-(80+X0*.1))/170,2));
  const f=fbm(n1,X0*.0016,Y0*.0035,5),f2=fbm(n2,X0*.0009+7,Y0*.002,4);
  let a=Math.pow(clamp(f*1.3-.38,0,1),2)*(.3+band*1.1);
  const dust=clamp((fbm(n2,X0*.004,Y0*.009,4)-.5)*3,0,1);a*=1-dust*.85;
  d[i]=lerp(80,30,f2)+band*40;d[i+1]=lerp(30,120,f2)+band*10;d[i+2]=lerp(150,160,f2)+band*30;d[i+3]=clamp(a*255*(1-Y0/Hh*.55),0,255)});
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(lo,0,0,4000,Hh);
 const r=rng(77);
 for(let i=0;i<3200;i++){const x=r()*4000,y=r()*700,band=Math.exp(-Math.pow((y-(80+x*.1))/170,2));if(r()>.35+band*.65)continue;
  const b=Math.pow(r(),3),col=r()<.15?'255,215,170':r()<.3?'170,200,255':'235,240,255';
  g.fillStyle='rgba('+col+','+(.25+b*.75)+')';const z=b>.7?2:1;g.fillRect(x,y,z,z);
  if(b>.88){const gg=g.createRadialGradient(x,y,0,x,y,9);gg.addColorStop(0,'rgba('+col+',.5)');gg.addColorStop(1,'rgba('+col+',0)');g.fillStyle=gg;g.fillRect(x-9,y-9,18,18);
   g.strokeStyle='rgba('+col+',.35)';g.lineWidth=.6;g.beginPath();g.moveTo(x-12,y);g.lineTo(x+12,y);g.moveTo(x,y-12);g.lineTo(x,y+12);g.stroke()}}
 /* moon */
 const mg=MOON.getContext('2d'),mn=makeNoise(14);
 const mi=img(90,90,(x,y,d,i)=>{const nx=(x-45)/32,ny=(y-45)/32,r2=nx*nx+ny*ny;if(r2>1){d[i+3]=0;return}const nz=Math.sqrt(1-r2),lam=clamp(nx*-.5+ny*-.3+nz*.8,0,1);
  const c=fbm(mn,nx*3+9,ny*3,4),cr=clamp((.55-c)*4,0,1);const v=(.12+lam*.95)*(.75+c*.4-cr*.25);d[i]=205*v;d[i+1]=212*v;d[i+2]=230*v;d[i+3]=255*clamp((1-Math.sqrt(r2))*32,0,1)});
 mg.drawImage(mi,0,0);
}
function drawRing(g,cx,cy,pr,back){const rn=makeNoise(9);g.save();g.translate(cx,cy);g.rotate(-.28);
 for(let i=0;i<80;i++){const rr=pr*(1.3+i*.0105);let den=clamp(fbm(rn,i*.21,.5,3)*1.7-.45,0,1);if(i>40&&i<46)den*=.08;if(den<.02)continue;
  g.strokeStyle='rgba(228,214,255,'+(den*.42)+')';g.lineWidth=1.3;g.beginPath();g.ellipse(0,0,rr,rr*.2,0,back?Math.PI:0,back?Math.PI*2:Math.PI);g.stroke()}
 g.restore()}
function genPlanet(col){
 if(PLANETS[col])return PLANETS[col];
 const c=mk(760,420),g=c.getContext('2d'),cx=380,cy=210,pr=150,n=makeNoise(5),C=hex(col);
 drawRing(g,cx,cy,pr,true);
 const body=img(300,300,(x,y,d,i)=>{const nx=(x-150+.5)/pr,ny=(y-150+.5)/pr,r2=nx*nx+ny*ny;if(r2>1){d[i+3]=0;return}
  const nz=Math.sqrt(1-r2);let lam=nx*-.62+ny*-.42+nz*.66;lam=sstep(-.12,.9,lam);
  const b=.5+.5*Math.sin((ny*9+(fbm(n,nx*3+5,ny*12,4)-.5)*1.6)*3.1);
  const spot=sstep(.13,0,Math.hypot((nx-.22)*1.6,ny-.2));
  let rr=lerp(C[0]*.35,Math.min(255,C[0]*1.25+40),b),gg=lerp(C[1]*.35,Math.min(255,C[1]*1.2+40),b),bb=lerp(C[2]*.35,Math.min(255,C[2]*1.15+40),b);
  rr=lerp(rr,255,spot*.4);gg=lerp(gg,200,spot*.3);
  let sh=.035+lam*1.05;if(Math.abs(ny-(nx*-.288+.11))<.032)sh*=.3;
  const rim=Math.pow(1-nz,2.4)*(.25+lam);
  d[i]=clamp(rr*sh+rim*130,0,255);d[i+1]=clamp(gg*sh+rim*160,0,255);d[i+2]=clamp(bb*sh+rim*255,0,255);d[i+3]=255*clamp((1-Math.sqrt(r2))*pr,0,1)});
 g.drawImage(body,cx-150,cy-150);
 drawRing(g,cx,cy,pr,false);
 PLANETS[col]=c;return c;
}
function genClouds(){
 const g=CLOUD.getContext('2d'),n=makeNoise(21),W=4000;
 const lo=img(1000,110,(x,y,d,i)=>{const X0=x*4,Y0=y*4,u=X0/W,env=Math.sin(Y0/440*Math.PI);
  const f=fbm(n,X0*.0021,Y0*.0065,5)*(1-u)+fbm(n,(X0-W)*.0021,Y0*.0065,5)*u;
  const f2=fbm(n,X0*.0021,(Y0+14)*.0065,5)*(1-u)+fbm(n,(X0-W)*.0021,(Y0+14)*.0065,5)*u;
  const a=clamp((f-.47)*3.4,0,1)*env,rim=clamp((f2-f)*9,0,1);
  d[i]=16+rim*90;d[i+1]=20+rim*100;d[i+2]=34+rim*120;d[i+3]=a*230});
 g.imageSmoothingQuality='high';g.drawImage(lo,0,0,W,440);
}
function genRidge(c,base,amp,seed,fr,c1,c2,haze,light){
 const g=c.getContext('2d'),n=makeNoise(seed),W=c.width,Hh=c.height,hs=[];
 for(let x=0;x<=W;x+=4){const f=fbm(n,x*fr,.37,6),r=1-Math.abs(2*f-1);hs.push(base-amp*Math.pow(r,1.6)-amp*.25*fbm(n,x*fr*4,3.1,3))}
 g.beginPath();g.moveTo(0,Hh);hs.forEach((y,i)=>g.lineTo(i*4,y));g.lineTo(W,Hh);g.closePath();
 const gr=g.createLinearGradient(0,base-amp,0,Hh);gr.addColorStop(0,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.fill();
 g.save();g.clip();
 /* slope light smoothed across neighbouring columns (unsmoothed per-column strips read as vertical banding) */
 const LT0=hs.map((y,i)=>i>0&&i<hs.length-1?clamp(-(hs[i+1]-hs[i-1])/8*1.3,0,1):0),LTS=LT0.map((v,i)=>{let s=0,w=0;for(let k=-6;k<=6;k++){const j=i+k;if(j<0||j>=LT0.length)continue;const q=1-Math.abs(k)/7;s+=LT0[j]*q;w+=q}return s/w});
 for(let i=1;i<hs.length-1;i++){const lt=LTS[i];if(lt<.03)continue;const x=i*4,y=hs[i],len=30+lt*140;
  const lg=g.createLinearGradient(0,y,0,y+len);lg.addColorStop(0,'rgba('+light+','+(lt*.2)+')');lg.addColorStop(1,'rgba('+light+',0)');g.fillStyle=lg;g.fillRect(x,y-1,4,len)}
 /* rock surface detail */
 if(RTEX){g.globalCompositeOperation='overlay';g.globalAlpha=.55;g.drawImage(RTEX,0,0,W,Hh);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
 const hz=g.createLinearGradient(0,base-amp*.3,0,base+140);hz.addColorStop(0,'rgba('+haze+',0)');hz.addColorStop(1,'rgba('+haze+',.6)');g.fillStyle=hz;g.fillRect(0,base-amp,W,Hh);
 g.restore();
 g.strokeStyle='rgba('+light+',.18)';g.lineWidth=1.2;g.beginPath();hs.forEach((y,i)=>i?g.lineTo(i*4,y):g.moveTo(0,y));g.stroke();
 return hs;
}
let RTEX=null;
function genMountains(){
 {const n=makeNoise(77),n2=makeNoise(78);RTEX=img(1000,175,(x,y,d,i)=>{const r=1-Math.abs(2*fbm(n,x*.02,y*.05,4)-1),v=clamp(.5+(r-.5)*.5+(fbm(n2,x*.09,y*.12,2)-.5)*.35,0,1)*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255})}
 M1H=genRidge(M1,260,220,3,.0011,'#18254a','#0e1834','40,60,105','175,198,240');
 M2H=genRidge(M2,270,140,5,.0017,'#0e1730','#080e1e','25,42,75','140,172,225');
 M3H=genRidge(M3,280,80,9,.0029,'#0a101e','#05080f','16,26,48','120,152,205');
 /* crashed colony ship on M2 */
 const g=M2.getContext('2d'),sx=2500,sy=M2H[625]+22;
 g.save();g.translate(sx,sy);g.rotate(-.14);
 g.fillStyle='#070b17';g.beginPath();g.moveTo(-230,0);g.lineTo(-190,-34);g.lineTo(120,-46);g.lineTo(212,-30);g.lineTo(242,-8);g.lineTo(182,10);g.lineTo(-200,14);g.closePath();g.fill();
 g.strokeStyle='rgba(150,180,232,.28)';g.lineWidth=1.3;g.beginPath();g.moveTo(-190,-34);g.lineTo(120,-46);g.lineTo(212,-30);g.stroke();
 g.fillStyle='#070b17';g.beginPath();g.moveTo(100,-46);g.lineTo(152,-112);g.lineTo(172,-106);g.lineTo(162,-42);g.fill();
 g.strokeStyle='#070b17';g.lineWidth=3;for(let i=0;i<7;i++){g.beginPath();g.moveTo(-226+i*13,-20);g.quadraticCurveTo(-246+i*13,-52,-238+i*14,-74-i*3);g.stroke()}
 g.fillStyle='rgba(255,190,120,.12)';for(let i=0;i<16;i++)g.fillRect(-150+i*18,-28,6,3);
 g.strokeStyle='rgba(150,180,232,.1)';g.lineWidth=1;for(let i=0;i<6;i++){g.beginPath();g.moveTo(-160+i*55,-40);g.lineTo(-158+i*55,8);g.stroke()}
 g.restore();
 SHIP={x:sx,y:sy,rot:-.14,lights:[[-100,-22],[0,-32],[90,-38],[160,-104],[208,-22],[-210,-8]]};
 /* road, flora on M3 */
 const g3=M3.getContext('2d'),r=rng(31);
 g3.strokeStyle='rgba(255,190,120,.07)';g3.lineWidth=2;g3.beginPath();for(let x=900;x<3700;x+=8){const y=M3H[x/4|0]+16;x===900?g3.moveTo(x,y):g3.lineTo(x,y)}g3.stroke();
 for(let i=0;i<150;i++){const x=r()*4000,y=M3H[x/4|0]+2,h=12+r()*44,bend=(r()-.5)*10;
  g3.strokeStyle='#05080f';g3.lineWidth=1.6;g3.beginPath();g3.moveTo(x,y);g3.quadraticCurveTo(x+bend,y-h*.5,x+bend*.6,y-h);g3.stroke();
  const br=1.5+r()*2.6;g3.fillStyle='#070b14';g3.beginPath();g3.arc(x+bend*.6,y-h,br,0,6.3);g3.fill();BULBS3.push({x:x+bend*.6,y:y-h,r:br,ph:r()*6.3})}
}
function genWall(){
 const g=T.getContext('2d'),r=rng(11),n=makeNoise(41),n2=makeNoise(42),n3=makeNoise(43);
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,WW,WH);FLORA=[];DECKL=[];
 RIM=[];for(let x=0;x<=WW+16;x+=16)RIM.push([x,640+Math.sin(x*.0035)*22+(fbm(n,x*.01,1.3,3)-.5)*46]);
 const hgt=(x,y)=>fbm(n,x*.0055,y*.0016,5)*.7+fbm(n2,x*.022,y*.013,3)*.3;
 /* Cliff material, computed in linear light: height field with strata ledges, raking key light with
    soft cast self-shadow, cavity AO, sky fill, abyss bounce and a wet specular term; encoded to sRGB. */
 const WS=QL().wall,LW=800*WS,LH=240*WS,st=4/WS,HF=new Float32Array(LW*LH),WET=new Float32Array(LW*LH),MIN=new Float32Array(LW*LH),BND=new Float32Array(LW*LH);
 for(let y=0;y<LH;y++)for(let x=0;x<LW;x++){const wx=x*st,wy=620+y*st,i=y*LW+x;
  const warp=(fbm(n,wx*.0022,wy*.004+7,3)-.5)*300+(n3(wx*.018,wy*.02)-.5)*26,sp=((wy+warp)/58)%1,lk=sstep(.42,.72,fbm(n3,wx*.0045,wy*.009+2,2)),ledge=(-sstep(.84,1,sp)*.04+sp*.008)*lk;
  HF[i]=hgt(wx,wy)+(fbm(n3,wx*.09,wy*.07,2)-.5)*.045+ledge;
  WET[i]=sstep(.6,.78,n2(wx*.045,wy*.0016+3))*sstep(700,900,wy);MIN[i]=fbm(n2,wx*.004,wy*.011,3);
  const hb=Math.sin(Math.floor((wy+warp)/58)*12.9898)*43758.5453;BND[i]=.9+.2*(hb-Math.floor(hb))*lk}
 const blur=new Float32Array(LW*LH),tmp=new Float32Array(LW*LH),R6=6*WS;
 for(let y=0;y<LH;y++){let s=0;for(let x=-R6;x<=R6;x++)s+=HF[y*LW+clamp(x,0,LW-1)];for(let x=0;x<LW;x++){tmp[y*LW+x]=s/(2*R6+1);s+=HF[y*LW+Math.min(LW-1,x+R6+1)]-HF[y*LW+Math.max(0,x-R6)]}}
 for(let x=0;x<LW;x++){let s=0;for(let y=-R6;y<=R6;y++)s+=tmp[clamp(y,0,LH-1)*LW+x];for(let y=0;y<LH;y++){blur[y*LW+x]=s/(2*R6+1);s+=tmp[Math.min(LH-1,y+R6+1)*LW+x]-tmp[Math.max(0,y-R6)*LW+x]}}
 const HS=72,Lx=-.62,Ly=-.48,Lz=.46,ll=Math.hypot(Lx,Ly,Lz),lx=Lx/ll,ly=Ly/ll,lz=Lz/ll,lxy=Math.hypot(lx,ly),tanE=lz/lxy,hx2=(lx+0)/Math.hypot(lx,ly,lz+1),hy2=ly/Math.hypot(lx,ly,lz+1),hz2=(lz+1)/Math.hypot(lx,ly,lz+1);
 const enc=v=>{v=clamp(v,0,1);return 255*(v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055)};
 const lo=mk(LW,LH),lg=lo.getContext('2d'),id=lg.createImageData(LW,LH),d=id.data;
 for(let y=0;y<LH;y++)for(let x=0;x<LW;x++){const i=y*LW+x,wy=620+y*st,h0=HF[i];
  const nx0=(HF[y*LW+Math.max(0,x-1)]-HF[y*LW+Math.min(LW-1,x+1)])*HS/(2*st),ny0=(HF[Math.max(0,y-1)*LW+x]-HF[Math.min(LH-1,y+1)*LW+x])*HS/(2*st);
  const il=1/Math.hypot(nx0,ny0,1),nx=nx0*il,ny=ny0*il,nz=il;
  /* soft shadow: march toward the light across the height field */
  let occ=0;const H0=h0*HS;for(let k=1;k<=18;k++){const dd=k*2.2*st,sx=Math.round(x+lx/lxy*dd/st),sy=Math.round(y+ly/lxy*dd/st);if(sx<0||sy<0||sx>=LW||sy>=LH)break;
   const diff=HF[sy*LW+sx]*HS-(H0+dd*tanE);if(diff>occ)occ=diff}
  const shadow=1-sstep(0,7,occ),ndl=Math.max(0,nx*lx+ny*ly+nz*lz);
  const cav=clamp((h0-blur[i])*9+.55,0,1),ao=.35+.65*cav;
  const depth=1-sstep(820,1540,wy)*.95,top=sstep(730,640,wy),wet=WET[i];
  const m=MIN[i],band=BND[i];
  let ar=lerp(.040,.075,m)*band,ag=lerp(.045,.066,m)*band,ab=lerp(.056,.058,m)*band;const wd=1-wet*.4;ar*=wd;ag*=wd;ab*=wd;
  const key=ndl*shadow*1.15,sky=(.055+.06*Math.max(0,-ny))*ao,bnc=Math.max(0,ny)*.05*sstep(900,1500,wy);
  const ndh=Math.max(0,nx*hx2+ny*hy2+nz*hz2),spec=Math.pow(ndh,32)*(.008+wet*.16)*shadow;
  const K=1.05*depth,rr=(ar*(key*.62+sky*.55+bnc*.8)*K+spec*.62*depth+top*.004),gg=(ag*(key*.66+sky*.66+bnc*.35)*K+spec*.68*depth+top*.005),bb=(ab*(key*.92+sky*1.0+bnc*1.0)*K+spec*.95*depth+top*.008);
  const o=i*4;d[o]=enc(rr);d[o+1]=enc(gg);d[o+2]=enc(bb);d[o+3]=255}
 lg.putImageData(id,0,0);
 g.save();g.beginPath();g.moveTo(0,WH);RIM.forEach(p=>g.lineTo(p[0],p[1]));g.lineTo(WW,WH);g.closePath();g.clip();
 g.fillStyle='#010203';g.fillRect(0,560,WW,1240);g.imageSmoothingQuality='high';g.drawImage(lo,0,620,WW,960);
 /* one-world-pixel rock grain so the cliff stays crisp under the 2.8x scope */
 {const gn=makeNoise(44),GT=img(256,256,(x,y,dd,i)=>{const v=clamp(.5+(fbm(gn,x*.16,y*.16,3)-.5)*.9+(gn(x*.7,y*.7)-.5)*.25,0,1)*255;dd[i]=dd[i+1]=dd[i+2]=v;dd[i+3]=255});
  g.save();g.globalCompositeOperation='overlay';g.globalAlpha=.22;g.fillStyle=g.createPattern(GT,'repeat');g.fillRect(0,620,WW,960);g.restore()}
 /* water staining (dark) with a few faint wet highlights */
 for(let i=0;i<300;i++){const x=r()*WW,y0=660+r()*720,len=30+r()*260,dark=r()<.8;g.strokeStyle=dark?'rgba(0,0,0,'+(.06+r()*.14)+')':'rgba(140,160,200,'+(.01+r()*.03)+')';g.lineWidth=1+r()*2.5;g.beginPath();g.moveTo(x,y0);g.lineTo(x+(r()-.5)*12,y0+len);g.stroke()}
 g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=1.4;for(let i=0;i<60;i++){let x=r()*WW,y=680+r()*600;g.beginPath();g.moveTo(x,y);for(let k=0;k<10;k++){x+=(r()-.5)*16;y+=8+r()*14;g.lineTo(x,y)}g.stroke()}
 for(let i=0;i<70;i++){const x=r()*WW,y=690+r()*620,w=40+r()*150;g.fillStyle='rgba(150,175,215,'+(.012+r()*.025)+')';g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y+r()*8-4);g.lineTo(x+w*.8,y+7);g.lineTo(x+4,y+10);g.closePath();g.fill()}
 const fd=g.createLinearGradient(0,1300,0,1580);fd.addColorStop(0,'rgba(1,2,4,0)');fd.addColorStop(1,'rgba(1,2,4,1)');g.fillStyle=fd;g.fillRect(0,1300,WW,500);
 g.restore();
 /* clip path for scope micro-detail, and the sub-pixel rock detail tile itself */
 if(typeof Path2D!=='undefined'){RIMPATH=new Path2D();RIMPATH.moveTo(0,1600);RIM.forEach(p=>RIMPATH.lineTo(p[0],p[1]+3));RIMPATH.lineTo(WW,1600);RIMPATH.closePath()}
 if(!FINEP){const fn=makeNoise(45),fr=rng(46),FT=img(384,384,(x,y,dd,i)=>{const v=clamp(.5+(fbm(fn,x*.11,y*.11,4)-.5)*1.1+(fn(x*.9,y*.9)-.5)*.35,0,1)*255;dd[i]=dd[i+1]=dd[i+2]=v;dd[i+3]=255});
  const fg=FT.getContext('2d');fg.strokeStyle='rgba(0,0,0,.55)';fg.lineWidth=.8;for(let i=0;i<26;i++){let x=fr()*384,y=fr()*384;fg.beginPath();fg.moveTo(x,y);for(let k=0;k<6;k++){x+=(fr()-.5)*18;y+=(fr()-.3)*14;fg.lineTo(x,y)}fg.stroke()}
  FINEP=X.createPattern(FT,'repeat')}
 g.strokeStyle='rgba(150,188,245,.22)';g.lineWidth=2;g.beginPath();RIM.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
 /* rim spires + alien flora */
 for(let i=0;i<RIM.length;i+=2){const p=RIM[i];if(r()<.55){const h=10+r()*36;g.fillStyle='#04070d';g.beginPath();g.moveTo(p[0]-4,p[1]+3);g.lineTo(p[0]+r()*6-3,p[1]-h);g.lineTo(p[0]+5,p[1]+3);g.fill()}
  if(r()<.35&&Math.abs(p[0]-FAR.x)>110){const h=14+r()*40,bx=p[0]+(r()-.5)*8;g.strokeStyle='#04070d';g.lineWidth=1.8;g.beginPath();g.moveTo(p[0],p[1]+2);g.quadraticCurveTo(p[0]+(bx-p[0])*2,p[1]-h*.5,bx,p[1]-h);g.stroke();
   const br=1.6+r()*2.8;g.fillStyle='#060a12';g.beginPath();g.arc(bx,p[1]-h,br,0,6.3);g.fill();FLORA.push({x:bx,y:p[1]-h,r:br,ph:r()*6.3})}}
 /* broken bridge */
 const bx=600,by=rimAt(600)+6;g.strokeStyle='#04070d';g.lineWidth=5;g.beginPath();g.moveTo(bx,by);g.lineTo(bx+240,by+20);g.moveTo(bx,by+26);g.lineTo(bx+205,by+46);g.stroke();
 g.lineWidth=2.4;g.beginPath();for(let k=0;k<8;k++){const x0=bx+k*27;g.moveTo(x0,by+k*1.8);g.lineTo(x0+14,by+26+k*2.4);g.lineTo(x0+27,by+(k+1)*1.8)}g.stroke();
 g.strokeStyle='rgba(150,188,245,.25)';g.lineWidth=1;g.beginPath();g.moveTo(bx,by-1.5);g.lineTo(bx+240,by+18.5);g.stroke();
 g.strokeStyle='rgba(10,14,22,.9)';g.lineWidth=1;for(let k=0;k<5;k++){const x0=bx+190+k*10;g.beginPath();g.moveTo(x0,by+40);g.quadraticCurveTo(x0+8,by+100+k*20,x0-4,by+120+k*40);g.stroke()}
 /* near wall seen from above */
 const ng=g.createLinearGradient(0,1440,0,1800);ng.addColorStop(0,'rgba(2,3,6,0)');ng.addColorStop(.3,'rgba(4,6,11,.97)');ng.addColorStop(1,'#03050a');g.fillStyle=ng;g.fillRect(0,1440,WW,360);
 const lo2=img(800,90,(x,y,d,i)=>{const wx=x*4,wy=1440+y*4,h0=hgt(wx+900,wy*1.3),hx=hgt(wx+903,wy*1.3),hy=hgt(wx+900,wy*1.3+3);
  let nx=(h0-hx)*20,ny=(h0-hy)*20;const lam=clamp(.6+nx*.3-ny*.6,0,1),dep=sstep(1480,1800,wy);const b=(.15+lam*.7)*dep*1.3;
  d[i]=(20+24*h0)*b;d[i+1]=(26+28*h0)*b;d[i+2]=(38+40*h0)*b;d[i+3]=255*sstep(1450,1560,wy)});
 g.globalAlpha=.85;g.drawImage(lo2,0,1440,WW,360);g.globalAlpha=1;
 for(let i=0;i<220;i++){const x2=r()*WW;g.strokeStyle='rgba(120,150,200,'+(.02+r()*.045)+')';g.lineWidth=1+r()*2;g.beginPath();g.moveTo(1600+(x2-1600)*.25,1540);g.lineTo(x2,1800);g.stroke()}
 const rock=(pts)=>{g.save();g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle='#030409';g.fill();g.clip();g.globalAlpha=.7;g.drawImage(lo,0,80*WS,800*WS,160*WS,pts[0][0]<1600?0:WW-640,1480,640,330);g.globalAlpha=1;
  const sh=g.createLinearGradient(0,1500,0,1800);sh.addColorStop(0,'rgba(3,4,9,.2)');sh.addColorStop(1,'rgba(3,4,9,.85)');g.fillStyle=sh;g.fillRect(0,1480,WW,330);g.restore();
  g.strokeStyle='rgba(150,188,245,.16)';g.lineWidth=2;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);g.lineTo(pts[1][0],pts[1][1]);g.lineTo(pts[2][0],pts[2][1]);g.stroke()};
 rock([[0,1500],[520,1640],[420,1730],[300,1800],[0,1800]]);
 rock([[WW,1500],[WW-520,1640],[WW-420,1730],[WW-300,1800],[WW,1800]]);
 /* Aster deck: grating, rails, hazard stripes */
 g.fillStyle='#0b101a';g.fillRect(1360,1766,480,40);
 g.strokeStyle='rgba(120,150,200,.12)';g.lineWidth=1;for(let x=1364;x<1840;x+=7){g.beginPath();g.moveTo(x,1768);g.lineTo(x,1806);g.stroke()}
 for(let x=1360;x<1840;x+=24){g.fillStyle='rgba(255,190,60,.35)';g.beginPath();g.moveTo(x,1766);g.lineTo(x+12,1766);g.lineTo(x+6,1772);g.lineTo(x-6,1772);g.fill()}
 g.strokeStyle='#05080d';g.lineWidth=4;g.beginPath();for(let x=1380;x<=1820;x+=55){g.moveTo(x,1766);g.lineTo(x,1732)}g.moveTo(1370,1732);g.lineTo(1830,1732);g.stroke();
 g.strokeStyle='rgba(160,195,245,.3)';g.lineWidth=1.2;g.beginPath();g.moveTo(1370,1730.5);g.lineTo(1830,1730.5);g.stroke();
 for(let i=0;i<9;i++){const x=1390+i*52,y=1742+Math.sin(i*.9)*4;DECKL.push({x,y,ph:i})}
}
function genVeins(){
 const vg=VEIN.getContext('2d'),v=rng(99);vg.lineCap='round';
 const vein=(x,y,ang,len,w,dep)=>{if(dep>4||len<24)return;vg.lineWidth=w;vg.beginPath();vg.moveTo(x,y);let cx=x,cy=y,a=ang;const st=Math.floor(len/14);
  for(let i=0;i<st;i++){a+=(v()-.5)*.6;cx+=Math.cos(a)*14;cy+=Math.sin(a)*14;vg.lineTo(cx,cy);if(v()<.07)vein(cx,cy,a+(v()<.5?-1:1)*.7,len*.5,w*.7,dep+1)}vg.stroke()};
 for(let i=0;i<64;i++){const teal=v()<.6;vg.strokeStyle=teal?'rgba(90,255,225,.75)':'rgba(195,110,255,.75)';vg.shadowColor=teal?'rgba(90,255,225,.9)':'rgba(195,110,255,.9)';vg.shadowBlur=8;
  vein(v()*WW,480+v()*420,-Math.PI/2+(v()-.5)*1.3,160+v()*340,1.4+v()*2.2,0)}
 vg.shadowBlur=6;
 for(let i=0;i<46;i++){const cx=v()*WW,cy=150+v()*700,teal=v()<.5;for(let k=0;k<14;k++){const rr=1+v()*3.5;vg.fillStyle=teal?'rgba(120,255,230,.8)':'rgba(220,140,255,.8)';vg.shadowColor=vg.fillStyle;vg.beginPath();vg.arc(cx+(v()-.5)*40,cy+(v()-.5)*26,rr,0,6.3);vg.fill()}}
}
function genTextures(){
 const f2=rng(5),fg=FOGT.getContext('2d');
 for(let i=0;i<80;i++){const x=f2()*1024,y=f2()*512,rad=60+f2()*130,a=.05+f2()*.09;
  for(const dx of[-1024,0,1024])for(const dy of[-512,0,512]){const gg=fg.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,rad);gg.addColorStop(0,'rgba(170,200,232,'+a+')');gg.addColorStop(1,'rgba(170,200,232,0)');fg.fillStyle=gg;fg.fillRect(x+dx-rad,y+dy-rad,rad*2,rad*2)}}
 const gg=GLASS.getContext('2d'),r=rng(61);
 for(let i=0;i<70;i++){const x=r()*1024,y=r()*576,rad=30+r()*150,gr=gg.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(220,230,255,'+(.03+r()*.06)+')');gr.addColorStop(1,'rgba(220,230,255,0)');gg.fillStyle=gr;gg.fillRect(x-rad,y-rad,rad*2,rad*2)}
 for(let i=0;i<180;i++){const x=r()*1024,y=r()*576,a=r()*6.3,l=10+r()*90;gg.strokeStyle='rgba(235,240,255,'+(.05+r()*.18)+')';gg.lineWidth=.6;gg.beginPath();gg.moveTo(x,y);gg.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);gg.stroke()}
 for(let i=0;i<700;i++){gg.fillStyle='rgba(235,240,255,'+(.1+r()*.3)+')';gg.fillRect(r()*1024,r()*576,1,1)}
 for(let i=0;i<40;i++){const x=r()*1024,y=380+r()*150,l=20+r()*60;const lg=gg.createLinearGradient(0,y,0,y+l);lg.addColorStop(0,'rgba(220,230,255,.08)');lg.addColorStop(1,'rgba(220,230,255,0)');gg.fillStyle=lg;gg.fillRect(x,y,1.5,l)}
 const wg=WFT.getContext('2d'),w=rng(81);
 for(let i=0;i<80;i++){const x=w()*64,y=w()*256,l=20+w()*150,a=.15+w()*.5,lw=.8+w()*2.4;for(const dy of[-256,0]){const lg=wg.createLinearGradient(0,y+dy,0,y+dy+l);lg.addColorStop(0,'rgba(220,235,255,0)');lg.addColorStop(.5,'rgba(220,235,255,'+a+')');lg.addColorStop(1,'rgba(220,235,255,0)');wg.fillStyle=lg;wg.fillRect(x,y+dy,lw,l)}}
 const au=(c,stops)=>{const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);stops.forEach(s=>gr.addColorStop(s[0],s[1]));g.fillStyle=gr;g.fillRect(0,0,4,256)};
 au(AURA,[[0,'rgba(150,90,255,0)'],[.45,'rgba(120,120,255,.22)'],[.82,'rgba(90,255,200,.9)'],[.9,'rgba(180,255,225,1)'],[1,'rgba(90,255,200,0)']]);
 au(AURB,[[0,'rgba(255,80,160,0)'],[.45,'rgba(255,90,200,.25)'],[.82,'rgba(255,120,220,.85)'],[.9,'rgba(255,200,240,1)'],[1,'rgba(255,120,220,0)']]);
 for(let k=0;k<4;k++){const c=mk(160,160),g=c.getContext('2d'),s=rng(70+k);
  g.fillStyle='rgba(50,200,160,.42)';for(let i=0;i<9;i++){g.beginPath();g.arc(80+(s()-.5)*50,70+(s()-.5)*40,8+s()*20,0,6.3);g.fill()}
  for(let i=0;i<14;i++){g.beginPath();g.arc(80+(s()-.5)*130,70+(s()-.5)*110,1+s()*4,0,6.3);g.fill()}
  g.strokeStyle='rgba(50,200,160,.42)';g.lineCap='round';for(let i=0;i<5;i++){const x=60+s()*40,l=30+s()*55;g.lineWidth=2+s()*4;g.beginPath();g.moveTo(x,80);g.lineTo(x+(s()-.5)*6,80+l);g.stroke();g.beginPath();g.arc(x,80+l,g.lineWidth*.9,0,6.3);g.fill()}
  g.fillStyle='rgba(180,255,225,.3)';for(let i=0;i<5;i++){g.beginPath();g.arc(80+(s()-.5)*30,68+(s()-.5)*24,3+s()*8,0,6.3);g.fill()}
  SPLAT.push(c)}
}
function genAll(){
 genSky();genClouds();genMountains();genWall();genVeins();genTextures();
 for(const N of NIGHTS)genPlanet(N.theme[2]);
 FOGP=X.createPattern(FOGT,'repeat');
 {const fb=mk(1024,512),fg=fb.getContext('2d');fg.drawImage(FOGT,0,0);fg.globalCompositeOperation='destination-in';const m=fg.createLinearGradient(0,0,0,512);
  m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(.3,'rgba(0,0,0,1)');m.addColorStop(.7,'rgba(0,0,0,1)');m.addColorStop(1,'rgba(0,0,0,0)');fg.fillStyle=m;fg.fillRect(0,0,1024,512);
  /* darker, cooler scattering colour than the old pale fog */
  fg.globalCompositeOperation='source-atop';fg.fillStyle='rgba(96,112,140,.55)';fg.fillRect(0,0,1024,512);FOGBP=X.createPattern(fb,'repeat')}WFP=X.createPattern(WFT,'repeat');
}
