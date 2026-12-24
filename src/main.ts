// Boot. The first screen is plain HTML and is on the page before any of this runs; the 3D world is
// fetched while the player is looking at it.
import './ui/style.css';
import { initialState, GameState, FIRST_SENTENCE } from './core/state';
import { load, save, Store } from './core/save';
import { SAVE_RESTORED } from './content/words';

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
  $('t-day').textContent = String(saved?.night ?? 1); $('t-sentence').textContent = `${saved?.sentence ?? FIRST_SENTENCE} years`; $('t-escapes').textContent = String(saved?.escapes ?? 0);
  if (saved) { $('t-resume').textContent = saved.run ? 'In the middle of something' : `Night ${saved.night}`; begin.querySelector('b')!.textContent = 'Start again'; $('t-begin').textContent = 'From the beginning'; }
  else { begin.querySelector('b')!.textContent = 'Break out'; $('t-begin').textContent = 'New game'; }
  $('t-sound').textContent = soundOn ? 'On' : 'Off'; soundBtn.setAttribute('aria-pressed', String(soundOn));
}
paintTitle();
if (loaded.kind === 'corrupt') $('t-begin').textContent = 'Earlier save could not be read';

const world = import('./game');                       // start fetching the world now; nobody has to wait for it later
let ui: import('./ui/ui').Ui | null = null, input: import('./input/input').Input | null = null, sound: import('./audio/audio').Sound | null = null;
let confirmNew = false, starting = false;

async function enter(state: GameState, straightOut: boolean): Promise<void> {
  if (starting) return; starting = true;
  const [{ Game }, { Ui }, { Input }, { Sound }] = await Promise.all([world, import('./ui/ui'), import('./input/input'), import('./audio/audio')]);
  state = { ...state, settings: { ...state.settings, sound: soundOn } };
  sound ??= new Sound(); sound.start(soundOn, state.settings.music); sound.cue('switch');                    // sound may only begin from a tap
  $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go');      // the photograph is taken
  ui ??= new Ui(); input ??= new Input($('touch'), $('h-run'), $('h-toss'));
  await new Promise(r => setTimeout(r, 420)); sound.cue('bars');
  const fresh = $<HTMLCanvasElement>('view').cloneNode() as HTMLCanvasElement; $('view').replaceWith(fresh);          // a new picture surface each time: the old one has been handed back
  gameEl.hidden = false; const game = new Game(fresh, state, store, ui, input, sound, leave);
  await ui.gate(() => { title.hidden = true; if (!straightOut) game.start(false); }); if (straightOut) game.start(true);
  if (loaded.kind === 'ok' && loaded.fromBackup && !straightOut) ui.show('', SAVE_RESTORED, false, 4);
  starting = false;
}
function leave(): void { const r = load(store); saved = r.kind === 'ok' ? r.state : saved; soundOn = saved?.settings.sound ?? soundOn; confirmNew = false; paintTitle(); title.hidden = false; gameEl.hidden = true; }

resume.addEventListener('click', () => { if (saved) void enter(saved, false); });
begin.addEventListener('click', () => {
  if (saved && !confirmNew) { confirmNew = true; $('t-begin').textContent = 'Sure? Tap again'; return; }      // nothing is taken away by accident
  const fresh = initialState(); save(store, fresh); void enter(fresh, true);
});
soundBtn.addEventListener('click', () => { soundOn = !soundOn; if (saved) { saved = { ...saved, settings: { ...saved.settings, sound: soundOn } }; save(store, saved); } paintTitle(); });
