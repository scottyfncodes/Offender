// The interface: a chip that says when it is, one button that says what he can do, a strip of paper
// for what happens, a form for conversations, and the two documents. Nothing else.
import type { Talk, Reply } from '../content/lines';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

export class Hud {
  private hud = $('hud'); private time = $('h-time'); private act = $<HTMLButtonElement>('h-act'); private caption = $<HTMLButtonElement>('h-caption');
  private stick = $('h-stick'); private hint = $('h-hint'); private talkEl = $('talk'); private doc = $('doc'); private menu = $('menu'); private fadeEl = $('fade'); private card = $('fade-card');
  private capTimer = 0; private label = '';
  onAct: () => void = () => {}; onMenu: () => void = () => {}; onResume: () => void = () => {}; onSound: () => void = () => {}; onTitle: () => void = () => {};
  private closeDoc: () => void = () => {};

  constructor() {
    this.act.addEventListener('click', () => this.onAct());
    this.caption.addEventListener('click', () => this.say(null));
    $('h-menu').addEventListener('click', () => this.onMenu());
    $('m-resume').addEventListener('click', () => this.onResume());
    $('m-sound').addEventListener('click', () => this.onSound());
    $('m-title').addEventListener('click', () => this.onTitle());
    $('doc-close').addEventListener('click', () => this.closeDoc());
  }
  setTime(text: string): void { this.time.textContent = text; }
  setSound(on: boolean): void { $('m-sound-t').textContent = on ? 'On' : 'Off'; }
  /** The one button. Null hides it. */
  setAction(label: string | null): void {
    if (label === this.label) return; this.label = label ?? '';
    this.act.hidden = !label;
    if (label) { this.act.querySelector('b')!.textContent = label; this.act.style.animation = 'none'; void this.act.offsetWidth; this.act.style.animation = ''; }
  }
  say(text: string | null, seconds = 6.5): void {
    clearTimeout(this.capTimer);
    this.caption.hidden = !text;
    if (text) { this.caption.textContent = text; this.caption.style.animation = 'none'; void this.caption.offsetWidth; this.caption.style.animation = '';
      this.capTimer = window.setTimeout(() => { this.caption.hidden = true; }, seconds * 1000 + text.length * 28); }
  }
  showHint(text: string | null): void { this.hint.textContent = text ?? ''; this.hint.classList.toggle('on', !!text); }
  stickAt(on: boolean, ox: number, oy: number, dx: number, dy: number): void {
    this.stick.classList.toggle('on', on);
    if (on) { this.stick.style.transform = `translate(${ox}px, ${oy}px)`; (this.stick.firstElementChild as HTMLElement).style.transform = `translate(${dx}px, ${dy}px)`; }
  }
  quiet(on: boolean): void { this.hud.classList.toggle('quiet', on); }

  /** A conversation. Resolves when it is over. */
  talk(t: Talk): Promise<void> {
    return new Promise(done => {
      const who = $('talk-who'), line = $('talk-line'), replies = $('talk-replies');
      const end = () => { this.talkEl.hidden = true; done(); };
      const next = (text: string) => {
        line.textContent = text; replies.className = 'replies'; replies.replaceChildren();
        const b = document.createElement('button'); b.type = 'button'; b.className = 'reply next'; b.textContent = 'Right'; b.addEventListener('click', end); replies.append(b); b.focus({ preventScroll: true });
      };
      who.textContent = t.speaker; this.talkEl.hidden = false;
      if (!t.replies?.length) { next(t.text); return; }
      line.textContent = t.text; replies.className = 'replies three'; replies.replaceChildren();
      t.replies.forEach((r: Reply, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'reply';
        const k = document.createElement('i'); k.textContent = 'ABC'[i]; b.append(k, r.label);
        b.addEventListener('click', () => next(r.then)); replies.append(b);
      });
    });
  }
  get talking(): boolean { return !this.talkEl.hidden; }
  /** Presses the first button of an open conversation: lets the action key carry a talk along. */
  advanceTalk(): void { const b = this.talkEl.querySelector<HTMLButtonElement>('.reply.next'); b?.click(); }

  document(html: string): Promise<void> {
    return new Promise(done => {
      $('doc-body').innerHTML = html; $('doc-body').scrollTop = 0; this.doc.hidden = false;
      this.closeDoc = () => { this.doc.hidden = true; done(); };
      $('doc-close').focus({ preventScroll: true });
    });
  }
  get reading(): boolean { return !this.doc.hidden; }
  closeDocument(): void { if (this.reading) this.closeDoc(); }

  showMenu(on: boolean): void { this.menu.hidden = !on; if (on) $('m-resume').focus({ preventScroll: true }); }
  get paused(): boolean { return !this.menu.hidden; }

  /** Goes dark, shows a card, lets `mid` change the world unseen, and comes back. */
  async passTime(title: string, sub: string, mid: () => void, holdMs = 1500): Promise<void> {
    this.card.querySelector('b')!.textContent = title; this.card.querySelector('span')!.textContent = sub;
    this.card.classList.add('show'); this.fadeEl.classList.add('on');
    await wait(750); mid(); await wait(holdMs);
    this.fadeEl.classList.remove('on'); await wait(700); this.card.classList.remove('show');
  }
  cover(on: boolean): void { this.card.classList.remove('show'); this.fadeEl.classList.toggle('on', on); }
}
