// Joins it all up: hands to rules, rules to picture and sound, one night to the next. Decides nothing itself.
import * as THREE from 'three';
import type { GameState } from './core/state';
import { save, Store } from './core/save';
import { Room, Ev, STEP, ActKind } from './sim/room';
import { begin, buy, choose, cross, finish, kitOf, plan, LENGTH, Stop, Night, Pay } from './sim/run';
import { ROOMS, WING_NAME } from './content/rooms';
import * as W from './content/words';
import { RoomView } from './world/view';
import { cell14, pond, Place } from './world/places';
import { Pacer } from './world/pacer';
import { Diagnostics, perfOptions } from './ui/diagnostics';
import { Input } from './input/input';
import { Sound, Cue } from './audio/audio';
import { Ui, wait } from './ui/ui';

const LABEL: Record<ActKind, string> = { pinch: 'Pinch the key', hide: 'Hide', leave: 'Climb out', hatch: 'Crawl', dig: 'Dig', fuse: 'Lights out', winch: 'Turn the winch' };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not every phone can */ } };

export class Game {
  private renderer: THREE.WebGLRenderer; private view: RoomView | null = null; private place: Place | null = null; private room: Room | null = null; private stops: Stop[] = [];
  private mode: 'hub' | 'room' | 'still' | 'free' = 'still'; private paused = false; private hold = 0; private acc = 0; private raf = 0; private last = 0; private running = false; private act = false; private toss = false; private level: number; private heat = 0; private firsts = new Set<string>(); private calm = 0; private beat = 0; private said = 0; private startExcuses = 0; private photo = '';
  private pacer: Pacer; private diag: Diagnostics | null = null; private ratio: number; private frame = 16; private due = false; private count = 0; private shaded = 0; private lit: THREE.Scene | null = null; private readonly coarse = matchMedia('(pointer: coarse)').matches; private readonly shadow = this.coarse ? 1024 : 2048;
  /** For the end-to-end script: when set, stands in for the player's hands. */
  hands: ((r: Room) => { x: number; z: number; run?: boolean; act?: boolean; toss?: boolean }) | null = null;

  constructor(private canvas: HTMLCanvasElement, private state: GameState, private store: Store, private ui: Ui, private input: Input, private sound: Sound, private onLeave: () => void) {
    const perf = perfOptions(location.search); this.pacer = new Pacer(Math.min(devicePixelRatio || 1, 2), perf && (perf.ratio || perf.every) ? { ratio: perf.ratio, every: perf.every } : null); this.ratio = this.pacer.ratio;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.12; this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; this.renderer.shadowMap.autoUpdate = false;
    this.level = state.level; input.onAct = () => { this.act = true; }; input.onToss = () => { this.toss = true; }; input.onBack = () => { if (this.mode === 'room' && !this.paused) void this.pause(); else if (this.paused) document.querySelector<HTMLButtonElement>('#over [data-k="on"]')?.click(); };
    input.onStick = (on, ox, oy, dx, dy) => ui.stickAt(on && this.mode === 'room', ox, oy, dx, dy); ui.onAct = () => { this.act = true; }; ui.onMenu = () => { void this.pause(); };
    addEventListener('resize', this.resize); document.addEventListener('visibilitychange', this.seen); this.fit(); if (perf) this.diag = new Diagnostics(() => this.perfSource(), perf); (window as any).__game = this.debug();
  }
  private resize = (): void => { this.due = true; };
  private seen = (): void => { if (document.hidden) { this.keep(); this.sound.suspend(); if (this.mode === 'room' && !this.paused && this.running) void this.pause(); } else { this.last = 0; this.sound.wake(); } };
  private fit(): void { this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(this.canvas.clientWidth || innerWidth, this.canvas.clientHeight || innerHeight, false); }
  private keep(): void { save(this.store, this.state); }
  start(straightOut: boolean): void { this.running = true; this.last = 0; this.raf = requestAnimationFrame(this.tick); if (straightOut) void this.out(null); else void this.home(); }
  private leave(): void { this.running = false; cancelAnimationFrame(this.raf); this.keep(); this.input.enabled = false; this.input.clear(); this.drop(); this.ui.play(false); this.ui.close(); this.sound.setMood('off'); document.querySelector('.perf')?.remove(); removeEventListener('resize', this.resize); document.removeEventListener('visibilitychange', this.seen); this.renderer.dispose(); this.onLeave(); }
  private drop(): void { this.view?.dispose(); this.view = null; this.place?.dispose(); this.place = null; this.room = null; }

  // ---------------------------------------------------------------- between nights
  private async home(): Promise<void> {
    this.mode = 'hub'; this.ui.play(false); this.input.enabled = false; this.sound.setMood('hub'); if (!this.place) { this.drop(); this.place = cell14(this.shadow); }
    const line = Math.floor(Math.random() * 1000);
    for (;;) {
      const k = await this.ui.hub(this.state, this.level, today(), line); if (!this.running) return;
      if (k === 'less' || k === 'more') { this.level += k === 'more' ? 1 : -1; this.sound.cue('switch'); continue; }
      if (k === 'shop') { this.sound.cue('page'); for (;;) { const b = await this.ui.shop(this.state); if (b === 'back') break; const next = buy(this.state, b.slice(4)); this.sound.cue(next === this.state ? 'no' : 'buy'); this.state = next; this.keep(); } this.sound.cue('page'); continue; }
      if (k === 'book') { this.sound.cue('page'); await this.ui.book(this.state); this.sound.cue('page'); continue; }
      this.sound.cue('switch'); void this.out(k === 'daily' ? today() : null); return;
    }
  }
  private async out(daily: string | null): Promise<void> {
    if (!this.state.run) { this.state = begin(this.state, Math.floor(Math.random() * 0xffffffff), daily, Math.min(this.level, this.state.level)); this.keep(); }
    this.stops = plan(this.state.run!, !this.state.seen.played); if (this.state.run!.offer) { this.ui.close(); await this.choose(null); } else await this.enter();
  }
  private async enter(): Promise<void> {
    const run = this.state.run!, stop = this.stops[run.index]; this.mode = 'still'; this.input.enabled = false; this.sound.cue('bars');
    await this.ui.gate(async () => {
      this.ui.close(); this.ui.play(false); this.drop(); const kit = kitOf(this.state, run);
      this.room = new Room(stop.def, stop.mirror, stop.seed, kit, run.level, run.excuses, run.marbles); this.view = new RoomView(this.room, stop.wing, stop.seed, this.shadow); this.startExcuses = Math.max(run.excuses, kit.excuse);
      this.view.update(1 / 60, 1, this.aspect, true); this.renderer.compile(this.view.scene, this.view.cam); this.draw(this.view.scene, this.view.cam, true); await wait(30);
    });
    const need = stop.def.need, floor = stop.def.map.some(r => r.includes('k')), fresh = run.index === 0 || this.stops[run.index - 1].wing !== stop.wing;
    this.ui.play(true); this.ui.place(`${run.index + 1} / ${LENGTH}`); this.ui.goal(need === 'none' ? '' : W.NEED[need === 'key' && floor ? 'floorkey' : need]); this.ui.show(fresh ? WING_NAME[stop.wing] : stop.def.name, fresh ? W.WING_LINE[stop.wing] : '');
    this.sound.setMood('room', run.index); this.mode = 'room'; this.input.enabled = true; this.acc = 0; this.heat = 0; this.calm = 0; this.hold = 0; this.act = this.toss = false; this.hud();
    if (run.index === 0 && !this.state.seen['h.move']) this.teach('move', this.coarse ? 'Drag with your left thumb to sneak. Up is out.' : 'WASD or arrows to sneak. Up is out.', 6);
  }
  private get aspect(): number { return this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight); }
  private teach(id: string, text: string, secs = 5): void { const k = 'h.' + id; if (this.state.seen[k] || this.firsts.has(k) || performance.now() < this.said) return; this.firsts.add(k); this.said = performance.now() + secs * 900; this.state = { ...this.state, seen: { ...this.state.seen, [k]: true } }; this.ui.say(text, secs); }

  // ---------------------------------------------------------------- the ways a room can end
  private async through(): Promise<void> {
    const r = this.room!; this.mode = 'still'; this.input.enabled = false; const { state, pay, free } = cross(this.state, r.stats, r.excuses, r.marbles); this.state = state; this.keep();
    this.ui.action(null); this.ui.alarm(false); this.sound.setHeat(0); this.sound.cue('clear'); buzz(25);
    if (free) { await wait(500); return this.away(); }
    if (pay.isClean) { this.sound.cue('stamp'); this.ui.show('Clean', pay.streak > 1 ? `${pay.streak} rooms in a row` : 'Nobody saw a thing', true, 0.95); await wait(900); } else await wait(520);
    if (this.running) await this.choose(pay);
  }
  private async choose(pay: Pay | null): Promise<void> {
    const next = this.stops[this.state.run!.index]; this.ui.play(false); const k = await this.ui.pick(this.state, pay, next.def.name); if (!this.running) return; this.sound.cue('gold'); buzz(15); this.state = choose(this.state, k); this.keep(); await this.enter();
  }
  private async caught(): Promise<void> {
    const r = this.room!; this.mode = 'still'; this.input.enabled = false; this.sound.setMood('off'); this.sound.cue('caught'); buzz([60, 40, 120]); this.ui.action(null); this.ui.say(null); this.ui.alarm(false); this.ui.eye(r.caughtBy, 'none', 0, 0, 0);
    this.ui.bark(W.CAUGHT[Math.floor(Math.random() * W.CAUGHT.length)], () => this.over(r.me.x, 1.5, r.me.z), 'me', 2.4); await wait(1150); this.snap(); this.ui.flash(); this.sound.cue('stamp'); this.ui.show('Caught', `+${1 + Math.floor(this.state.run!.index / 2)} year${this.state.run!.index > 1 ? 's' : ''}`, true, 1.5); await wait(1500); if (this.running) await this.end(false);
  }
  /** The photograph for the front page: whatever is on screen, cropped to its middle. */
  private snap(): void {
    const s = this.view ?? this.place; if (!s) return; this.view?.bulb(true); this.draw(s.scene, s.cam, true); this.view?.bulb(false); const c = this.canvas, o = document.createElement('canvas'); o.width = 640; o.height = 330;
    const w = Math.min(c.width, c.height * 1.1) * (this.place ? 1 : 0.8), h = w * o.height / o.width, k = c.height / (this.canvas.clientHeight || 1), m = this.room?.me, at = m && !this.place ? this.over(m.x, 0.7, m.z) : null, lim = (v: number, hi: number) => Math.max(0, Math.min(hi, v));
    o.getContext('2d')!.drawImage(c, lim(at ? at.x * k - w / 2 : (c.width - w) / 2, c.width - w), lim((at ? at.y * k : c.height * 0.56) - h / 2, c.height - h), w, h, 0, 0, o.width, o.height); const g = o.getContext('2d')!, im = g.getImageData(0, 0, o.width, o.height), d = im.data, hist = new Uint32Array(256);
    for (let i = 0; i < d.length; i += 4) { const v = d[i] = d[i] * 0.08 + d[i + 1] * 0.42 + d[i + 2] * 0.5; hist[v | 0]++; }                          // blue-sensitive plate: his jumper prints dark, their uniforms light
    const n = d.length / 4; let lo = 0, hi = 255, a = 0; while (a < n * 0.02) a += hist[lo++]; a = 0; while (a < n * 0.03) a += hist[hi--]; const k2 = 255 / Math.max(24, hi - lo);
    for (let i = 0; i < d.length; i += 4) { const v = 30 + 225 * Math.pow(Math.max(0, Math.min(1, (d[i] - lo) * k2 / 255)), 0.72); d[i] = v; d[i + 1] = v; d[i + 2] = v; } g.putImageData(im, 0, 0); this.photo = o.toDataURL('image/jpeg', 0.82);
  }
  private async end(out: boolean): Promise<void> {
    const { state, night } = finish(this.state, out, out ? null : this.room?.stats ?? null); const levelWas = this.state.level; this.state = state; if (state.level > levelWas) this.level = state.level; this.keep(); await this.paper(night);
  }
  private async paper(n: Night): Promise<void> {
    this.ui.play(false); this.sound.setMood('hub'); this.sound.cue('page'); const seed = Math.floor(Math.random() * 9999);
    for (;;) {
      const k = await this.ui.paper(this.state, n, seed, this.photo); if (!this.running) return;
      if (k === 'share') { const text = this.ui.shareText(n), url = location.origin; try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); this.ui.show('Copied', '', false, 1); } } catch { /* they thought better of it */ } continue; }
      this.sound.cue('switch'); if (k === 'again' && !n.daily) { void this.out(null); return; } this.sound.cue('bars'); await this.ui.gate(() => { this.drop(); this.place = cell14(this.shadow); this.ui.close(); }); void this.home(); return;
    }
  }
  /** Out. The pond, the ducks, and Doyle, who gives him five more minutes. */
  private async away(): Promise<void> {
    this.ui.play(false); this.sound.setMood('free'); this.sound.cue('free'); let p: ReturnType<typeof pond> | null = null;
    await this.ui.gate(() => { this.drop(); this.place = p = pond(this.shadow); this.mode = 'free'; }); if (!this.running) return;
    this.ui.show('Out', '', false, 2.6); await wait(3200); await this.ui.tell('He had not planned past this point. It turns out there was no need to.', 4.2); while (this.running && p!.t < 10.2) await wait(100); if (!this.running) return;
    await this.ui.tell('"There you are, 212."', 2.6); await this.ui.tell('"Five more minutes?"', 2.4); await this.ui.tell('Doyle looks at the ducks for a while. "Go on, then."', 4.4); if (this.running) { this.snap(); await this.end(true); }
  }
  private async pause(): Promise<void> {
    if (this.mode !== 'room' || this.paused) return; this.paused = true; this.input.clear(); this.input.enabled = false; this.keep();
    for (;;) {
      const k = await this.ui.pause(this.state, true); if (!this.running) return;
      if (k === 'sound' || k === 'music') { const st = { ...this.state.settings, [k]: !this.state.settings[k] }; this.state = { ...this.state, settings: st }; this.sound.setOn(st.sound); this.sound.setMusic(st.music); this.sound.cue('switch'); this.keep(); continue; }
      this.paused = false; this.ui.close(); this.last = 0; if (k === 'title') { this.leave(); return; } if (k === 'quit') { this.mode = 'still'; this.snap(); this.sound.setHeat(0); void this.end(false); return; } this.input.enabled = true; return;
    }
  }

  // ---------------------------------------------------------------- what just happened, for the eyes and ears
  private over(x: number, y: number, z: number): { x: number; y: number } { return this.view ? this.view.project(x, y, z, this.canvas.clientWidth, this.canvas.clientHeight) : { x: -99, y: -99 }; }
  private react(e: Ev): void {
    const r = this.room!, s = this.sound, ui = this.ui, any = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)], from = (g: number) => () => this.over(r.guards[g].x, 1.62, r.guards[g].z), cue = (c: Cue) => s.cue(c); this.view!.on(e);
    switch (e.t) {
      case 'step': s.step(e.run, e.loose); if (e.loose) this.teach('loose', 'That floor is loud. Go round it.'); break;
      case 'pick': cue(e.kind === 'n' ? 'pick' : e.kind === 'N' ? 'gold' : e.kind === 'k' ? 'key' : 'marbles'); if (e.kind === 'N') ui.bark('+8', () => this.over(e.x, 0.9, e.z), 'plus', 0.9); if (e.kind === 'm') this.teach('marbles', this.coarse ? 'Marbles. Hold to aim, let go to throw. Guards go and look, then slip.' : 'Marbles. Hold Space to aim, let go to throw. Guards go and look, then slip.', 6.5); break;
      case 'noise': if (e.why === 'step' && r.stats.time > 1) this.teach('noise', 'Running makes a noise. Watch the ring.'); break;
      case 'huh': cue('huh'); ui.bark(any(W.BARKS.huh), from(e.g), '', 1.6, e.g); this.teach('huh', 'Somebody is wondering. Get out of the light.'); break;
      case 'spotted': cue('spotted'); buzz([30, 30, 50]); ui.bark(any(W.BARKS.spotted), from(e.g), 'loud', 1.3, e.g); this.teach('chase', this.coarse ? 'Run! Hold the button. Break his line of sight, then hide.' : 'Run! Hold Shift. Break his line of sight, then hide.', 5); break;
      case 'camera': cue('camera'); buzz(40); ui.show('', 'Seen by a camera', false, 1.1); break;
      case 'beam': cue('camera'); buzz(40); ui.show('', 'Caught in the searchlight', false, 1.1); break;
      case 'blindeye': cue('lost'); ui.bark('That one did not count.', () => this.over(r.me.x, 1.5, r.me.z), 'me'); break;
      case 'lost': cue('lost'); ui.bark(any(W.BARKS.lost), from(e.g), '', 1.6, e.g); break;
      case 'shrug': ui.bark(any(W.BARKS.shrug), from(e.g), '', 2, e.g); break;
      case 'slip': cue('slip'); this.hold = 0.06; buzz(35); ui.bark(any(W.BARKS.slip), from(e.g), 'loud', 1.4, e.g); break;
      case 'hide': cue('hide'); if (e.on) this.teach('hide', 'Nobody looks in here, unless they saw him get in.'); break;
      case 'digging': cue('dig'); break; case 'dug': cue('dug'); buzz(30); break; case 'hatch': cue('hatch'); break;
      case 'pinched': cue('key'); buzz(20); ui.bark('Thank you.', () => this.over(r.me.x, 1.5, r.me.z), 'me'); break;
      case 'unlocked': ui.goal('Got the key. Up and out.', true); break;
      case 'dark': cue(e.on ? 'fuse' : 'power'); if (e.on) this.teach('dark', 'Cameras are off and torches are short. Not for long.'); break;
      case 'winch': cue('winch'); ui.goal('Gate opening. Do not get caught.', false); ui.show('', 'Everybody heard that', false, 1.3); break;
      case 'open': cue('open'); buzz([20, 20, 60]); ui.goal('The gate is open. Go!', true); ui.show('Go', '', false, 1); break;
      case 'throw': cue('throw'); break; case 'land': cue('clatter'); break; case 'bark': cue('bark'); ui.bark('Woof', () => this.over(e.x, 0.9, e.z), 'loud', 1); break;
      case 'excuse': cue('excuse'); buzz([40, 30, 40]); this.hold = 0.12; ui.bark(any(W.EXCUSES), () => this.over(r.me.x, 1.5, r.me.z), 'me', 3); setTimeout(() => { if (this.room === r) ui.bark(any(W.BARKS.dazed), from(e.g), '', 1.6, e.g); }, 1100); this.teach('excuse', 'One excuse spent. While he thinks about it, go.', 5); break;
      case 'caught': void this.caught(); break; case 'out': void this.through(); break;
    }
  }
  private hud(): void {
    const r = this.room!, run = this.state.run!, a = r.reach(), pay = r.kit.pay; this.ui.counts(run.noodles + Math.round(r.stats.noodles * pay), r.excuses, this.startExcuses, r.marbles); this.ui.wind(r.me.wind, r.me.winded, r.me.running); this.ui.action(a && !r.me.dig ? LABEL[a.kind] : r.me.dig ? 'Digging...' : null);
    r.guards.forEach((g, i) => { const hot = g.mode === 'chase', ask = !hot && (g.notice > 0.05 || g.mode === 'look' || g.mode === 'search') && g.mode !== 'down' && g.mode !== 'dazed'; if (!hot && !ask) { this.ui.eye(i, 'none', 0, 0, 0); return; } const p = this.over(g.x, 1.62, g.z); this.ui.eye(i, hot ? 'hot' : 'ask', Math.max(g.notice, g.mode === 'look' ? 0.4 : 0), p.x, p.y); });
    if (r.heat !== this.heat) { this.heat = r.heat; this.sound.setHeat(r.heat); this.ui.alarm(r.heat === 2); }
  }

  // ---------------------------------------------------------------- every frame
  private tick = (now: number): void => {
    if (!this.running) return; this.raf = requestAnimationFrame(this.tick); const t0 = performance.now();
    // Behind the pause menu, the cards and the paper the picture is dimmed and still: keep the tune going, stop drawing.
    if ((this.paused || (this.mode === 'still' && this.ui.covered)) && !this.due) { const gap = this.last ? (now - this.last) / 1000 : 0; this.last = now; this.sound.update(Math.min(gap, 0.25)); this.pacer.hold(now); this.diag?.hold(); return; }
    if (!this.pacer.frame(now)) { this.diag?.frame(now, 0, false); return; }        // at half rate, every other frame is left alone
    const raw = this.last ? (now - this.last) / 1000 : 1 / 60; this.last = now; const dt = Math.min(raw, 0.1); this.frame += (raw * 1000 - this.frame) * 0.06;
    if (this.pacer.ratio !== this.ratio) { this.ratio = this.pacer.ratio; this.due = true; } if (this.due) { this.due = false; this.fit(); }      // resizing clears the picture, so it is done just before drawing
    this.sound.update(dt); this.state.meta.playSeconds += dt; if (this.diag) { this.renderer.info.autoReset = false; this.renderer.info.reset(); }
    if (this.view && this.room) {
      this.advance(dt); if (!this.view) return; this.view.aiming = this.input.aiming && this.mode === 'room'; this.view.update(dt, this.acc / STEP, this.aspect, this.mode === 'room', Math.hypot(this.input.x, this.input.y) > 0.05 ? Math.atan2(this.input.x, this.input.y) : null); if (this.mode === 'room') this.hud(); this.ui.frame(); this.draw(this.view.scene, this.view.cam);
    } else if (this.place) { this.place.update(dt, this.aspect); this.draw(this.place.scene, this.place.cam); }
    this.diag?.frame(now, performance.now() - t0, true);
  };
  /** Shadows are redrawn every other frame: they are soft, and nobody walks fast enough for it to show. */
  private draw(scene: THREE.Scene, cam: THREE.Camera, fresh = false): void { if (fresh || (this.count++ & 1) === 0 || this.lit !== scene) { this.renderer.shadowMap.needsUpdate = true; this.shaded++; } this.lit = scene; this.renderer.render(scene, cam); }
  private advance(dt: number): void {
    const r = this.room!; if (this.mode !== 'room') { this.acc = 0; return; } if (this.hold > 0) { this.hold -= dt; return; }
    this.input.poll(); this.acc += dt;
    while (this.acc >= STEP) {
      this.acc -= STEP; this.view!.remember(); const h = this.hands?.(r), i = this.input;
      if (r.me.hidden && Math.hypot(i.x, i.y) > 0.5) { this.calm += STEP; if (this.calm > 0.28) { this.act = true; this.calm = 0; } } else this.calm = 0;          // pushing the stick climbs out too
      r.step({ x: h?.x ?? i.x, z: h?.z ?? i.y, run: h?.run ?? i.run, act: h ? !!h.act : this.act, toss: h ? !!h.toss : this.toss }); this.act = this.toss = false;
      for (const e of r.drain()) this.react(e); if (this.mode !== 'room') { this.acc = 0; return; }
    }
    const m = r.me; if (r.state === 'on') { const a = r.reach(); if (a?.kind === 'hide') this.teach('locker', 'A locker. Good for getting out of the light.'); else if (a?.kind === 'dig') this.teach('dig', 'This wall is mostly poster. He has a spoon.'); else if (a?.kind === 'fuse') this.teach('fuse', 'The fuse box. Turns off the lights and the cameras.'); if (m.cover) this.teach('cover', 'Nobody can see him in here, if he does not run.'); if (r.stats.time > 7) this.teach('light', 'If he is in their light, he is seen. Keep to the dark.'); }
    if (r.heat === 2) { this.beat -= dt; if (this.beat <= 0) { this.sound.cue('heart'); this.beat = 0.62; } }
  }
  private perfSource() {
    const r = this.renderer, gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), p = this.pacer;
    return { ratio: p.ratio, every: p.every, level: p.level, levels: p.levels.length, vsync: p.vsync, width: gl.drawingBufferWidth, height: gl.drawingBufferHeight, draws: r.info.render.calls, triangles: r.info.render.triangles, programs: r.info.programs?.length ?? 0,
      geometries: r.info.memory.geometries, textures: r.info.memory.textures, shadowShare: this.shaded / Math.max(1, this.count), gpu: ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown', drawn: p.drawn, late: p.late };
  }
  private debug() {
    const g = this; return {
      get ready() { return g.running; }, get state() { return g.state; }, get mode() { return g.mode; }, get paused() { return g.paused; }, get room() { return g.room; }, get view() { return g.view; }, get stops() { return g.stops.map(s => s.def.id); }, get frameMs() { return g.frame; }, get ratio() { return g.ratio; }, get perf() { return g.diag?.report() ?? null; }, get calls() { return g.renderer.info.render.calls; }, get triangles() { return g.renderer.info.render.triangles; },
      play(id: string, mirror = false) { const def = ROOMS.find(r => r.id === id), run = g.state.run; if (!def || !run) return; g.stops[run.index] = { ...g.stops[run.index], def, wing: def.wing, mirror }; void g.enter(); },
      hands(f: Game['hands']) { g.hands = f; }, skip() { if (g.room && g.mode === 'room') { g.room.state = 'out'; void g.through(); } }, fail() { if (g.room && g.mode === 'room') { g.room.state = 'caught'; g.room.caughtBy = 0; g.view!.on({ t: 'caught', g: 0 }); void g.caught(); } },
    };
  }
}
