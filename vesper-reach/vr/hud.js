'use strict';
/* ============ crisp HUD overlay ============ */
function hbar(x,y,w,h,k,col){H.fillStyle='rgba(8,14,26,.75)';H.fillRect(x,y,w,h);H.fillStyle=col;H.fillRect(x,y,w*clamp(k,0,1),h);H.strokeStyle='rgba(150,190,240,.3)';H.lineWidth=1;H.strokeRect(x+.5,y+.5,w-1,h-1)}
function htxt(t,x,y,size,col,al,w,font){H.font=(w||600)+' '+size+'px '+(font||'"Chakra Petch",sans-serif');H.fillStyle=col;H.textAlign=al||'left';H.textBaseline='alphabetic';H.fillText(t,x,y)}
function drawHUD(){
 H.setTransform(HD,0,0,HD,0,0);H.clearRect(0,0,VW,VH);
 const st=G.state,s=scaleNow(),cx=VW/2,cy=VH/2,Rr=Math.min(VW,VH)*.46,sa=sstep(1.3,2.3,cam.zoom);
 if(st==='loading'||st==='title')return;
 const m=Math.max(14,VW*.015),fs=Math.max(11,Math.min(15,VH*.02)),N=NIGHTS[G.night-1];
 if(!gl&&sa>.01){H.globalAlpha=sa;H.fillStyle='#000';H.beginPath();H.rect(0,0,VW,VH);H.arc(cx,cy,Rr,0,6.3,true);H.fill('evenodd');H.globalAlpha=1}
 if(st!=='play'&&st!=='dawning'&&st!=='paused')return;
 /* scope reticle */
 if(sa>.01){H.save();H.globalAlpha=sa;H.strokeStyle='rgba(6,8,12,.92)';H.lineWidth=2.4;
  H.beginPath();H.moveTo(cx-Rr,cy);H.lineTo(cx-30,cy);H.moveTo(cx+30,cy);H.lineTo(cx+Rr,cy);H.moveTo(cx,cy+30);H.lineTo(cx,cy+Rr);H.moveTo(cx,cy-Rr);H.lineTo(cx,cy-30);H.stroke();
  H.lineWidth=1;H.beginPath();H.moveTo(cx-30,cy);H.lineTo(cx+30,cy);H.moveTo(cx,cy-30);H.lineTo(cx,cy+30);H.stroke();
  H.fillStyle='rgba(6,8,12,.92)';for(let i=1;i<=7;i++){H.beginPath();H.arc(cx+i*22,cy,1.6,0,6.3);H.arc(cx-i*22,cy,1.6,0,6.3);H.fill();H.beginPath();H.arc(cx,cy+i*22,1.6,0,6.3);H.fill()}
  for(let i=1;i<=5;i++){const w=30-i*4;H.fillRect(cx-w,cy+i*22+10,w*2,1)}
  H.fillStyle='rgba(255,70,50,'+(.85+.15*Math.sin(T_*4))+')';H.beginPath();H.moveTo(cx,cy);H.lineTo(cx-4,cy+7);H.lineTo(cx+4,cy+7);H.closePath();H.fill();
  const wx=cx+G.wind*36*s;H.strokeStyle='rgba(255,179,71,.95)';H.lineWidth=1.6;H.beginPath();H.moveTo(wx,cy-9);H.lineTo(wx+9,cy);H.lineTo(wx,cy+9);H.lineTo(wx-9,cy);H.closePath();H.stroke();
  htxt('FAR WIND HOLD',wx,cy-16,11,'rgba(255,179,71,.95)','center',600,'"Space Mono",monospace');
  const brg=50+(cam.ex/WW)*110,elev=-((cam.ey-900)/900)*18;
  H.strokeStyle='rgba(180,220,210,.6)';H.lineWidth=1;const tw=Rr*.9;
  for(let d=Math.floor(brg-20);d<=brg+20;d++){const x=cx+(d-brg)/20*tw*.5;const big=d%5===0;H.beginPath();H.moveTo(x,cy-Rr-4);H.lineTo(x,cy-Rr-(big?14:8));H.stroke();if(d%10===0)htxt(String((d+360)%360).padStart(3,'0'),x,cy-Rr-18,10,'rgba(180,220,210,.75)','center',400,'"Space Mono",monospace')}
  const rg=rangeAt(cam.ex,cam.ey);
  htxt('RNG '+(rg?rg+' m':'---')+'   ELV '+(elev>=0?'+':'')+elev.toFixed(1)+'°   WIND '+(Math.abs(G.wind)*7.5).toFixed(1)+' m/s '+(G.wind>=0?'→':'←'),cx,cy+Rr+fs*1.4,fs*.9,'rgba(180,220,210,.85)','center',400,'"Space Mono",monospace');
  if(G.hitMark>0){H.strokeStyle='rgba(255,255,255,'+(G.hitMark*4)+')';H.lineWidth=2;H.beginPath();for(const d of[[1,1],[-1,1],[1,-1],[-1,-1]]){H.moveTo(cx+d[0]*10,cy+d[1]*10);H.lineTo(cx+d[0]*20,cy+d[1]*20)}H.stroke()}
  if(Math.abs(cam.ex-(FAR.x-74))<260&&Math.abs(cam.ey-(FAR.y-188))<220&&G.hpB>0)htxt('CARD: '+placard.txt,cx,cy+Rr+fs*3,fs*1.1,'#ffb347','center',700);
  H.restore()}
 if(cam.zoom<1.6){H.strokeStyle='rgba(255,255,255,.65)';H.lineWidth=1.5;H.beginPath();H.moveTo(cx-12,cy);H.lineTo(cx-4,cy);H.moveTo(cx+4,cy);H.lineTo(cx+12,cy);H.moveTo(cx,cy-12);H.lineTo(cx,cy-4);H.moveTo(cx,cy+4);H.lineTo(cx,cy+12);H.stroke();
  if(G.hitMark>0){H.strokeStyle='#fff';H.beginPath();for(const d of[[1,1],[-1,1],[1,-1],[-1,-1]]){H.moveTo(cx+d[0]*8,cy+d[1]*8);H.lineTo(cx+d[0]*16,cy+d[1]*16)}H.stroke()}}
 /* pops */
 for(const p of POP){const q=w2s(p.x,p.y);H.globalAlpha=clamp(p.life,0,1);htxt(p.txt,q[0],q[1],Math.max(13,Math.min(22,13*cam.zoom)),p.c,'center',700)}H.globalAlpha=1;
 /* top clock */
 let label,k;if(N.boss){label=G.chorus&&G.chorus.alive?'THE CHORUS RISES':st==='dawning'?'DAWN':'STILL';k=G.chorus?G.chorus.g:0}else{label='TO DAWN '+fmtT(N.dur-G.t);k=G.t/N.dur}
 const bw=Math.min(360,VW*.4);htxt('NIGHT '+ROMAN[G.night-1]+' · '+N.name.toUpperCase(),cx,m+fs,fs,'#8da0bb','center');hbar(cx-bw/2,m+fs+6,bw,6,k,N.boss?'#c58bff':'#ffb347');htxt(label,cx,m+fs+28,fs,'#dbe5f2','center');
 htxt('MARKS '+G.marks,m,m+fs,fs,'#ffb347','left',700);htxt('DOWN '+G.nightKills,m,m+fs*2.2,fs,'#8da0bb');
 const wx=VW-m-70,wy=m+fs*1.4;htxt('WIND',VW-m,m+fs,fs*.85,'#8da0bb','right');H.strokeStyle='#ffb347';H.lineWidth=2;H.beginPath();H.moveTo(wx-24,wy+10);H.lineTo(wx+G.wind*40,wy+10);H.stroke();
 const hx=wx+G.wind*40,sg=Math.sign(G.wind||1);H.beginPath();H.moveTo(hx,wy+10);H.lineTo(hx-sg*7,wy+5);H.moveTo(hx,wy+10);H.lineTo(hx-sg*7,wy+15);H.stroke();
 const bx=m,by=VH-m-fs*5.4,bw2=Math.min(170,VW*.2);
 htxt('ASTER  '+Math.round(G.hpA)+'%',bx,by,fs,'#dbe5f2');hbar(bx,by+6,bw2,7,G.hpA/100,G.hpA<35?'#ff6b5e':'#7fd3ff');
 htxt('BIRCH · INES  '+Math.round(G.hpB)+'%',bx,by+fs*2.1+6,fs,'#dbe5f2');hbar(bx,by+fs*2.1+12,bw2,7,G.hpB/100,G.hpB<35?'#ff6b5e':'#ffb347');
 htxt('SOULS ON THE ROAD  '+G.souls,bx,by+fs*4.2+12,fs,'#ffb347','left',700);
 const ax=VW-m,ay=VH-m;htxt(G.reload>0?'CYCLING…':'RESERVE '+G.reserve+'   '+(padActive?'B':'E')+'  FLARES '+G.flares,ax,ay,fs,'#dbe5f2','right');
 for(let i=0;i<5;i++){H.fillStyle=i<G.clip?'#ffb347':'rgba(80,90,110,.5)';H.fillRect(ax-(5-i)*14,ay-fs*2.5,9,fs*1.3)}
 htxt((padActive?'Y':'F')+'  LAMP',ax-100,ay-fs*3.2,fs*.8,'#8da0bb','right');hbar(ax-96,ay-fs*3.2-fs*.65,96,6,G.bat/100,G.lamp?'#ffe9b8':'#7a8aa3');
 htxt('BREATH',ax-100,ay-fs*4.4,fs*.8,'#8da0bb','right');hbar(ax-96,ay-fs*4.4-fs*.65,96,6,G.breath,G.gasp?'#ff6b5e':'#7fd3ff');
 let cy2=ay-fs*5.6;
 if(UP.tin){htxt('Q  TIN '+(G.focus>0?'OVERWATCH '+Math.ceil(G.focus)+'s':G.focusCd>0?Math.ceil(G.focusCd)+'s':'READY'),ax,cy2,fs*.85,G.focus>0?'#7fd3ff':G.focusCd>0?'#6a7a92':'#dbe5f2','right',700);cy2-=fs*1.2}
 if(UP.scout)htxt('V  WISP '+(G.scout>0?'LIGHT '+Math.ceil(G.scout)+'s':G.scoutCd>0?Math.ceil(G.scoutCd)+'s':'READY'),ax,cy2,fs*.85,G.scout>0?'#9fe8ff':G.scoutCd>0?'#6a7a92':'#dbe5f2','right',700);
 const nx=m,ny=VH*.42,nh=VH*.2;htxt('NERVE',nx,ny-8,fs*.85,'#8da0bb');H.fillStyle='rgba(8,14,26,.75)';H.fillRect(nx,ny,7,nh);
 H.fillStyle=G.dread>.6?'#c58bff':'#7fd3ff';H.fillRect(nx,ny+nh*(1-G.dread),7,nh*G.dread);H.strokeStyle='rgba(150,190,240,.3)';H.strokeRect(nx+.5,ny+.5,6,nh-1);
 /* off-screen markers */
 const marks=[];
 for(const e of E){if(e.dead||e.flee||e.type==='ghost')continue;if(e.att&&e.side==='near')marks.push({x:e.x,y:e.y,c:'#ff6b5e',l:'ON YOUR RELAY'});else if(e.type==='drone'&&e.p>.4)marks.push({x:e.x,y:e.y,c:'#ffb347',l:'DRONE'});else if(e.type==='leap'&&e.leaping&&e.p<1)marks.push({x:e.x,y:e.y,c:'#ff7bff',l:'LEAPER'})}
 if(E.some(e=>e.att&&e.side==='far'&&!e.dead))marks.push({x:FAR.x,y:FAR.y-190,c:'#ffb347',l:'BIRCH UNDER ATTACK'});
 if(G.chorus&&G.chorus.alive)for(const n of chorusNodes())if(n.open)marks.push({x:n.x,y:n.y,c:'#ff8cf0',l:'NODE OPEN'});
 const seen={};
 for(const mk2 of marks){const q=w2s(mk2.x,mk2.y),pad=60;if(q[0]>pad&&q[0]<VW-pad&&q[1]>pad&&q[1]<VH-pad)continue;if(seen[mk2.l])continue;seen[mk2.l]=1;
  const dx=q[0]-cx,dy=q[1]-cy,ang=Math.atan2(dy,dx),kk=Math.min((VW/2-pad)/Math.abs(Math.cos(ang)||1e-6),(VH/2-pad)/Math.abs(Math.sin(ang)||1e-6)),ex=cx+Math.cos(ang)*kk,ey=cy+Math.sin(ang)*kk,pl=.6+.4*Math.sin(T_*8);
  H.save();H.translate(ex,ey);H.rotate(ang);H.globalAlpha=pl;H.fillStyle=mk2.c;H.beginPath();H.moveTo(14,0);H.lineTo(-8,-9);H.lineTo(-8,9);H.fill();H.restore();
  H.globalAlpha=pl;htxt(mk2.l,clamp(ex-Math.cos(ang)*30,90,VW-90),clamp(ey-Math.sin(ang)*30,24,VH-24),fs*.9,mk2.c,'center',700);H.globalAlpha=1}
 /* subtitles */
 if(subNow){const col={INES:'#ffb347',COMMAND:'#7fd3ff',SYSTEM:'#8da0bb',TIN:'#7fd3ff',WISP:'#9fe8ff'}[subNow.who]||'#dbe5f2';
  const fz=Math.max(13,Math.min(18,VH*.024));H.font='600 '+fz+'px "Chakra Petch",sans-serif';const mw=Math.min(VW-2*m-40,720),ls=wrap(H,subNow.txt,mw-24),lh=fz*1.35,h=ls.length*lh+fz*1.9;
  const yy=Math.min(VH*.74,VH-m-h-fs*6.5),al=Math.min(1,subNow.t*4,(subNow.dur-subNow.t)*2);
  H.globalAlpha=al;H.fillStyle='rgba(6,10,18,.8)';H.fillRect(cx-mw/2,yy,mw,h);H.strokeStyle=col;H.lineWidth=1;H.strokeRect(cx-mw/2+.5,yy+.5,mw-1,h-1);
  htxt(subNow.who,cx-mw/2+12,yy+fz*1.1,fz*.75,col,'left',700);H.font='600 '+fz+'px "Chakra Petch",sans-serif';H.fillStyle='#e8eef8';H.textAlign='left';ls.forEach((l,i)=>H.fillText(l,cx-mw/2+12,yy+fz*2.1+i*lh));H.globalAlpha=1}
 if(whisper.t>0){H.globalAlpha=Math.min(1,whisper.t)*.35;htxt(whisper.txt,whisper.x*VW,whisper.y*VH,Math.round(VH*.035),'#c58bff','left','italic 600');H.globalAlpha=1}
 if(G.intro>0){const bk=sstep(0,1,Math.min(G.intro,5-G.intro)*1.2);H.fillStyle='#000';H.fillRect(0,0,VW,VH*.11*bk);H.fillRect(0,VH-VH*.11*bk,VW,VH*.11*bk);
  const ta=clamp(Math.min(G.intro-.4,4.6-G.intro)*1.5,0,1);H.globalAlpha=ta;htxt('NIGHT '+ROMAN[G.night-1],cx,VH*.36,Math.min(20,VW*.03),'#ffb347','center',600,'"Space Mono",monospace');
  htxt(N.name.toUpperCase(),cx,VH*.36+Math.min(64,VW*.08),Math.min(64,VW*.08),'#eef3fb','center',700);H.globalAlpha=1}
 if(st==='dawning'){H.globalAlpha=sstep(.5,2,G.dawn)*(1-sstep(5,6.5,G.dawn));htxt('DAWN',cx,VH*.4,Math.min(90,VW*.12),'#ffe2b8','center',700);H.globalAlpha=1}
}
