// The game: one small place, inhabited. This file only joins things up. The rules are in sim/, the
// words in content/, the pictures in world/, and none of those knows about the others.
import * as THREE from 'three';
import { GameState } from './core/state';
import { save, Store } from './core/save';
import { step, steer, Body, FEEL } from './sim/move';
import { act as doAct, Effect } from './sim/act';
import { solids, portals, doorOpen, inCell, DOYLE, WALT, WINDOW } from './content/layout';
import { nearby, Place } from './content/places';
import * as L from './content/lines';
import { buildSet, CellSet } from './world/set';
import { makeNorman, makeDoyle, makeWalt, animate, gesture, Puppet } from './world/puppet';
import { makeSkies } from './world/sky';
import { makeLights, applyLight, Lights } from './world/light';
import { Director } from './world/camera';
import { Pacer } from './world/pacer';
import { Input } from './input/input';
import { Sound } from './audio/audio';
import { Hud } from './ui/hud';
import { gazette, book } from './ui/documents';
import { Diagnostics, perfOptions } from './ui/diagnostics';

type Mode = 'play' | 'talk' | 'doc' | 'look' | 'rest' | 'pause';
const CUT = ['front', 'door', 'ceiling', 'corrCeil'];
const ROT = new Set([3, 6, 7, 8, 9, 10, 11, 13, 14, 17]);           // which of the shadow signature's values are angles
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const turn = (a: number, b: number, max: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + Math.max(-max, Math.min(max, d)); };

export class Game {
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private set: CellSet; private lights: Lights;
  private skies = makeSkies(); private director = new Director();
  private norman: Puppet; private doyle: Puppet; private walt: Puppet;
  private body: Body; private mode_: Mode = 'play'; private before: Mode = 'play';
  private place: Place | null = null; private face: { x: number; z: number } | null = null; private other: { x: number; y: number; z: number } | null = null;
  private basis = { x: 0, z: -1 }; private held = false; private lookSince = 0;
  private raf = 0; private last = 0; private running = false; private saveIn = 2; private moved = false;
  private ratio: number; private pacer: Pacer; private diag: Diagnostics | null = null; private frame = 16; private drewLast = true; private doorX = 0;
  private shadowNow = new Float32Array(20); private shadowThen = new Float32Array(20).fill(NaN); private shadowForce = true; private shadowFrames = 0; private shadowDrawn = 0; private perk = 0; private tiptoe = 0; private resizeDue = false;

  constructor(private canvas: HTMLCanvasElement, private state: GameState, private store: Store, private hud: Hud, private input: Input, private sound: Sound, private onLeave: () => void) {
    const coarse = matchMedia('(pointer: coarse)').matches;
    const perf = perfOptions(location.search);
    this.pacer = new Pacer(Math.min(devicePixelRatio || 1, 2), perf && (perf.ratio || perf.every) ? { ratio: perf.ratio, every: perf.every } : null);
    this.ratio = this.pacer.ratio;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping;          // keeps the palette's own colours; filmic curves grey them
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;                    // the set is still: the sun's shadows are redrawn only when something in them moves
    this.set = buildSet(this.skies[state.time]); this.scene.add(this.set.root);
    this.lights = makeLights(this.scene, coarse ? 1024 : 2048);
    this.norman = makeNorman(); this.doyle = makeDoyle(); this.walt = makeWalt();
    for (const p of [this.doyle, this.walt]) p.root.traverse(o => { o.castShadow = false; });   // they stand where the sun never reaches
    this.doyle.root.position.set(DOYLE.x, 0, DOYLE.z); this.doyle.root.rotation.y = DOYLE.yaw;
    this.walt.root.position.set(WALT.x, -0.13, WALT.z); this.walt.root.rotation.y = WALT.yaw;
    this.scene.add(this.norman.root, this.doyle.root, this.walt.root);
    this.body = { x: state.norman.x, z: state.norman.z, vx: 0, vz: 0, yaw: state.norman.yaw };
    this.doorX = doorOpen(state) ? 1.02 : 0;
    this.relight();
    this.prewarm();
    if (perf) this.diag = new Diagnostics(() => this.perfSource(), perf);

    input.onAct = () => this.act();
    input.onBack = () => this.back();
    input.onStick = (on, ox, oy, dx, dy) => hud.stickAt(on && this.mode === 'play', ox, oy, dx, dy);
    hud.onAct = () => this.act(); hud.onMenu = () => this.pause(true); hud.onResume = () => this.pause(false);
    hud.onSound = () => { this.state = { ...this.state, settings: { sound: !this.state.settings.sound } }; this.sound.setOn(this.state.settings.sound); hud.setSound(this.state.settings.sound); this.persist(); };
    hud.onTitle = () => { this.pause(false); this.stop(); this.onLeave(); };
    addEventListener('resize', this.resize); this.fit();
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.persist(); else this.last = 0; });
    addEventListener('pagehide', () => this.persist());
    (window as any).__game = this.debug();
  }

  /** What he is doing. Input follows it at once, not at the next frame, so a drag begun the moment a paper is put down is not lost. */
  private get mode(): Mode { return this.mode_; }
  private set mode(m: Mode) { this.mode_ = m; this.input.enabled = m === 'play' || m === 'look'; }

  // ---------------------------------------------------------------- starting and stopping
  start(firstTime: boolean): void {
    this.running = true; this.last = 0; this.director.snap();
    this.hud.setTime(`${L.TIME_NAME[this.state.time]} · Day ${this.state.day}`); this.hud.setSound(this.state.settings.sound);
    this.sound.setScene(this.state.time, this.state.cell.radioOn);
    this.hud.showHint(matchMedia('(pointer: coarse)').matches ? 'Drag anywhere to walk' : 'W A S D to walk · E to act');
    if (firstTime) setTimeout(() => this.hud.say(L.WELCOME), 1600);
    this.update(1 / 60); this.draw();                                               // the first picture is made while the screen is still dark
    this.raf = requestAnimationFrame(this.tick);
  }
  stop(): void { this.running = false; cancelAnimationFrame(this.raf); this.persist(); this.input.clear(); }
  private persist(): void { this.state = { ...this.state, norman: { x: this.body.x, z: this.body.z, yaw: this.body.yaw } }; save(this.store, this.state); }
  private resize = (): void => { this.resizeDue = true; };
  private fit(): void {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false);
  }
  private relight(): void {
    const s = this.set; this.shadowForce = true;
    applyLight(this.lights, this.state.time, this.state.cell.lampOn, this.renderer, this.scene,
      { sky: s.sky.material, lampGlow: s.lampGlow.material, corridorGlow: s.corridorGlow, waltGlow: s.waltGlow, endGlow: s.endGlow }, this.skies);
  }

  // ---------------------------------------------------------------- doing things
  private pause(on: boolean): void {
    if (on && this.mode === 'pause') return;
    if (on) { this.before = this.mode; this.mode = 'pause'; this.input.clear(); this.persist(); } else if (this.mode === 'pause') this.mode = this.before;
    this.hud.showMenu(on);
  }
  private back(): void {
    if (this.hud.reading) this.hud.closeDocument(); else if (this.mode === 'look') this.mode = 'play'; else if (this.mode === 'pause') this.pause(false); else if (this.mode === 'play') this.pause(true);
  }
  private act(): void {
    if (this.mode === 'talk') { this.hud.advanceTalk(); return; }
    if (this.mode === 'doc') { this.hud.closeDocument(); return; }
    if (this.mode === 'look') { if (performance.now() - this.lookSince > 500) this.mode = 'play'; return; }
    if (this.mode !== 'play' || !this.place) return;
    const p = this.place;
    this.face = { x: p.lookX, z: p.lookZ };
    const out = doAct(this.state, p.id);
    const lampWas = this.state.cell.lampOn;
    const resting = out.effects.find((e): e is Extract<Effect, { kind: 'rest' }> => e.kind === 'rest');
    if (resting) { void this.rest(out.state, resting); return; }
    this.state = out.state;
    for (const e of out.effects) this.show(e, p);
    if (this.state.cell.lampOn !== lampWas) this.relight();
    this.sound.setScene(this.state.time, this.state.cell.radioOn);
    this.hud.setAction(null); this.place = null;
    this.persist();
  }
  private show(e: Effect, p: Place): void {
    switch (e.kind) {
      case 'say': this.hud.say(e.text); break;
      case 'gesture': gesture(this.norman, e.name); if (e.name === 'water') this.perk = 1; break;
      case 'sound': this.sound.cue(e.name); break;
      case 'look': this.mode = 'look'; this.lookSince = performance.now(); break;
      case 'document': this.mode = 'doc'; this.hud.say(null); void this.hud.document(e.doc === 'gazette' ? gazette(this.state) : book(this.state)).then(() => { this.mode = 'play'; this.sound.cue('page'); }); break;
      case 'talk': {
        this.mode = 'talk'; this.hud.say(null); this.input.clear();
        this.other = { x: p.lookX, y: p.lookY, z: p.lookZ };
        gesture(e.who === 'doyle' ? this.doyle : this.walt, 'nod');
        void this.hud.talk(e.talk).then(() => { this.mode = 'play'; this.other = null; });
        break;
      }
      case 'rest': break;
    }
  }
  /** Time passes only because he lets it. The world changes while the screen is dark. */
  private async rest(next: GameState, e: Extract<Effect, { kind: 'rest' }>): Promise<void> {
    this.mode = 'rest'; this.input.clear(); this.hud.say(null); this.hud.setAction(null); this.hud.quiet(true);
    gesture(this.norman, 'bend'); this.sound.cue('card');
    await this.hud.passTime(e.card, `Day ${e.day}`, () => {
      this.state = next; this.relight(); this.doorX = doorOpen(next) ? 1.02 : 0; this.set.door.position.x = this.doorX;
      this.sound.setScene(next.time, next.cell.radioOn); if (next.time === 'night') this.sound.cue('rattle');
      this.hud.setTime(`${L.TIME_NAME[next.time]} · Day ${next.day}`);
      this.body = { ...this.body, x: -0.2, z: 0.62, vx: 0, vz: 0, yaw: Math.PI * 0.35 }; this.director.snap();
      this.persist();
    });
    this.hud.quiet(false); this.mode = 'play'; this.hud.say(e.line);
  }

  // ---------------------------------------------------------------- every frame
  private tick = (now: number): void => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.tick);
    const t0 = performance.now();
    // Behind a document or the pause menu the picture is dimmed and still: keep the world ticking, stop drawing it.
    if ((this.mode === 'doc' || this.mode === 'pause') && !this.resizeDue) {
      const raw = this.last ? (now - this.last) / 1000 : 1 / 60; this.last = now;
      this.update(Math.min(raw, 0.25)); this.pacer.hold(now); this.diag?.hold(); this.drewLast = false;
      return;
    }
    if (!this.pacer.frame(now)) { this.diag?.frame(now, 0, false); return; }        // at half rate, every other frame is left alone
    const raw = this.last ? (now - this.last) / 1000 : 1 / 60; this.last = now;
    const dt = Math.min(raw, 0.25);                 // a slow frame is still the same length of time: he never walks in slow motion
    if (this.pacer.ratio !== this.ratio) { this.ratio = this.pacer.ratio; this.resizeDue = true; }
    if (this.resizeDue) { this.resizeDue = false; this.fit(); }      // resizing clears the picture, so it is done just before drawing, never after
    this.update(dt); this.draw();
    if (this.drewLast) this.frame += (raw * 1000 - this.frame) * 0.06;
    this.drewLast = true;
    this.diag?.frame(now, performance.now() - t0, true);
  };

  private draw(): void {
    this.shadowFrames++;
    if (this.shadowDirty()) { this.renderer.shadowMap.needsUpdate = true; this.shadowDrawn++; }
    if (this.diag) { this.renderer.info.autoReset = false; this.renderer.info.reset(); }   // count the shadow pass too
    this.renderer.render(this.scene, this.director.cam);
  }

  /** Has anything that throws a shadow in the sunlight moved since the shadows were last drawn? Breathing does not count. */
  private shadowDirty(): boolean {
    const n = this.norman, v = this.shadowNow, w = this.shadowThen; let i = 0;
    v[i++] = n.root.position.x; v[i++] = n.root.position.y; v[i++] = n.root.position.z; v[i++] = n.root.rotation.y;
    v[i++] = n.body.position.x; v[i++] = n.body.position.y; v[i++] = n.body.rotation.z; v[i++] = n.torso.rotation.x;
    v[i++] = n.head.rotation.x; v[i++] = n.head.rotation.y; v[i++] = n.head.rotation.z; v[i++] = n.arms.rotation.x; v[i++] = n.arms.position.z;
    v[i++] = n.legL?.rotation.x ?? 0; v[i++] = n.legR?.rotation.x ?? 0;
    v[i++] = this.set.door.position.x; v[i++] = this.set.plant.scale.x; v[i++] = this.set.plant.rotation.z;   // the radio is out of the sun
    // A texel of the shadow map is about 1.6 cm. Under 3 mm of movement, or a hundredth of a radian, nobody could see the difference.
    let moved = this.shadowForce;
    for (let k = 0; k < i && !moved; k++) if (!(Math.abs(v[k] - w[k]) <= (ROT.has(k) ? 0.01 : 0.003))) moved = true;
    if (moved) { w.set(v); this.shadowForce = false; }
    return moved;
  }

  /** Every combination of lights the room can be in is compiled now, behind the dark, so switching the lamp never stalls a frame. */
  private prewarm(): void {
    const { lamp, fill } = this.lights, was = [lamp.visible, fill.visible];
    for (const [a, b] of [[true, true], [false, true], [false, false]]) { lamp.visible = a; fill.visible = b; this.renderer.compile(this.scene, this.director.cam); }
    lamp.visible = was[0]; fill.visible = was[1];
  }

  private update(dt: number): void {
    const s = this.state, inp = this.input;
    inp.enabled = this.mode === 'play' || this.mode === 'look'; inp.poll();
    let ix = 0, iz = 0;
    const pushing = Math.hypot(inp.x, inp.y) > 0.01;
    if (this.mode === 'look' && pushing && performance.now() - this.lookSince > 500) this.mode = 'play';
    if (this.mode === 'play' && pushing) {
      if (!this.held) { this.basis = this.director.forward(); this.held = true; }          // "up" keeps its meaning for as long as the stick is held
      ix = -this.basis.z * inp.x + this.basis.x * inp.y; iz = this.basis.x * inp.x + this.basis.z * inp.y;
      ({ x: ix, z: iz } = steer(this.body, ix, iz, portals(s)));                         // a doorway he is heading for, he goes through
      this.face = null;
      if (!this.moved) { this.moved = true; this.hud.showHint(null); }
    } else this.held = false;
    for (let left = dt, walls = solids(s); left > 1e-6; left -= 1 / 30) this.body = step(this.body, ix, iz, Math.min(left, 1 / 30), walls);
    if (this.face && !pushing) this.body.yaw = turn(this.body.yaw, Math.atan2(this.face.x - this.body.x, this.face.z - this.body.z), FEEL.turnRate * 0.7 * dt);
    const b = this.body, cell = inCell(b.z), speed = Math.hypot(b.vx, b.vz);

    if (!cell && !s.seen.corridor && this.mode === 'play') { this.state = { ...s, seen: { ...s.seen, corridor: true } }; this.hud.say(L.CORRIDOR_FIRST); }

    // what is within reach
    const place = this.mode === 'play' ? nearby(this.state, b.x, b.z) : null;
    if (this.mode === 'look') { this.place = null; this.hud.setAction('Step back'); }               // there is always a visible way back
    else if (place !== this.place) { this.place = place; this.hud.setAction(place ? place.label(this.state) : null); if (place) this.sound.cue('tick'); }
    else this.hud.setAction(place ? place.label(this.state) : null);

    // the people
    const n = this.norman;
    this.tiptoe = damp(this.tiptoe, this.mode === 'look' ? 1 : 0, 6, dt);
    n.root.position.set(b.x, this.tiptoe * 0.07, b.z); n.root.rotation.y = b.yaw;
    const nd = Math.hypot(b.x - DOYLE.x, b.z - DOYLE.z), nw = Math.hypot(b.x - WALT.x, b.z - WALT.z);
    const interest = this.other ?? (place ? { x: place.lookX, y: place.lookY, z: place.lookZ } : nd < 3 ? { x: DOYLE.x, y: 1.5, z: DOYLE.z } : null);
    let lead = 0;
    if (ix || iz) { lead = Math.atan2(ix, iz) - b.yaw; while (lead > Math.PI) lead -= Math.PI * 2; while (lead < -Math.PI) lead += Math.PI * 2; }
    if (animate(n, dt, { speed, look: interest, still: this.mode !== 'play' && this.mode !== 'look', lead })) this.sound.step(!cell);
    const head = { x: b.x, y: 1.5, z: b.z };
    animate(this.doyle, dt, { speed: 0, look: nd < 3.2 ? head : null, still: true });
    animate(this.walt, dt, { speed: 0, look: nw < 3.4 && !cell ? head : null, still: true });

    // small lives of things
    this.perk = Math.max(0, this.perk - dt * 0.5);
    const pl = this.set.plant; pl.scale.setScalar(1 + 0.05 * (s.cell.plantWatered ? 1 : 0) + 0.06 * Math.sin(this.perk * 18) * this.perk); pl.rotation.z = 0.05 * Math.sin(this.perk * 14) * this.perk;
    this.set.radio.scale.y = s.cell.radioOn ? 1 + 0.02 * Math.sin(performance.now() / 110) : 1;
    this.doorX = damp(this.doorX, doorOpen(s) ? 1.02 : 0, 4, dt); this.set.door.position.x = this.doorX;

    // the camera, and the walls that step aside for it
    this.director.set(this.mode === 'talk' && this.other ? 'talk' : this.mode === 'look' ? 'look' : cell ? 'raised' : 'behind');
    this.director.update(dt, { x: b.x, z: b.z, yaw: b.yaw, vx: b.vx, vz: b.vz, other: this.other }, this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight));
    const cut = this.director.cut();
    for (const k of CUT) { const m = this.set.parts.get(k); if (m) m.material.fade.value = damp(m.material.fade.value, 1 - cut, 5, dt); }
    this.set.tubes.visible = (this.set.parts.get('corrCeil')?.material.fade.value ?? 1) > 0.5;

    // sound follows him
    this.sound.update(dt, !cell, cell ? Math.max(0, 1 - Math.hypot(b.x, b.z - WINDOW.z) / 3.2) : 0, cell ? Math.max(0, 1 - Math.hypot(b.x + 1.17, b.z + 0.38) / 3) : 0.05);

    this.state.meta.playSeconds += dt;
    this.saveIn -= dt; if (this.saveIn <= 0) { this.saveIn = 3; if (this.mode === 'play') this.persist(); }
  }

  private perfSource() {
    const r = this.renderer, gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'), p = this.pacer;
    return { ratio: p.ratio, every: p.every, level: p.level, levels: p.levels.length, vsync: p.vsync, width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
      draws: r.info.render.calls, triangles: r.info.render.triangles, programs: r.info.programs?.length ?? 0, geometries: r.info.memory.geometries, textures: r.info.memory.textures,
      shadowShare: this.shadowDrawn / Math.max(1, this.shadowFrames), gpu: ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'unknown', drawn: p.drawn, late: p.late };
  }

  private debug() {
    const g = this;
    return {
      get ready() { return g.running; }, get state() { return g.state; }, get mode() { return g.mode; }, get shot() { return g.director.shot; },
      get body() { return g.body; }, get place() { return g.place?.id ?? null; }, get frameMs() { return g.frame; }, get ratio() { return g.ratio; }, get perf() { return g.diag?.report() ?? null; },
      get calls() { return g.renderer.info.render.calls; }, get triangles() { return g.renderer.info.render.triangles; },
      teleport(x: number, z: number, yaw = 0) { g.body = { x, z, vx: 0, vz: 0, yaw }; },
      act() { g.act(); },
      gesture(name: 'sip' | 'water' | 'bend' | 'reach' | 'nod') { gesture(g.norman, name); },
    };
  }
}
