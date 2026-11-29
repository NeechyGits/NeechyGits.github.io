// Procedural WebAudio. Nothing is sampled and nothing is downloaded; every sound is synthesised here, so there is
// no missing-file case. Wanted recorded music and effects are listed in ../docs/AUDIO_REQUESTS.md.
// Buses: master (mute + overall volume) <- effects and ambience, and <- music (its own level).
export class Audio {
  constructor() { this.ctx = null; this.muted = false; this.vol = 1; this.music = .6; this.tension = 0;
    try { const s = JSON.parse(localStorage.getItem('vr3d-audio') || 'null'); if (s && typeof s === 'object') { this.muted = !!s.muted; const v = +s.vol, m = +s.music; this.vol = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1; this.music = Number.isFinite(m) ? Math.min(1, Math.max(0, m)) : .6; } } catch (e) { } }
  apply() { if (this.master) this.master.gain.value = this.muted ? 0 : .8 * this.vol; if (this.musicG) this.musicG.gain.value = .5 * this.music; try { localStorage.setItem('vr3d-audio', JSON.stringify({ muted: this.muted, vol: this.vol, music: this.music })); } catch (e) { } }
  setVolume(v) { this.vol = Math.min(1, Math.max(0, +v || 0)); this.apply(); }
  setMusic(v) { this.music = Math.min(1, Math.max(0, +v || 0)); this.apply(); }
  setMute(m) { this.muted = !!m; this.apply(); }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.held) this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; let c; try { c = this.ctx = new C(); } catch (e) { this.ctx = null; return; }
    this.out = c.createDynamicsCompressor(); this.out.connect(c.destination); this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : .8 * this.vol; this.master.connect(this.out);
    // gorge echo: feedback delay with lowpass
    this.echo = c.createDelay(2); this.echo.delayTime.value = .42; const fb = c.createGain(); fb.gain.value = .33; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    this.echo.connect(lp); lp.connect(fb); fb.connect(this.echo); lp.connect(this.master);
    const len = c.sampleRate * 2, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noise = nb;
    const bed = (f, q, g, type = 'lowpass') => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gg = c.createGain(); gg.gain.value = g; s.connect(fl); fl.connect(gg); gg.connect(this.master); s.start(); return gg; };
    this.rainG = bed(3200, .3, .07, 'highpass'); this.windG = bed(380, 1.2, .12); bed(90, .7, .1);
    // music: a slow minor drone (A, E, C) on detuned saws through a breathing lowpass; tension opens the filter and adds a pulse
    this.musicG = c.createGain(); this.musicG.gain.value = .5 * this.music; this.musicG.connect(this.master);
    this.mF = c.createBiquadFilter(); this.mF.type = 'lowpass'; this.mF.frequency.value = 320; this.mF.Q.value = 2; this.mF.connect(this.musicG);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .07; lg.gain.value = 120; lfo.connect(lg); lg.connect(this.mF.frequency); lfo.start();
    for (const [f, g] of [[55, .05], [55.3, .05], [82.4, .035], [130.8, .022], [164.8, .012]]) { const o = c.createOscillator(), og = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; og.gain.value = g; o.connect(og); og.connect(this.mF); o.start(); }
    this.pulseG = c.createGain(); this.pulseG.gain.value = 0; this.pulseG.connect(this.musicG); const po = c.createOscillator(); po.type = 'triangle'; po.frequency.value = 41.2; const am = c.createGain(); am.gain.value = 0; po.connect(am); am.connect(this.pulseG); po.start();
    const pl = c.createOscillator(), plg = c.createGain(); pl.type = 'square'; pl.frequency.value = 1.6; plg.gain.value = .5; pl.connect(plg); plg.connect(am.gain); pl.start();
  }
  // 0 calm .. 1 enemies on the deck. Smoothed here; safe to call every frame.
  setTension(k) { if (!this.ctx || !this.mF) return; k = Math.min(1, Math.max(0, +k || 0)); this.tension += (k - this.tension) * .03; const t = this.ctx.currentTime;
    this.mF.frequency.setTargetAtTime(320 + this.tension * 900, t, .3); this.pulseG.gain.setTargetAtTime(this.tension * .18, t, .4); }
  // hold() stops all sound while the tab is hidden; release() resumes. Never touches the system volume.
  hold() { this.held = true; if (this.ctx && this.ctx.state === 'running') try { this.ctx.suspend(); } catch (e) { } }
  release() { this.held = false; if (this.ctx && this.ctx.state === 'suspended') try { this.ctx.resume(); } catch (e) { } }
  n(dur, f0, f1, g, type = 'bandpass', q = 1, toEcho = 0, delay = 0) { const c = this.ctx; if (!c || this.muted || !(g > 0)) return; const t = c.currentTime + delay, s = c.createBufferSource(); s.buffer = this.noise; const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); const gg = c.createGain(); gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(gg); gg.connect(this.master); if (toEcho) { const e = c.createGain(); e.gain.value = toEcho; gg.connect(e); e.connect(this.echo); } s.start(t, Math.random()); s.stop(t + dur + .05); }
  tone(f0, f1, dur, g, type = 'sine', delay = 0) { const c = this.ctx; if (!c || this.muted || !(g > 0)) return; const t = c.currentTime + delay, o = c.createOscillator(), gg = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); gg.gain.setValueAtTime(g, t); gg.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(gg); gg.connect(this.master); o.start(t); o.stop(t + dur + .05); }
  shot() { this.n(.08, 5000, 1500, 1.1, 'highpass', .7, .2); this.n(.5, 900, 120, 1.0, 'lowpass', .8, .6); this.tone(110, 40, .35, .9, 'triangle'); this.bolt(.45); }
  bolt(d = 0) { this.n(.05, 2500, 1800, .35, 'bandpass', 4, 0, d); this.n(.06, 1800, 1400, .3, 'bandpass', 4, 0, d + .22); this.n(.04, 3000, 2600, .25, 'bandpass', 6, 0, d + .38); }
  dry() { this.n(.03, 3000, 2500, .3, 'bandpass', 8); }
  hit(dist) { const d = Math.min(.6, Math.max(0, dist / 340 || 0)); this.n(.12, 900, 300, .7, 'bandpass', 2, .1, d); this.tone(220, 90, .15, .3, 'sawtooth', d); }
  ric(dist) { const d = Math.min(.6, Math.max(0, dist / 340 || 0)); this.n(.06, 2600, 800, .35, 'bandpass', 3, .2, d); if (Math.random() < .35) this.tone(2400, 900, .25, .08, 'sine', d + .02); }
  screech(vol = .3) { this.tone(900 + Math.random() * 500, 300, .5, vol * .3, 'sawtooth'); this.n(.4, 2400, 900, vol * .4, 'bandpass', 6); }
  step() { this.n(.07, 600, 200, .12, 'lowpass', 1); }
  hurt() { this.tone(160, 60, .3, .4, 'square'); }
  thunder() { this.n(2.6, 300, 40, 1.0, 'lowpass', .7, .3, .25 + Math.random() * .8); }
  cue() { this.tone(660, 880, .18, .12, 'sine'); this.tone(990, 1320, .22, .08, 'sine', .12); } // tutorial step done
  alarm() { this.tone(520, 380, .35, .14, 'square'); this.tone(520, 380, .35, .14, 'square', .45); } // generator or Birch under attack
  dawn() { for (const [f, d] of [[220, 0], [277, .25], [330, .5], [440, .8]]) this.tone(f, f, 1.6, .1, 'sine', d); }
}
