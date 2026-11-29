'use strict';
/* ============ boot and frame loop with adaptive resolution ============ */
let last=performance.now(),ema=1/60,slowT=0,fastT=0,errRun=0,fatal=false;
/* Startup guard: show a readable message instead of a silent black screen. */
function showFatal(msg){fatal=true;const u=$('ui');if(!u)return;u.hidden=false;
 u.innerHTML='<div class="card"><p class="eyebrow">Vesper Reach</p><h2>Could not start</h2><p>'+String(msg).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c])+'</p><p class="dim">Try reloading the page, or a current version of Chrome, Edge, Firefox or Safari.</p></div>'}
function frame(now){
 if(fatal)return;
 const raw=Math.max(0,(now-last)/1000),dt=Math.min(.05,raw);last=now;/* max(0): a frame timestamp can be earlier than the boot clock (26 Nov fix) */
 try{update(dt);render();drawHUD();errRun=0}catch(err){console.error(err);errRun++;
  /* Persistent per-frame failure: drop to plain 2D once, then give up with a message. */
  if(errRun===30&&gl){console.warn('Vesper Reach: switching to 2D rendering after repeated errors');fallback2D()}
  else if(errRun>=90){showFatal('The renderer kept failing ('+(err&&err.message||err)+').');return}}
 if(G.state!=='loading'){ema=ema*.95+raw*.05;
  if(ema>1/38){slowT+=raw;fastT=0;if(slowT>2&&QS>.55){QS=Math.max(.55,QS-.12);slowT=0;resize()}}
  else if(ema<1/57){fastT+=raw;slowT=0;if(fastT>6&&QS<1){QS=Math.min(1,QS+.08);fastT=0;resize()}}
  else{slowT=0;fastT=0}}
 requestAnimationFrame(frame);
}
resize();
setTimeout(()=>{
 try{genAll()}catch(e){console.error(e);showFatal('Generating the world failed ('+(e&&e.message||e)+').');return}
 try{glInit()}catch(e){console.error(e);try{fallback2D()}catch(e2){}}
 resize();
 G.state='title';window.__vrBooted=true;titlePanel();
 last=performance.now();requestAnimationFrame(frame);
},40);
