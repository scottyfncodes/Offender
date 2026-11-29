// Boot. The first screen is plain HTML and is on the page before any of this runs; the 3D world is
// fetched while the player is looking at it.
import './ui/style.css';
import { initialState, GameState } from './core/state';
import { load, save, Store } from './core/save';
import * as L from './content/lines';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const store: Store = (() => {
  try { const k = '__offender_probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; }
  catch { const m = new Map<string, string>(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); }, removeItem: k => { m.delete(k); } }; }   // private mode: keep going, in memory
})();

const loaded = load(store);
let saved: GameState | null = loaded.kind === 'ok' ? loaded.state : null;
let soundOn = saved?.settings.sound ?? true;
const title = $('title'), gameEl = $('game'), resume = $<HTMLButtonElement>('b-resume'), begin = $<HTMLButtonElement>('b-begin'), soundBtn = $<HTMLButtonElement>('b-sound');

function paintTitle(): void {
  resume.hidden = !saved;
  if (saved) { $('t-day').textContent = String(saved.day); $('t-resume').textContent = `Continue, day ${saved.day}`; $('t-begin').textContent = 'Start again'; }
  else { $('t-day').textContent = '1'; $('t-begin').textContent = 'New game'; }
  $('t-sound').textContent = soundOn ? 'On' : 'Off'; soundBtn.setAttribute('aria-pressed', String(soundOn));
}
paintTitle();
if (loaded.kind === 'corrupt') $('t-begin').textContent = 'Earlier save could not be read';

const world = import('./game');                       // start fetching the world now; nobody has to wait for it later
let game: import('./game').Game | null = null, hud: import('./ui/hud').Hud | null = null, input: import('./input/input').Input | null = null, sound: import('./audio/audio').Sound | null = null;
let confirmNew = false, starting = false;

async function enter(state: GameState, firstTime: boolean): Promise<void> {
  if (starting) return; starting = true;
  const [{ Game }, { Hud }, { Input }, { Sound }] = await Promise.all([world, import('./ui/hud'), import('./input/input'), import('./audio/audio')]);
  sound ??= new Sound(); sound.start(soundOn);                    // sound may only begin from a tap
  sound.cue('switch');
  $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go');      // the photograph is taken
  hud ??= new Hud(); input ??= new Input($('touch'));
  await new Promise(r => setTimeout(r, 380));
  hud.cover(true); gameEl.hidden = false;
  await new Promise(r => setTimeout(r, 420));
  title.classList.add('leaving');
  state = { ...state, settings: { sound: soundOn } };
  game = new Game($<HTMLCanvasElement>('view'), state, store, hud, input, sound, leave);
  await hud.passTime(L.TIME_NAME[state.time], `Day ${state.day} · Cell 14`, () => { title.hidden = true; game!.start(firstTime); }, 1100);
  if (loaded.kind === 'ok' && loaded.fromBackup && !firstTime) hud.say(L.SAVE_RESTORED);
  starting = false;
}
function leave(): void {
  const r = load(store); saved = r.kind === 'ok' ? r.state : saved; soundOn = saved?.settings.sound ?? soundOn; game = null;
  confirmNew = false; paintTitle(); title.hidden = false; title.classList.remove('leaving'); gameEl.hidden = true;
}

resume.addEventListener('click', () => { if (saved) void enter(saved, false); });
begin.addEventListener('click', () => {
  if (saved && !confirmNew) { confirmNew = true; $('t-begin').textContent = 'Sure? Tap again'; return; }      // nothing is taken away by accident
  const fresh = initialState(); save(store, fresh); void enter(fresh, true);
});
soundBtn.addEventListener('click', () => { soundOn = !soundOn; if (saved) { saved = { ...saved, settings: { sound: soundOn } }; save(store, saved); } paintTitle(); });
