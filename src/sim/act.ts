// What happens when he does something. Pure: a state goes in, a new state and a list of
// things for the world to show come out. Nothing here knows about pictures or sound.
import type { GameState, TimeOfDay } from '../core/state';
import type { PlaceId } from '../content/places';
import * as L from '../content/lines';

export type Effect =
  | { kind: 'say'; text: string }
  | { kind: 'talk'; talk: L.Talk; who: 'doyle' | 'walt' }
  | { kind: 'document'; doc: 'gazette' | 'book' }
  | { kind: 'look' }
  | { kind: 'gesture'; name: 'water' | 'reach' | 'bend' | 'nod' }
  | { kind: 'sound'; name: 'switch' | 'pour' | 'page' | 'rattle' | 'dial' }
  | { kind: 'rest'; to: TimeOfDay; day: number; card: string; line: string };

export interface Outcome { state: GameState; effects: Effect[]; }

const next: Record<TimeOfDay, TimeOfDay> = { morning: 'evening', evening: 'night', night: 'morning' };
const seen = (s: GameState, key: string): GameState => s.seen[key] ? s : { ...s, seen: { ...s.seen, [key]: true } };

/** Time only moves when he chooses to let it. */
export function rest(s: GameState): Outcome {
  const to = next[s.time], newDay = to === 'morning';
  const r = L.REST[s.time];
  const state: GameState = { ...s, time: to, day: s.day + (newDay ? 1 : 0), talks: {},
    cell: { ...s.cell, plantWatered: newDay ? false : s.cell.plantWatered, lampOn: to === 'night' ? true : (newDay ? false : s.cell.lampOn) } };
  return { state, effects: [{ kind: 'rest', to, day: state.day, card: r.card, line: r.line }] };
}

export function act(s: GameState, id: PlaceId): Outcome {
  switch (id) {
    case 'plant':
      if (!s.cell.plantWatered) return { state: seen({ ...s, cell: { ...s.cell, plantWatered: true } }, 'plant'), effects: [{ kind: 'gesture', name: 'water' }, { kind: 'sound', name: 'pour' }, { kind: 'say', text: L.PLANT.water }] };
      return { state: s, effects: [{ kind: 'gesture', name: 'bend' }, { kind: 'say', text: L.PLANT.watered[s.time] }] };
    case 'window':
      return { state: seen(s, 'window'), effects: [{ kind: 'look' }, { kind: 'say', text: L.WINDOW_VIEW[s.time] }] };
    case 'radio': {
      const on = !s.cell.radioOn;
      return { state: seen({ ...s, cell: { ...s.cell, radioOn: on } }, 'radio'), effects: [{ kind: 'gesture', name: 'reach' }, { kind: 'sound', name: 'dial' }, { kind: 'say', text: on ? L.RADIO.on : L.RADIO.off }] };
    }
    case 'lamp': {
      const on = !s.cell.lampOn;
      return { state: seen({ ...s, cell: { ...s.cell, lampOn: on } }, 'lamp'), effects: [{ kind: 'gesture', name: 'reach' }, { kind: 'sound', name: 'switch' }, { kind: 'say', text: on ? L.LAMP.on : L.LAMP.off }] };
    }
    case 'book':
      return { state: seen(s, 'book'), effects: [{ kind: 'gesture', name: 'reach' }, { kind: 'sound', name: 'page' }, { kind: 'document', doc: 'book' }] };
    case 'gazette':
      return { state: seen(s, 'gazette'), effects: [{ kind: 'gesture', name: 'bend' }, { kind: 'sound', name: 'page' }, { kind: 'document', doc: 'gazette' }] };
    case 'roll': {
      const n = s.talks.roll ?? 0;
      return { state: { ...s, talks: { ...s.talks, roll: n + 1 } }, effects: [{ kind: 'gesture', name: 'bend' }, { kind: 'say', text: L.ROLL[Math.min(n, L.ROLL.length - 1)] }] };
    }
    case 'bed':
      return rest(s);
    case 'door':
      return { state: s, effects: [{ kind: 'gesture', name: 'reach' }, { kind: 'sound', name: 'rattle' }, { kind: 'say', text: L.DOOR_LOCKED }] };
    case 'eastDoor':
      return { state: seen(s, 'eastDoor'), effects: [{ kind: 'gesture', name: 'reach' }, { kind: 'sound', name: 'rattle' }, { kind: 'say', text: L.END_DOOR.east }] };
    case 'westDoor':
      return { state: s, effects: [{ kind: 'say', text: L.END_DOOR.west }] };
    case 'doyle': {
      const n = s.talks.doyle ?? 0, t = L.DOYLE_TALK[s.time];
      const talk: L.Talk = n === 0 ? t.first : { speaker: 'Officer Doyle', text: t.after[Math.min(n - 1, t.after.length - 1)] };
      return { state: seen({ ...s, talks: { ...s.talks, doyle: n + 1 } }, 'doyle'), effects: [{ kind: 'gesture', name: 'nod' }, { kind: 'talk', talk, who: 'doyle' }] };
    }
    case 'walt': {
      const n = s.talks.walt ?? 0, lines = L.WALT_TALK[s.time];
      return { state: seen({ ...s, talks: { ...s.talks, walt: n + 1 } }, 'walt'), effects: [{ kind: 'gesture', name: 'nod' }, { kind: 'talk', talk: { speaker: 'Walt', text: lines[n % lines.length] }, who: 'walt' }] };
    }
  }
}
