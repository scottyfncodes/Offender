// Everything heard, made from oscillators and noise: nothing to download, nothing to go missing.
// The tune is a small jazz trio that has been told to keep it down, until somebody shouts.
export type Cue = 'switch' | 'page' | 'stamp' | 'pick' | 'gold' | 'key' | 'marbles' | 'clatter' | 'throw' | 'huh' | 'spotted' | 'lost' | 'slip' | 'hide' | 'dig' | 'dug' | 'hatch' | 'fuse' | 'power' | 'winch' | 'open' | 'bark' | 'camera' | 'excuse' | 'caught' | 'clear' | 'bars' | 'buy' | 'no' | 'free' | 'heart';
export type Mood = 'hub' | 'room' | 'free' | 'off';
const N = (semi: number) => 440 * 2 ** ((semi - 69) / 12);

export class Sound {
  private ctx: AudioContext | null = null; private master!: GainNode; private fx!: GainNode; private music!: GainNode; private band!: BiquadFilterNode; private wet!: GainNode; private air!: GainNode; private noise!: AudioBuffer;
  private on = true; private tune = true; private mood: Mood = 'off'; private heat = 0; private key = 50; private next = 0; private beat = 0; private combo = 0; private comboT = 0; private foot = 0; private bird = 0;

  /** Must be called from a tap or a key press: browsers will not make sound otherwise. */
  start(on: boolean, tune: boolean): void {
    this.on = on; this.tune = tune; if (this.ctx) { void this.ctx.resume(); this.setOn(on); return; }
    const AC: typeof AudioContext | undefined = (window as any).AudioContext ?? (window as any).webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC(), g = (v: number, to: AudioNode) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(c.destination); this.master = g(on ? 0.9 : 0, comp); this.fx = g(0.9, this.master);
    this.band = c.createBiquadFilter(); this.band.type = 'lowpass'; this.band.frequency.value = 2600; this.band.connect(this.master); this.music = g(tune ? 0.62 : 0, this.band);
    const len = c.sampleRate * 2; this.noise = c.createBuffer(1, len, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 1.5, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3.2; }      // a concrete room
    const rev = c.createConvolver(); rev.buffer = ir; this.wet = g(0.3, rev); rev.connect(this.master); this.air = g(0.0, this.master); const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 190; s.connect(lp).connect(this.air); s.start(); void c.resume();
  }
  setOn(on: boolean): void { this.on = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.04); }
  setMusic(on: boolean): void { this.tune = on; if (this.ctx) this.music.gain.setTargetAtTime(on ? 0.62 : 0, this.ctx.currentTime, 0.08); }
  setMood(m: Mood, step = 0): void { this.mood = m; this.key = 50 + [0, 3, -2, 5, 1][step % 5]; this.heat = 0; }
  setHeat(h: number): void { if (h === 2 && this.heat < 2) this.beat = 0; this.heat = h; }
  suspend(): void { void this.ctx?.suspend(); } wake(): void { void this.ctx?.resume(); }

  private hit(to: AudioNode, t: number, dur: number, f: number, q: number, v: number, type: BiquadFilterType = 'bandpass', f1 = f, wet = 0): void {
    const c = this.ctx!, s = c.createBufferSource(); s.buffer = this.noise; const b = c.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (f1 !== f) b.frequency.exponentialRampToValueAtTime(f1, t + dur); b.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(to); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.wet); } s.start(t, Math.random() * 1.4, dur + 0.05);
  }
  private note(to: AudioNode, t: number, dur: number, f: number, v: number, type: OscillatorType = 'sine', f1 = f, wet = 0, attack = 0.005): void {
    const c = this.ctx!, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(to); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.wet); } o.start(t); o.stop(t + dur + 0.05);
  }
  step(run: boolean, loose: boolean): void { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime; this.foot ^= 1; this.hit(this.fx, t, run ? 0.09 : 0.05, (run ? 420 : 300) + this.foot * 60, 0.8, run ? 0.34 : 0.1, 'lowpass', undefined, run ? 0.4 : 0); if (loose) this.hit(this.fx, t, 0.12, 2600 + this.foot * 500, 1.4, 0.24, 'bandpass', 1500, 0.3); }

  cue(k: Cue): void {
    if (!this.ctx || !this.on) return; const t = this.ctx.currentTime, f = this.fx, n = this.note.bind(this), h = this.hit.bind(this);
    switch (k) {
      case 'pick': { this.combo = t - this.comboT < 1.4 ? Math.min(14, this.combo + 1) : 0; this.comboT = t; const s = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33][this.combo]; n(f, t, 0.16, N(74 + s), 0.13, 'triangle', undefined, 0.3); n(f, t + 0.045, 0.2, N(81 + s), 0.08, 'sine', undefined, 0.3); h(f, t, 0.03, 4200, 2, 0.08); break; }
      case 'gold': [0, 4, 7, 12, 16].forEach((s, i) => n(f, t + i * 0.055, 0.4, N(76 + s), 0.13, 'triangle', undefined, 0.5)); break;
      case 'key': for (let i = 0; i < 6; i++) n(f, t + i * 0.035, 0.22, 2400 + (i * 733) % 1500, 0.05, 'triangle', undefined, 0.5); [0, 5, 12].forEach((s, i) => n(f, t + 0.12 + i * 0.08, 0.5, N(72 + s), 0.11, 'triangle', undefined, 0.4)); break;
      case 'marbles': for (let i = 0; i < 4; i++) n(f, t + i * 0.04, 0.08, 1900 + i * 310, 0.07, 'sine', undefined, 0.3); break;
      case 'throw': h(f, t, 0.16, 700, 1.2, 0.16, 'bandpass', 2200); break;
      case 'clatter': for (let i = 0; i < 13; i++) { const q = t + i * 0.035 + Math.random() * 0.03 + (i * i) * 0.0016; n(f, q, 0.05, 2300 + Math.random() * 1900, 0.12 * (1 - i / 15), 'sine', undefined, 0.6); h(f, q, 0.02, 3800, 3, 0.1); } break;
      case 'huh': n(f, t, 0.14, 290, 0.16, 'triangle', 340, 0.3); n(f, t + 0.13, 0.2, 350, 0.16, 'triangle', 470, 0.3); break;
      case 'spotted': for (const s of [62, 68, 74, 77]) n(f, t, 0.6, N(s), 0.13, 'sawtooth', N(s) * 0.985, 0.6); h(f, t, 0.3, 200, 0.7, 0.6, 'lowpass', 60); h(f, t, 0.12, 5000, 0.7, 0.16); break;
      case 'camera': for (let i = 0; i < 3; i++) { n(f, t + i * 0.17, 0.08, 880, 0.12, 'square', undefined, 0.4); n(f, t + i * 0.17 + 0.08, 0.08, 660, 0.12, 'square', undefined, 0.4); } break;
      case 'lost': n(f, t, 0.5, N(65), 0.08, 'triangle', N(60), 0.5); break;
      case 'slip': n(f, t, 0.42, 420, 0.2, 'sine', 1500, 0.3); h(f, t + 0.4, 0.3, 160, 0.8, 1.0, 'lowpass', 55, 0.5); n(f, t + 0.42, 0.18, 120, 0.4, 'sine', 48); for (let i = 0; i < 7; i++) n(f, t + 0.44 + i * 0.06, 0.05, 2400 + Math.random() * 1500, 0.07, 'sine', undefined, 0.5); break;
      case 'hide': n(f, t, 0.12, 240, 0.12, 'triangle', 170, 0.5); h(f, t + 0.02, 0.18, 900, 1.6, 0.3, 'bandpass', 500, 0.5); h(f, t + 0.17, 0.08, 1700, 2, 0.28, 'bandpass', undefined, 0.5); break;
      case 'dig': h(f, t, 0.16, 1500, 1.3, 0.22, 'bandpass', 700, 0.3); break;
      case 'dug': h(f, t, 0.6, 700, 0.6, 0.7, 'lowpass', 120, 0.6); for (let i = 0; i < 6; i++) h(f, t + 0.1 + i * 0.07, 0.07, 500 + Math.random() * 900, 1.5, 0.2); break;
      case 'hatch': h(f, t, 0.3, 350, 2, 0.4, 'bandpass', 900, 0.6); n(f, t, 0.3, 130, 0.14, 'triangle', 90, 0.5); break;
      case 'fuse': h(f, t, 0.2, 3500, 0.6, 0.3); n(f, t, 0.9, 170, 0.25, 'sawtooth', 28, 0.4); break;
      case 'power': n(f, t, 0.4, 60, 0.18, 'sawtooth', 120, 0.3); h(f, t + 0.3, 0.05, 2800, 2, 0.2); break;
      case 'winch': for (let i = 0; i < 9; i++) h(f, t + i * 0.09, 0.05, 900 + (i % 2) * 300, 3, 0.35, 'bandpass', undefined, 0.5); break;
      case 'open': n(f, t, 0.9, 70, 0.35, 'sawtooth', 52, 0.6); h(f, t, 0.9, 400, 0.6, 0.4, 'lowpass', 140, 0.6); [0, 7, 12].forEach((s, i) => n(f, t + 0.3 + i * 0.1, 0.6, N(69 + s), 0.12, 'triangle', undefined, 0.5)); break;
      case 'bark': for (const d of [0, 0.2]) { n(f, t + d, 0.12, 420, 0.28, 'sawtooth', 190, 0.6); h(f, t + d, 0.1, 900, 1.2, 0.35, 'bandpass', 500, 0.5); } break;
      case 'excuse': [0, 3, 6, 9].forEach((s, i) => n(f, t + i * 0.07, 0.2, N(64 + s), 0.11, 'square', undefined, 0.3)); n(f, t + 0.34, 0.5, N(75), 0.1, 'triangle', N(72), 0.5); break;
      case 'caught': [62, 61, 60, 58].forEach((s, i) => { n(f, t + 0.1 + i * 0.3, i === 3 ? 1.1 : 0.3, N(s - 5), 0.2, 'sawtooth', N(s - 5) * (i === 3 ? 0.93 : 0.99), 0.5, 0.03); }); h(f, t, 0.12, 2500, 0.7, 0.6, 'highpass', undefined, 0.5); break;
      case 'clear': [0, 4, 7, 11, 14].forEach((s, i) => n(f, t + i * 0.07, 0.55, N(69 + s), 0.11, 'triangle', undefined, 0.5)); break;
      case 'free': [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => { n(f, t + i * 0.13, 1.6, N(62 + s), 0.12, 'triangle', undefined, 0.7); n(f, t + i * 0.13, 1.2, N(74 + s), 0.04, 'sine', undefined, 0.7); }); break;
      case 'bars': h(f, t, 0.06, 1200, 1.4, 0.5, 'bandpass', undefined, 0.8); for (const q of [311, 466, 738]) n(f, t, 0.8, q, 0.07, 'triangle', q * 0.99, 0.8); h(f, t, 0.2, 120, 0.8, 0.8, 'lowpass', 60); break;
      case 'stamp': h(f, t, 0.12, 240, 0.8, 1.1, 'lowpass', 80); h(f, t, 0.03, 2600, 1, 0.3); break;
      case 'page': h(f, t, 0.2, 2600, 0.7, 0.12); h(f, t + 0.1, 0.16, 3600, 0.8, 0.08); break;
      case 'switch': h(f, t, 0.03, 2500, 2, 0.3); n(f, t, 0.03, 1500, 0.08, 'square', 800); break;
      case 'buy': n(f, t, 0.1, N(76), 0.12, 'square', undefined, 0.2); n(f, t + 0.08, 0.35, N(83), 0.12, 'square', undefined, 0.3); break;
      case 'no': n(f, t, 0.1, 190, 0.16, 'square'); n(f, t + 0.12, 0.16, 150, 0.16, 'square'); break;
      case 'heart': n(f, t, 0.12, 62, 0.5, 'sine', 40); n(f, t + 0.16, 0.12, 56, 0.35, 'sine', 38); break;
    }
  }

  private bar(t: number, len: number): void {                             // one half-beat of the trio
    const b = this.beat, eighth = b % 8, barNo = Math.floor(b / 8), m = this.music, k = this.key, hot = this.heat === 2, wary = this.heat === 1;
    const root = [0, 0, 5, 7, 0, -2, 5, 7][barNo % 8], line = hot ? [0, 0, 12, 0, 3, 0, 10, 7] : [0, 7, 10, 12, 10, 7, 5, 3], sw = eighth % 2 ? len * 0.32 : 0, q = t + (hot ? 0 : sw);
    if (this.mood === 'free') { const ch = [[0, 4, 7, 11], [5, 9, 12, 16], [-3, 0, 4, 7], [7, 11, 14, 17]][barNo % 4]; if (eighth === 0) ch.forEach((s, i) => this.note(m, t + i * 0.03, 2.6, N(50 + s), 0.07, 'triangle', undefined, 0.6, 0.05)); if (eighth % 2 === 0 || Math.random() < 0.3) this.note(m, q, 0.9, N(74 + ch[(b * 3) % 4] - (b % 3 ? 0 : 12)), 0.06, 'sine', undefined, 0.7); if (eighth === 4) this.note(m, t, 0.5, N(38 + ch[0]), 0.16, 'triangle'); return; }
    if (this.mood === 'hub') { const ch = [[0, 3, 7, 10], [5, 8, 12, 15], [-4, 0, 3, 7], [7, 10, 14, 17]][barNo % 4]; if (eighth === 0) ch.forEach((s, i) => this.note(m, t + i * 0.05, 1.9, N(57 + s), 0.045, 'sine', undefined, 0.5, 0.03)); if (eighth === 0 || eighth === 5) this.note(m, q, 0.7, N(33 + 5 + ch[0]), 0.2, 'triangle'); if ([2, 6].includes(eighth)) this.hit(m, t, 0.13, 5200, 0.6, 0.035, 'highpass'); if (Math.random() < 0.28) this.note(m, q, 0.7, N(69 + ch[Math.floor(Math.random() * 4)]), 0.05, 'triangle', undefined, 0.6); return; }
    // the bass walks. When it all goes wrong, it runs
    if (hot || eighth % 2 === 0) { const s = hot ? line[eighth] : line[(eighth / 2 + (barNo % 2) * 4) % 8]; this.note(m, q, hot ? 0.16 : 0.38, N(k - 12 + root + s), hot ? 0.3 : 0.27, 'triangle', undefined, 0.05); this.note(m, q, 0.05, N(k + root + s), 0.06, 'square'); }
    this.hit(m, q, eighth % 2 ? 0.04 : 0.09, 6500, 0.6, (eighth % 2 ? 0.05 : 0.075) * (hot ? 1.7 : 1), 'highpass'); if (eighth === 2 || eighth === 6) this.hit(m, q, hot ? 0.13 : 0.08, hot ? 1900 : 3200, 0.7, hot ? 0.42 : 0.07);
    if (hot && (eighth === 0 || eighth === 4 || eighth === 3)) { this.note(m, t, 0.13, 120, 0.5, 'sine', 42); }
    if (hot) { if ([0, 3, 6].includes(eighth) && barNo % 2 === 0) for (const s of [0, 3, 7, 10]) this.note(m, q, eighth === 6 ? 0.34 : 0.12, N(k + 12 + root + s), 0.055, 'sawtooth', undefined, 0.3); if (barNo % 2 === 1 && eighth % 2 === 0) this.note(m, q, 0.16, N(k + 24 + root + [0, 3, 6, 7][eighth / 2]), 0.07, 'square', undefined, 0.3); }
    else if (wary) { if (eighth % 2 === 0) this.note(m, q, 0.28, N(k + 24 + (eighth % 4 ? 1 : 0)), 0.045, 'sine', undefined, 0.6); if (eighth === 0) for (const s of [0, 6]) this.note(m, t, len * 7, N(k + 12 + s), 0.03, 'sawtooth', undefined, 0.4, 0.3); }
    else { const riff = [[0, 3], [3, 7], [4, 6], [7, 10]]; if (barNo % 4 !== 3) for (const [at, s] of riff) if (at === eighth && (barNo + at) % 3 !== 1) this.note(m, q, 0.8, N(k + 24 + root + s), 0.06, 'sine', undefined, 0.8); if (barNo % 4 === 3 && eighth === 2) for (const s of [3, 7, 10, 14]) this.note(m, q, 0.5, N(k + 12 + s), 0.035, 'triangle', undefined, 0.6); }
  }
  private aims = [NaN, NaN];
  /** Tells the audio thread only when a level has really changed. */
  private toward(k: number, p: AudioParam, v: number, t: number, tc: number): void { if (v === this.aims[k]) return; this.aims[k] = v; p.setTargetAtTime(v, t, tc); }
  update(dt: number): void {
    const c = this.ctx; if (!c || !this.on || c.state !== 'running') return; const t = c.currentTime;
    this.toward(0, this.air.gain, this.mood === 'off' || this.mood === 'free' ? 0 : 0.11, t, 0.5); this.toward(1, this.band.frequency, this.heat === 2 ? 7500 : this.mood === 'free' ? 5000 : 2600, t, 0.15);
    if (this.mood === 'free') { this.bird -= dt; if (this.bird <= 0) { const b = 2600 + Math.random() * 1500; for (let i = 0; i < 3; i++) this.note(this.fx, t + i * 0.09, 0.07, b + Math.random() * 500, 0.03, 'sine', b * 0.8, 0.4); this.bird = 0.6 + Math.random() * 2.4; } }
    if (this.mood === 'off' || !this.tune) { this.next = t; return; } if (this.next < t - 0.3) this.next = t + 0.05;
    const bpm = this.mood === 'hub' ? 74 : this.mood === 'free' ? 84 : [104, 112, 158][this.heat], len = 30 / bpm; while (this.next < t + 0.12) { this.bar(this.next, len); this.beat++; this.next += len; }
  }
}
