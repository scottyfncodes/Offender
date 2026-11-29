// Everything the player would be upset to lose. Nothing derived is stored.
export const SAVE_VERSION = 1;

export type TimeOfDay = 'morning' | 'evening' | 'night';
export const TIMES: readonly TimeOfDay[] = ['morning', 'evening', 'night'];

export interface GameState {
  version: number;
  meta: { createdAt: string; playSeconds: number };
  day: number;
  time: TimeOfDay;
  norman: { x: number; z: number; yaw: number };
  cell: { lampOn: boolean; radioOn: boolean; plantWatered: boolean };
  /** Things he has done or seen at least once. */
  seen: Record<string, boolean>;
  /** Per person: how many times they have spoken in the current block. */
  talks: Record<string, number>;
  settings: { sound: boolean };
}

export function initialState(now: Date = new Date()): GameState {
  return {
    version: SAVE_VERSION,
    meta: { createdAt: now.toISOString(), playSeconds: 0 },
    day: 1,
    time: 'morning',
    norman: { x: 0.25, z: 0.55, yaw: Math.PI },
    cell: { lampOn: false, radioOn: false, plantWatered: false },
    seen: {},
    talks: {},
    settings: { sound: true },
  };
}
