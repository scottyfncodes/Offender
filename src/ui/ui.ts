// The interface: a few strips of paper over the picture. It shows what it is told and reports what was pressed.
import type { GameState } from '../core/state';
import { TRICKS, UPGRADES, Trick } from '../content/tricks';
import { HUB_LINES, POSTCARDS, headline } from '../content/words';
import { WING_NAME } from '../content/rooms';
import { costOf, LENGTH, Night, Pay } from '../sim/run';
import { icon } from './icons';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const NOODLE = icon('noodle');

export class Ui {
  private hud = $('hud'); private over = $('over'); private act = $<HTMLButtonElement>('h-act'); private banner = $('banner'); private hint = $('h-hint'); private stick = $('h-stick'); private marks = $('marks'); private run = $('h-run'); private toss = $('h-toss'); private line = $('line');
  private label: string | null = null; private hintT = 0; private bannerT = 0; private eyes: { el: HTMLElement; b: HTMLElement; k: string; v: number }[] = []; private barks: { el: HTMLElement; until: number; at: () => { x: number; y: number }; rise: number; born: number; who: number }[] = []; private shown = { n: -1, e: '', m: -1, w: -1 }; private lineDone: () => void = () => {};
  onAct: () => void = () => {}; onMenu: () => void = () => {};

  constructor() {
    for (const el of document.querySelectorAll<HTMLElement>('[data-icon]')) el.innerHTML = icon(el.dataset.icon!);
    this.act.addEventListener('pointerdown', e => { e.preventDefault(); this.onAct(); }); this.act.addEventListener('click', e => { if (e.detail === 0) this.onAct(); });
    $('h-menu').addEventListener('click', () => this.onMenu()); this.line.addEventListener('click', () => this.lineDone());
  }
  // ---------------------------------------------------------------- while he is out
  play(on: boolean): void { this.hud.hidden = !on; if (!on) { this.action(null); this.say(null); this.clearMarks(); this.alarm(false); } }
  place(text: string): void { $('h-place').textContent = text; }
  goal(text: string, done = false): void { const g = $('h-goal'); g.textContent = text; g.classList.toggle('done', done); }
  counts(noodles: number, excuses: number, most: number, marbles: number): void {
    const s = this.shown, bump = (id: string) => { const e = $(id); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };
    if (noodles !== s.n) { $('h-noodles').querySelector('b')!.textContent = String(noodles); if (s.n >= 0) bump('h-noodles'); s.n = noodles; }
    const e = excuses + '/' + most; if (e !== s.e) { $('h-excuses').innerHTML = most ? Array.from({ length: Math.min(6, Math.max(most, excuses)) }, (_, i) => icon('excuse').replace('<svg', `<svg class="${i < excuses ? '' : 'gone'}"`)).join('') : 'No excuses'; if (s.e) bump('h-excuses'); s.e = e; }
    if (marbles !== s.m) { this.toss.querySelector('b')!.textContent = String(marbles); this.toss.classList.toggle('none', marbles === 0); s.m = marbles; }
  }
  wind(v: number, out: boolean, held: boolean): void { const q = Math.round(v * 50) / 50; if (q !== this.shown.w) { this.run.style.setProperty('--w', String(q)); this.shown.w = q; } this.run.classList.toggle('out', out); this.run.classList.toggle('held', held); }
  action(label: string | null): void { if (label === this.label) return; this.label = label; this.act.hidden = !label; if (label) { this.act.querySelector('b')!.textContent = label; this.act.style.animation = 'none'; void this.act.offsetWidth; this.act.style.animation = ''; } }
  say(text: string | null, secs = 4.5): void { clearTimeout(this.hintT); if (text) this.hint.textContent = text; this.hint.classList.toggle('on', !!text); if (text) this.hintT = window.setTimeout(() => this.hint.classList.remove('on'), secs * 1000); }
  show(big: string, small = '', stamp = false, secs = 1.7): void { clearTimeout(this.bannerT); this.banner.querySelector('b')!.textContent = big; this.banner.querySelector('span')!.textContent = small; this.banner.className = 'banner'; void this.banner.offsetWidth; this.banner.className = 'banner on' + (stamp ? ' stamped' : ''); this.bannerT = window.setTimeout(() => this.banner.classList.remove('on'), secs * 1000); }
  stickAt(on: boolean, ox: number, oy: number, dx: number, dy: number): void { this.stick.classList.toggle('on', on); if (on) { this.stick.style.transform = `translate(${ox}px, ${oy}px)`; (this.stick.firstElementChild as HTMLElement).style.transform = `translate(${dx}px, ${dy}px)`; } }
  alarm(on: boolean): void { $('alarm').classList.toggle('on', on); }
  flash(): void { const f = $('flash2'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  async gate(mid: () => void | Promise<void>): Promise<void> { const g = $('gate'); g.classList.add('shut'); await wait(430); await mid(); await wait(60); g.classList.remove('shut'); }

  /** The mark over a guard's head: how sure he is. */
  eye(i: number, kind: 'none' | 'ask' | 'hot', v: number, x: number, y: number): void {
    let e = this.eyes[i]; if (!e) { const el = document.createElement('div'); el.className = 'eye'; el.hidden = true; el.innerHTML = '<b>?</b>'; this.marks.append(el); e = this.eyes[i] = { el, b: el.firstElementChild as HTMLElement, k: 'none', v: -1 }; }
    if (kind !== e.k) { e.k = kind; e.el.hidden = kind === 'none'; e.el.classList.toggle('hot', kind === 'hot'); e.b.textContent = kind === 'hot' ? '!' : '?'; } if (kind === 'none') return;
    const q = Math.round(v * 24) / 24; if (q !== e.v) { e.v = q; e.el.style.setProperty('--v', String(q)); }
    x = Math.max(22, Math.min(innerWidth - 22, x)); y = Math.max(104, Math.min(innerHeight - 8, y));          // somebody off the edge of the picture still gets his mark
    e.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
  bark(text: string, at: () => { x: number; y: number }, kind: '' | 'loud' | 'me' | 'plus' = '', secs = 1.6, who = -1): void { if (who >= 0 || kind === 'me') for (const b of this.barks) if (kind === 'me' ? b.el.classList.contains('me') : b.who === who) b.until = 0;          // one thing at a time each
     const el = document.createElement('div'); el.className = kind === 'plus' ? 'plus' : `bark ${kind}`; el.textContent = text; this.marks.append(el); this.barks.push({ el, until: performance.now() + secs * 1000, at, rise: kind === 'plus' ? 40 : 6, born: performance.now(), who }); if (this.barks.length > 9) { this.barks.shift()!.el.remove(); } }
  frame(): void { const now = performance.now(), W = innerWidth; for (let i = this.barks.length - 1; i >= 0; i--) { const b = this.barks[i]; if (now > b.until) { b.el.remove(); this.barks.splice(i, 1); continue; } const p = b.at(), w = b.el.offsetWidth, x = Math.max(6, Math.min(W - w - 6, p.x - w / 2)); b.el.style.transform = `translate(${x.toFixed(1)}px, ${(p.y - (b.who >= 0 ? 66 : 40) - b.rise * Math.min(1, (now - b.born) / 500)).toFixed(1)}px)`; } }
  clearMarks(): void { this.marks.replaceChildren(); this.eyes = []; this.barks = []; this.shown = { n: -1, e: '', m: -1, w: -1 }; }

  // ---------------------------------------------------------------- paper over it
  private open(cls: string, html: string): void { this.over.className = 'over ' + cls; this.over.innerHTML = html; this.over.hidden = false; this.over.scrollTop = 0; }
  close(): void { this.over.hidden = true; this.over.replaceChildren(); }
  get covered(): boolean { return !this.over.hidden; }
  /** Resolves with the data-k of the button that was pressed. */
  private asked(focus = false): Promise<string> { return new Promise(done => { const on = (e: Event) => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-k]'); if (!b || b.disabled) return; this.over.removeEventListener('click', on); removeEventListener('keydown', digit); done(b.dataset.k!); };
    const digit = (e: KeyboardEvent) => { if (/^[1-4]$/.test(e.key)) this.over.querySelectorAll<HTMLButtonElement>('.card')[+e.key - 1]?.click(); };          // 1, 2, 3 pick a card
    this.over.addEventListener('click', on); addEventListener('keydown', digit); if (focus) setTimeout(() => { if (!this.over.contains(document.activeElement)) this.over.querySelector<HTMLButtonElement>('button[data-k]')?.focus({ preventScroll: true }); }, 700); }); }

  pick(s: GameState, pay: Pay | null, nextName: string): Promise<string> {
    const run = s.run!, offers = run.offer!.map(id => TRICKS.find(t => t.id === id)!).filter(Boolean), li = (t: string, good = false) => `<li${good ? ' class="good"' : ''}>${t}</li>`;
    const card = (t: Trick) => { const n = run.tricks[t.id] ?? 0; return `<button type="button" class="card r${t.rarity}" data-k="${t.id}"><span class="ic">${icon(t.id)}</span><b>${t.name}</b><p>${t.text}</p><em>${t.say}</em>${n ? `<span class="tag">Have ${n}</span>` : !s.seen['t.' + t.id] ? '<span class="tag">New</span>' : ''}</button>`; };
    this.open('dim', `<div class="mid wide"><h2>${pay ? pay.isClean ? 'Never seen' : 'Through' : 'Pick a trick'}</h2>
      ${pay ? `<ul class="pay">${li(`${NOODLE} +${pay.found}`)}${pay.isClean ? li(`Clean${pay.streak > 1 ? ' x' + pay.streak : ''} +${pay.clean}`, true) : ''}${pay.swift ? li(`Brisk +${pay.swift}`) : ''}${pay.all ? li('Every noodle +5', true) : ''}</ul>` : ''}
      <p class="sub">Take one. Next: ${nextName}.</p><div class="cards">${offers.map(card).join('')}</div>${this.owned(run.tricks)}</div>`);
    return this.asked();
  }
  private owned(t: Record<string, number>): string { const k = Object.keys(t); return k.length ? `<div class="owned" aria-label="Tricks he has">${k.map(id => `<span title="${TRICKS.find(q => q.id === id)?.name ?? ''}">${icon(id)}${t[id] > 1 ? `<i>${t[id]}</i>` : ''}</span>`).join('')}</div>` : ''; }

  hub(s: GameState, level: number, today: string, seed: number): Promise<string> {
    const cheapest = Math.min(...UPGRADES.map(u => costOf(s, u.id) ?? Infinity)), done = s.daily.date === today;
    this.open('hub', `<div class="top"><span class="chip">${NOODLE}<b>${s.noodles}</b></span><span class="chip">Night ${s.night}</span><span class="chip">${s.sentence} years</span></div>
      <div class="foot-in"><p class="note">${HUB_LINES[seed % HUB_LINES.length]}</p>
      <button type="button" class="btn go" data-k="go"><b>${s.run ? 'Carry on' : 'Break out'}</b><span>${s.run ? `Room ${s.run.index + 1} of ${LENGTH}, ${s.run.excuses} excuse${s.run.excuses === 1 ? '' : 's'} left` : s.best.depth ? `Best so far: ${s.escapes ? 'out' : `room ${s.best.depth + 1} of ${LENGTH}`}${s.best.fastest ? ' in ' + clock(s.best.fastest) : ''}` : 'Ten rooms. One gate.'}</span></button>
      ${s.level > 0 && !s.run ? `<div class="level"><button class="chip" type="button" data-k="less" ${level <= 0 ? 'disabled' : ''} aria-label="Lower security">-</button><span class="chip">Security ${level}</span><button class="chip" type="button" data-k="more" ${level >= s.level ? 'disabled' : ''} aria-label="Raise security">+</button></div>` : ''}
      <div class="trio"><button type="button" class="btn${cheapest <= s.noodles ? ' dot' : ''}" data-k="shop"><b>Walt</b><span>For sale</span></button><button type="button" class="btn" data-k="daily" ${s.run ? 'disabled style="opacity:.45"' : ''}><b>Tonight</b><span>${done ? s.daily.out ? 'Got out' : `Room ${s.daily.depth + 1}` : 'Same for all'}</span></button><button type="button" class="btn" data-k="book"><b>Book</b><span>${s.postcards.length} of ${POSTCARDS.length}</span></button></div></div>`);
    return this.asked(true);
  }
  shop(s: GameState): Promise<string> {
    const y = this.over.scrollTop, again = this.over.classList.contains('walt');
    this.open('dim walt', `<div class="mid wide"><h2>Walt has a few things</h2><p class="sub">Yours for good. He takes noodles.</p><span class="chip">${NOODLE}<b>${s.noodles}</b></span><div class="shop">${UPGRADES.map(u => { const n = s.upgrades[u.id] ?? 0, c = costOf(s, u.id); return `<div class="ware"><b>${u.name}<span class="pips" aria-label="${n} of ${u.cost.length}">${u.cost.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></b><p>${u.text(n)}</p><em>${u.say}</em><button type="button" class="price" data-k="buy:${u.id}" ${c === null || c > s.noodles ? 'disabled' : ''} aria-label="Buy ${u.name}">${c === null ? 'Sold' : NOODLE + c}</button></div>`; }).join('')}</div><div class="after"><button type="button" class="btn go" style="grid-column:1/-1" data-k="back"><b>Thank you, Walt</b><span>Back to the cell</span></button></div></div>`);
    if (again) this.over.scrollTop = y; return this.asked();
  }
  book(s: GameState): Promise<string> {
    const got = POSTCARDS.filter(p => s.postcards.includes(p.id)), last = got[got.length - 1];
    this.open('dim', `<div class="mid"><article class="book"><p class="kicker">The Book of Freedom</p><h2>Places I have been</h2>${last ? `<div class="post">${icon(last.art)}<div><b>${last.name}</b>${last.text}</div></div>` : '<div class="blank">Nothing yet.<br>One page for every time I get out.</div>'}
      <div class="cards3">${POSTCARDS.map(p => s.postcards.includes(p.id) ? `<div class="pc" title="${p.name}: ${p.text}">${icon(p.art)}</div>` : '<div class="pc none">?</div>').join('')}</div>
      <p class="tot">Out ${s.escapes} time${s.escapes === 1 ? '' : 's'}. Furthest: ${s.escapes ? 'the pond' : `room ${s.best.depth + 1}`}. Longest run of clean rooms: ${s.best.streak}.${s.best.fastest ? ` Quickest: ${clock(s.best.fastest)}.` : ''}</p></article><div class="after"><button type="button" class="btn go wide2" style="background:#ffc94f;color:#1c1c1c" data-k="back"><b>Close the book</b></button></div></div>`); return this.asked();
  }
  paper(s: GameState, n: Night, seed: number, photo: string): Promise<string> {
    const h = headline(n, seed), t = n.tally, card = POSTCARDS.find(p => p.id === n.postcard), f = (k: string, v: string | number) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    this.open('dim', `<div class="mid"><article class="gazette press"><div class="name"><span>The Mossgate Gazette</span><span>No. ${4000 + s.night}</span></div><h2>${h.head}</h2>${photo ? `<div class="photo"><img src="${photo}" alt="${n.out ? 'A man on a bench, from behind.' : 'The moment of capture.'}"></div>` : '<img src="/art/gazette.webp" width="1280" height="840" alt="Block print of a man behind bars.">'}<p>${h.body}</p>
      <div class="track" aria-label="Room ${Math.min(n.depth + 1, LENGTH)} of ${LENGTH}">${Array.from({ length: LENGTH }, (_, i) => `<i class="${i < n.depth ? 'on' : i === n.depth ? 'here' : ''}"></i>`).join('')}</div>
      <dl class="facts">${f('Got to', n.out ? 'Outside' : WING_NAME[n.wing])}${f('Time', clock(t.time))}${f('Noodles', '+' + n.noodles)}${f('Clean rooms', t.clean)}${f('Excuses used', t.excuses)}${f('Sentence', `+${n.added} year${n.added === 1 ? '' : 's'}`)}</dl>
      ${n.record ? '<h3>Personal best</h3>' : ''}${card ? `<div class="post">${icon(card.art)}<div><b>${card.name}</b>${card.text}</div></div>` : ''}<h3>${h.side}</h3><p>${h.sideBody}</p></article>
      <div class="after"><button type="button" class="btn go" data-k="again"><b>${n.out ? 'Do it again' : 'One more night'}</b><span>${n.out && s.level > n.level && !n.daily ? `Security ${s.level} now` : `Night ${s.night}`}</span></button><button type="button" class="btn" data-k="cell"><b>Cell</b><span>${s.noodles} noodle${s.noodles === 1 ? '' : 's'}</span></button><button type="button" class="btn" data-k="share"><b>Send</b><span>Boast</span></button></div></div>`);
    return this.asked(true);
  }
  shareText(n: Night): string { const bar = Array.from({ length: LENGTH }, (_, i) => i < n.depth ? '\u2b1b' : i === n.depth ? '\ud83d\udfe5' : '\u2b1c').join(''); return `offender${n.daily ? ' \u00b7 tonight, ' + n.daily : ''}\n${bar}\n${n.out ? `Out in ${clock(n.tally.time)}, ${n.tally.clean} clean` : `Caught in ${n.room}`}`; }
  pause(s: GameState, out: boolean): Promise<string> {
    this.open('dim', `<div class="mid"><div class="menu-sheet"><div class="who">Form 4 · Pause</div><button type="button" class="btn go" data-k="on"><b>Carry on</b><span>Nobody has noticed</span></button><div class="two"><button type="button" class="btn" data-k="sound"><b>Sound</b><span>${s.settings.sound ? 'On' : 'Off'}</span></button><button type="button" class="btn" data-k="music"><b>Music</b><span>${s.settings.music ? 'On' : 'Off'}</span></button></div>
      ${out ? '<button type="button" class="btn" data-k="quit"><b>Give himself up</b><span>Ends the night. Noodles are kept</span></button>' : ''}<button type="button" class="btn" data-k="title"><b>Back to the title</b><span>Picks up at the start of this room</span></button>${out ? this.owned(s.run?.tricks ?? {}) : ''}</div></div>`); return this.asked(true);
  }
  /** A line on a strip of paper. Moves on by itself, or when tapped. */
  tell(text: string, secs: number): Promise<void> { return new Promise(done => { this.line.textContent = text; this.line.hidden = false; const end = () => { clearTimeout(t); this.line.hidden = true; this.lineDone = () => {}; done(); }, t = window.setTimeout(end, secs * 1000); this.lineDone = end; }); }
}
