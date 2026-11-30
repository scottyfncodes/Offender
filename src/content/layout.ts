// Where things are, in metres. The cell is 2.6 by 3.4; the corridor runs east-west past its door.
// Shared by the rules (what he can walk into) and the set (what is built there).
import type { Box, Portal } from '../sim/move';
import type { GameState } from '../core/state';

export const CELL = { x0: -1.3, x1: 1.3, z0: -1.7, z1: 1.7, h: 2.9 };
export const CORRIDOR = { x0: -6.9, x1: 6.9, z0: 1.9, z1: 4.3, h: 2.9 };
export const DOOR = { x0: -0.45, x1: 0.55, z: 1.8 };
export const WINDOW = { x0: -0.5, x1: 0.5, y0: 1.72, y1: 2.42, z: -1.8 };
export const DOYLE = { x: -4.7, z: 3.55, yaw: Math.PI * 0.62 };
export const WALT = { x: 0.72, z: 6.25, yaw: Math.PI * 1.22 };

const box = (minX: number, maxX: number, minZ: number, maxZ: number): Box => ({ minX, maxX, minZ, maxZ });

const FIXED: readonly Box[] = [
  box(-1.7, -1.3, -2.1, 1.9), box(1.3, 1.7, -2.1, 1.9), box(-1.7, 1.7, -2.1, -1.7),            // cell walls
  box(-1.4, DOOR.x0, 1.7, 1.9), box(DOOR.x1, 1.4, 1.7, 1.9),                                    // bars either side of the door
  box(-7.4, -1.3, 1.4, 1.9), box(1.3, 7.4, 1.4, 1.9), box(-7.4, 7.4, 4.3, 4.8),                 // the fronts of other cells
  box(-7.5, -6.9, 1.4, 4.8), box(6.9, 7.5, 1.4, 4.8),                                           // the ends of the corridor
  box(-1.3, -0.4, -1.7, 0.25),                                                                  // bed
  box(0.76, 1.3, -1.06, -0.04),                                                                 // desk
  box(0.93, 1.3, -1.72, -1.28),                                                                 // sink
  box(DOYLE.x - 0.25, DOYLE.x + 0.25, DOYLE.z - 0.25, DOYLE.z + 0.25),                          // Officer Doyle, who will not be walked through
];
const DOOR_SHUT: Box = box(DOOR.x0, DOOR.x1, 1.72, 1.88);

/** The cell door is open by day and locked at lights out. */
export const doorOpen = (s: Pick<GameState, 'time'>): boolean => s.time !== 'night';
const LOCKED: readonly Box[] = [...FIXED, DOOR_SHUT];
export const solids = (s: Pick<GameState, 'time'>): readonly Box[] => doorOpen(s) ? FIXED : LOCKED;

export const inCell = (z: number): boolean => z < DOOR.z;

/** The gaps he walks through: the cell door, while it is open. */
const DOORWAY: readonly Portal[] = [{ z: DOOR.z, x0: DOOR.x0, x1: DOOR.x1 }];
export const portals = (s: Pick<GameState, 'time'>): readonly Portal[] => doorOpen(s) ? DOORWAY : [];
