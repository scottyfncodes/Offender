// The sound of the place, made from nothing but oscillators and noise, so there is nothing to download
// and nothing to go missing. A room tone, the corridor's lights, what comes in at the window at each
// time of day, his slippers on the floor, and a small radio that finds one tune.
import type { TimeOfDay } from '../core/state';

export type Cue = 'switch' | 'pour' | 'page' | 'rattle' | 'dial' | 'card' | 'tick';

export class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private room!: GainNode; private hum!: GainNode; private outside!: GainNode; private radio!: GainNode; private steps!: GainNode;
  private noise!: AudioBuffer;
  private time: TimeOfDay = 'morning'; private radioOn = false; private on = true;
  private nextOutside = 0; private nextNote = 0; private bar = 0; private foot = 0;

  /** Must be called from a tap or a key press: browsers will not make sound otherwise. */
  start(on: boolean): void {
    this.on = on;
    if (this.ctx) { void this.ctx.resume(); this.master.gain.value = on ? 1 : 0; return; }
    const AC: typeof AudioContext | undefined = (window as any).AudioContext ?? (window as any).webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = on ? 1 : 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    this.master.connect(comp).connect(c.destination);
    const len = c.sampleRate * 2; this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0); let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = b * 3.2; }     // brown noise
    const g = (v: number) => { const n = c.createGain(); n.gain.value = v; n.connect(this.master); return n; };
    this.room = g(0); this.hum = g(0); this.outside = g(0); this.radio = g(0); this.steps = g(0.5);
    // the room: air moving in a large building
    const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
    src.connect(lp).connect(this.room); src.start();
    // the corridor's lights
    for (const [f, v] of [[100, 0.5], [200, 0.22], [300, 0.1]] as const) { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const og = c.createGain(); og.gain.value = v; o.connect(og).connect(this.hum); o.start(); }
    void c.resume();
  }
  setOn(on: boolean): void { this.on = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.05); }
  get running(): boolean { return !!this.ctx && this.on; }

  private burst(dest: AudioNode, t: number, dur: number, freq: number, q: number, vol: number, type: BiquadFilterType = 'bandpass'): void {
    const c = this.ctx!, s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 1 + Math.random() * 0.2;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * 1.5, dur + 0.05);
  }
  private tone(dest: AudioNode, t: number, dur: number, f0: number, f1: number, vol: number, type: OscillatorType = 'sine'): void {
    const c = this.ctx!, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }

  /** A slipper on concrete. Softer on the rug of the cell, with a little more ring in the corridor. */
  step(inCorridor: boolean): void {
    if (!this.running) return; const t = this.ctx!.currentTime; this.foot ^= 1;
    this.burst(this.steps, t, inCorridor ? 0.11 : 0.07, (inCorridor ? 520 : 380) + this.foot * 60, 0.9, inCorridor ? 0.16 : 0.11, 'lowpass');
    if (inCorridor) this.burst(this.steps, t + 0.09, 0.14, 700, 1.2, 0.03);
  }
  cue(name: Cue): void {
    if (!this.running) return; const c = this.ctx!, t = c.currentTime, m = this.master;
    if (name === 'switch') { this.tone(m, t, 0.03, 1800, 900, 0.08, 'square'); this.burst(m, t, 0.03, 2500, 2, 0.1); }
    else if (name === 'tick') this.burst(m, t, 0.025, 1800, 3, 0.06);
    else if (name === 'page') { this.burst(m, t, 0.22, 2600, 0.7, 0.07); this.burst(m, t + 0.12, 0.18, 3400, 0.8, 0.05); }
    else if (name === 'pour') for (let i = 0; i < 9; i++) this.burst(m, t + i * 0.07, 0.12, 900 + i * 130 + Math.random() * 200, 5, 0.05);
    else if (name === 'dial') { this.burst(m, t, 0.18, 3000, 1, 0.05); this.tone(m, t, 0.2, 500, 1400, 0.025); }
    else if (name === 'rattle') for (const [dt, f] of [[0, 620], [0.07, 880], [0.13, 1340], [0.21, 700]] as const) { this.tone(m, t + dt, 0.35, f, f * 0.985, 0.035, 'triangle'); this.burst(m, t + dt, 0.04, 1800, 2, 0.07); }
    else if (name === 'card') { this.tone(m, t, 1.4, 196, 196, 0.05, 'triangle'); this.tone(m, t + 0.12, 1.3, 293.7, 293.7, 0.035, 'triangle'); }
  }
  /** A door somewhere down the block, a long way off. */
  private farDoor(t: number): void { for (const [dt, f] of [[0, 180], [0.05, 260], [0.4, 150]] as const) this.tone(this.outside, t + dt, 0.9, f, f * 0.96, 0.05, 'triangle'); this.burst(this.outside, t, 0.5, 300, 0.8, 0.08, 'lowpass'); }

  setScene(time: TimeOfDay, radioOn: boolean): void { this.time = time; this.radioOn = radioOn; }

  /** Moves a level toward a target, but only tells the audio thread when the target has really changed: a new automation event every frame for every level is work for nothing. */
  private aims = [NaN, NaN, NaN, NaN];
  private toward(k: number, p: AudioParam, v: number, t: number, tc: number): void {
    if (Math.abs(v - this.aims[k]) < 0.002) return;
    this.aims[k] = v; p.setTargetAtTime(v, t, tc);
  }

  /** Called every frame with where he is, so the mix follows him. */
  update(dt: number, inCorridor: boolean, nearWindow: number, nearRadio: number): void {
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime;
    const night = this.time === 'night';
    this.toward(0, this.room.gain, inCorridor ? 0.085 : 0.055, t, 0.4);
    this.toward(1, this.hum.gain, (inCorridor ? 0.018 : 0.005) * (night ? 0.5 : 1), t, 0.5);
    this.toward(2, this.outside.gain, inCorridor ? 0.25 : 0.35 + 0.65 * nearWindow, t, 0.4);
    this.toward(3, this.radio.gain, this.radioOn ? 0.1 + 0.5 * nearRadio : 0, t, 0.3);
    this.nextOutside -= dt;
    if (this.nextOutside <= 0) {
      if (this.time === 'morning') {                                  // sparrows on the wall
        const n = 2 + Math.floor(Math.random() * 4), base = 2600 + Math.random() * 1400;
        for (let i = 0; i < n; i++) this.tone(this.outside, t + i * 0.09, 0.07, base + Math.random() * 500, base * 0.75, 0.035);
        this.nextOutside = 0.8 + Math.random() * 3.2;
      } else if (this.time === 'evening') {                           // the town, a long way down: a murmur, now and then a bell or a door
        if (Math.random() < 0.3) this.farDoor(t); else if (Math.random() < 0.4) this.tone(this.outside, t, 2.6, 660, 655, 0.022);
        this.burst(this.outside, t, 2.5, 420, 0.4, 0.035, 'lowpass');
        this.nextOutside = 2.5 + Math.random() * 4;
      } else {                                                        // crickets, and very little else
        for (let i = 0; i < 5; i++) this.tone(this.outside, t + i * 0.055, 0.035, 4300, 4250, 0.016);
        if (Math.random() < 0.08) this.farDoor(t + 0.5);
        this.nextOutside = 0.55 + Math.random() * 0.5;
      }
    }
    if (this.radioOn) {                                               // one slow tune through a very small speaker
      this.nextNote -= dt;
      if (this.nextNote <= 0) {
        const scale = [392, 440, 523.25, 587.33, 659.25, 783.99], chords = [[196, 246.94], [174.61, 220], [164.81, 207.65], [146.83, 220]];
        const beat = this.bar++ % 16, ch = chords[Math.floor(beat / 4) % 4];
        const out = c.createBiquadFilter(); out.type = 'bandpass'; out.frequency.value = 1300; out.Q.value = 0.9; out.connect(this.radio);
        if (beat % 4 === 0) for (const f of ch) this.tone(out, t, 1.5, f, f, 0.12, 'triangle');
        if (beat % 2 === 0 || Math.random() < 0.35) { const f = scale[(beat * 5 + Math.floor(Math.random() * 3)) % scale.length]; this.tone(out, t, 0.5, f, f * 0.997, 0.16, 'triangle'); }
        this.burst(out, t, 0.25, 3000, 0.5, 0.012);                   // and it crackles
        this.nextNote = 0.42;
      }
    }
  }
}
