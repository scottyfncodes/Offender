// The things he can do something with. Each has a spot to stand and a label for the button.
import type { GameState } from '../core/state';
import { DOYLE } from './layout';
import { REST } from './lines';

export type PlaceId = 'plant' | 'window' | 'radio' | 'book' | 'lamp' | 'roll' | 'bed' | 'gazette' | 'door' | 'doyle' | 'walt' | 'eastDoor' | 'westDoor';

export interface Place {
  id: PlaceId;
  x: number; z: number; r: number;
  /** What he turns to face: the thing itself. */
  lookX: number; lookY: number; lookZ: number;
  /** The button's words, or null when there is nothing to do here just now. */
  label(s: GameState): string | null;
}

export const PLACES: readonly Place[] = [
  { id: 'plant', x: 0.2, z: -1.3, r: 0.42, lookX: 0.18, lookY: 1.95, lookZ: -1.62, label: s => s.cell.plantWatered ? 'Look at the plant' : 'Water the plant' },
  { id: 'window', x: -0.34, z: -1.28, r: 0.4, lookX: -0.2, lookY: 2.1, lookZ: -1.8, label: () => 'Look out' },
  { id: 'radio', x: -0.19, z: -0.2, r: 0.4, lookX: -1.17, lookY: 1.6, lookZ: -0.38, label: s => s.cell.radioOn ? 'Radio off' : 'Radio on' },
  { id: 'book', x: -0.19, z: -0.95, r: 0.4, lookX: -1.17, lookY: 1.65, lookZ: -0.93, label: () => 'Open the Book' },
  { id: 'lamp', x: 0.5, z: -0.95, r: 0.4, lookX: 0.95, lookY: 1.1, lookZ: -0.7, label: s => s.cell.lampOn ? 'Lamp off' : 'Lamp on' },
  { id: 'roll', x: 0.5, z: -0.5, r: 0.36, lookX: 0.95, lookY: 0.8, lookZ: -0.62, label: () => 'Check the roll' },
  { id: 'bed', x: -0.84, z: 0.55, r: 0.46, lookX: -0.84, lookY: 0.5, lookZ: -0.3, label: s => REST[s.time].label },
  { id: 'gazette', x: -0.55, z: 1.28, r: 0.42, lookX: -0.62, lookY: 0.02, lookZ: 1.52, label: () => 'Read the paper' },
  { id: 'door', x: 0.05, z: 1.42, r: 0.4, lookX: 0.05, lookY: 1.3, lookZ: 1.8, label: s => s.time === 'night' ? 'Try the door' : null },
  { id: 'doyle', x: DOYLE.x + 0.75, z: DOYLE.z - 0.55, r: 0.95, lookX: DOYLE.x, lookY: 1.45, lookZ: DOYLE.z, label: () => 'Talk to Doyle' },
  { id: 'walt', x: 0.4, z: 4.0, r: 0.6, lookX: 0.72, lookY: 1.3, lookZ: 6.25, label: () => 'Say hello to Walt' },
  { id: 'eastDoor', x: 6.5, z: 3.1, r: 0.6, lookX: 6.9, lookY: 1.3, lookZ: 3.1, label: () => 'Try the door' },
  { id: 'westDoor', x: -6.4, z: 3.1, r: 0.6, lookX: -6.9, lookY: 1.3, lookZ: 3.1, label: () => 'Try the door' },
];

/** The nearest thing within reach that has something to offer, or null. */
export function nearby(s: GameState, x: number, z: number): Place | null {
  let best: Place | null = null, bd = Infinity;
  for (const p of PLACES) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d <= p.r && d < bd && p.label(s) !== null) { best = p; bd = d; }
  }
  return best;
}
