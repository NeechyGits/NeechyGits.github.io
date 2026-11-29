'use strict';
/* ============ audio: procedural ambience, score, effects ============ */
let AC=null,MASTER,REVIN,NOISE,windG,droneG,whispG,whispPan,rainG,waterG,waterPan,musicLP,musicG,muted=false,chordI=0,nextChord=0;
const CHORDS=[[146.8,174.6,220,261.6],[116.5,146.8,174.6,220],[98,116.5,146.8,174.6],[110,138.6,164.8,220]];
function audioInit(){
 if(AC){if(AC.state==='suspended')AC.resume();return}
 try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null;return}
 MASTER=AC.createGain();MASTER.gain.value=muted?0:.85;
 const comp=AC.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;MASTER.connect(comp);comp.connect(AC.destination);
 const conv=AC.createConvolver(),len=Math.floor(AC.sampleRate*3.6),buf=AC.createBuffer(2,len,AC.sampleRate);
 for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.4)*(i<AC.sampleRate*.02?.3:1)}
 conv.buffer=buf;const cg=AC.createGain();cg.gain.value=.8;REVIN=AC.createGain();REVIN.connect(conv);conv.connect(cg);cg.connect(MASTER);
 NOISE=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);{const d=NOISE.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const loop=()=>{const s=AC.createBufferSource();s.buffer=NOISE;s.loop=true;s.start();return s};
 const w=loop(),wf=AC.createBiquadFilter();wf.type='bandpass';wf.frequency.value=420;wf.Q.value=.7;
 windG=AC.createGain();windG.gain.value=.1;w.connect(wf);wf.connect(windG);windG.connect(MASTER);
 const lfo=AC.createOscillator();lfo.frequency.value=.11;const lg=AC.createGain();lg.gain.value=220;lfo.connect(lg);lg.connect(wf.frequency);lfo.start();
 droneG=AC.createGain();droneG.gain.value=.05;const dl=AC.createBiquadFilter();dl.type='lowpass';dl.frequency.value=360;dl.connect(droneG);
 [55,82.4,110.3].forEach((f,i)=>{const o=AC.createOscillator();o.type=i===1?'sawtooth':'sine';o.frequency.value=f;o.detune.value=(i-1)*7;o.connect(dl);o.start()});
 droneG.connect(MASTER);droneG.connect(REVIN);
 const ws=loop(),wb=AC.createBiquadFilter();wb.type='bandpass';wb.frequency.value=2200;wb.Q.value=9;
 whispG=AC.createGain();whispG.gain.value=0;whispPan=AC.createStereoPanner();ws.connect(wb);wb.connect(whispG);whispG.connect(whispPan);whispPan.connect(MASTER);
 const l2=AC.createOscillator();l2.frequency.value=.7;const l2g=AC.createGain();l2g.gain.value=900;l2.connect(l2g);l2g.connect(wb.frequency);l2.start();
 const rs=loop(),rh=AC.createBiquadFilter();rh.type='highpass';rh.frequency.value=900;const rl=AC.createBiquadFilter();rl.type='lowpass';rl.frequency.value=7000;
 rainG=AC.createGain();rainG.gain.value=0;rs.connect(rh);rh.connect(rl);rl.connect(rainG);rainG.connect(MASTER);
 const fs=loop(),fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=650;waterG=AC.createGain();waterG.gain.value=0;waterPan=AC.createStereoPanner();
 fs.connect(fl);fl.connect(waterG);waterG.connect(waterPan);waterPan.connect(MASTER);
 musicLP=AC.createBiquadFilter();musicLP.type='lowpass';musicLP.frequency.value=600;musicLP.Q.value=.8;musicG=AC.createGain();musicG.gain.value=.55;
 musicLP.connect(musicG);musicG.connect(MASTER);const ms=AC.createGain();ms.gain.value=.7;musicG.connect(ms);ms.connect(REVIN);
 nextChord=AC.currentTime+.5;
}
function sfxNoise(dur,vol,type,f0,f1,pan,rv,delay){
 if(!AC||muted)return;const t0=AC.currentTime+(delay||0);
 const s=AC.createBufferSource();s.buffer=NOISE;const f=AC.createBiquadFilter();f.type=type;
 f.frequency.setValueAtTime(f0,t0);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t0+dur);
 const g=AC.createGain();g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
 const p=AC.createStereoPanner();p.pan.value=clamp(pan||0,-1,1);
 s.connect(f);f.connect(g);g.connect(p);p.connect(MASTER);
 if(rv){const r=AC.createGain();r.gain.value=rv;p.connect(r);r.connect(REVIN)}
 s.start(t0,Math.random()*1.4,dur+.05);
}
function sfxTone(type,f0,f1,dur,vol,pan,rv,delay){
 if(!AC||muted)return;const t0=AC.currentTime+(delay||0);
 const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t0+dur);
 const g=AC.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(vol,t0+Math.min(.03,dur/3));g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
 const p=AC.createStereoPanner();p.pan.value=clamp(pan||0,-1,1);
 o.connect(g);g.connect(p);p.connect(MASTER);
 if(rv){const r=AC.createGain();r.gain.value=rv;p.connect(r);r.connect(REVIN)}
 o.start(t0);o.stop(t0+dur+.05);
}
const SFX={
 shot(){sfxNoise(.35,.9,'lowpass',3800,300,0,.9);sfxTone('sine',120,35,.4,.9,0,.3);sfxNoise(.08,.7,'highpass',2000,2000,0,.2);sfxNoise(.6,.25,'lowpass',1200,200,-.5,1,.5);sfxNoise(.7,.15,'lowpass',900,150,.6,1,1.2);sfxNoise(1.2,.08,'lowpass',500,90,-.2,1,2)},
 bolt(){sfxNoise(.04,.35,'bandpass',2500,2500,.3,0,0);sfxNoise(.05,.4,'bandpass',1800,1800,.3,0,.27)},
 casing(){sfxTone('triangle',3900,3700,.07,.05,.45,0,.35);sfxTone('triangle',4300,4100,.05,.035,.5,0,.52);sfxTone('triangle',3600,3500,.05,.025,.5,0,.66)},
 hit(pan,d){sfxNoise(.14,.5,'bandpass',900,300,pan,.4,d);sfxTone('sine',220,70,.2,.5,pan,.2,d)},
 screech(pan){sfxTone('sawtooth',700,1900,.5,.1,pan,.8);sfxNoise(.5,.08,'bandpass',2500,1500,pan,.8)},
 leap(pan){sfxTone('sawtooth',1300,300,.9,.12,pan,.8);sfxNoise(.8,.1,'bandpass',2000,800,pan,.7)},
 partner(){sfxNoise(.5,.28,'lowpass',1600,200,.6,1,.3);sfxNoise(.7,.12,'lowpass',900,150,-.4,1,1)},
 thunder(){sfxNoise(2.8,.8,'lowpass',420,60,0,1);sfxNoise(1.5,.4,'lowpass',200,40,R(-.5,.5),1,.4)},
 heart(v){sfxTone('sine',64,38,.2,.7*v,0,0);sfxTone('sine',58,34,.2,.5*v,0,0,.2)},
 scrabble(pan,v){for(let i=0;i<3;i++)sfxNoise(.05,v,'highpass',3000,3000,pan,.2,i*.06)},
 flare(){sfxNoise(.7,.3,'bandpass',600,3200,0,.6);sfxNoise(3,.06,'bandpass',1500,900,0,.3,.6)},
 servo(){sfxTone('square',300,900,.15,.05,-.5,.2);sfxNoise(.2,.3,'lowpass',2000,300,-.5,.6,.15)},
 beep(f,d){sfxTone('sine',f,f,.09,.12,0,.2,d||0)},
 blip(){sfxNoise(.18,.1,'bandpass',1800,1800,0,0);sfxTone('sine',1100,1100,.06,.08,0,0)},
 dawn(){[220,277,330,440,554].forEach((f,i)=>sfxTone('sine',f,f*1.002,5,.1,0,.9,i*.35))},
 boom(){sfxNoise(2.8,.9,'lowpass',500,40,0,1);sfxTone('sine',80,25,2,.9,0,.6)},
 dry(){sfxNoise(.04,.3,'bandpass',1500,1500,0,0)},
 hurt(pan){sfxNoise(.3,.6,'lowpass',500,80,pan,.5);sfxTone('sine',90,40,.3,.6,pan,.3);sfxNoise(.25,.2,'highpass',2500,1800,pan,.2,.05)},
 drone(pan){sfxTone('square',140,152,.4,.03,pan,.3);sfxTone('sawtooth',620,660,.6,.012,pan,.5,.1)},
 scopeIn(){sfxNoise(.2,.1,'bandpass',1500,4200,0,.1)},
 scopeOut(){sfxNoise(.18,.08,'bandpass',3500,1200,0,.1)},
 inhale(){sfxNoise(.5,.07,'bandpass',900,600,0,0)},
 exhale(){sfxNoise(.9,.09,'lowpass',1200,300,0,0)},
 call(){const pan=R(-1,1);if(Math.random()<.5){const n=4+(Math.random()*6|0);for(let i=0;i<n;i++)sfxNoise(.03,.05,'bandpass',R(2500,4200),3000,pan,.9,i*R(.05,.09))}
  else{sfxTone('sine',R(300,500),R(700,1100),1.2,.03,pan,1);sfxTone('sine',R(700,900),R(250,350),1.4,.025,pan,1,1.1)}}
};
function musicTick(tension){
 if(!AC||muted||!musicLP)return;
 musicLP.frequency.setTargetAtTime(360+tension*1500,AC.currentTime,.8);
 if(AC.currentTime<nextChord)return;
 const t0=AC.currentTime+.05,dur=10.5,ch=CHORDS[chordI++%CHORDS.length];
 ch.forEach((f,i)=>{for(const det of[-6,6]){const o=AC.createOscillator();o.type=i===0?'triangle':'sawtooth';o.frequency.value=f*(i===0?.5:1);o.detune.value=det+R(-3,3);
  const g=AC.createGain();g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.017,t0+3.2);g.gain.setValueAtTime(.017,t0+dur-3.5);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  o.connect(g);g.connect(musicLP);o.start(t0);o.stop(t0+dur+.1)}});
 if(Math.random()<.65){const f=ch[Math.floor(R(0,4))]*4;sfxTone('sine',f,f,2.6,.022,R(-.5,.5),.9,R(1,5))}
 if(tension>.55){for(let i=0;i<16;i++)sfxTone('sine',55,52,.25,.05*tension,0,.2,i*.62)}
 nextChord=t0+dur-2.5;
}
