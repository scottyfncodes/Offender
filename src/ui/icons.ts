// Little block prints. Two inks and the paper.
const K = '#1c1c1c', R = '#c0392b', Y = '#f0a52c', W = '#f6efdf', B = '#5b87a0', G = '#5a8f55';
const svg = (inner: string) => `<svg viewBox="0 0 48 48" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const D = (d: string, fill = K, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`, L = (d: string, w = 3, c = K) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`, C = (x: number, y: number, r: number, f = K) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const ICONS: Record<string, string> = {
  noodle: D('M5 14h38v20H5z', Y) + D('M5 20h38v8H5z', W) + D('M9 14v20H5V14zM43 14v20h-4V14z', R) + L('M14 24q3-3 6 0t6 0 6 0', 2, R),
  excuse: D('M6 7h36v25H23l-10 9v-9H6z', K) + C(16, 20, 2.6, W) + C(24, 20, 2.6, W) + C(32, 20, 2.6, W),
  marbles: C(16, 29, 10, B) + C(32, 31, 9, R) + C(26, 15, 8, G) + C(13, 25, 2.5, W) + C(29, 27, 2.5, W) + C(23, 12, 2, W),
  socks: D('M14 5h13v20l11 7q5 4 1 9t-10 1L14 33z', R) + D('M14 5h13v7H14z', W) + L('M14 17h13M14 23h13', 3, W) + L('M14 5h13v20l11 7q5 4 1 9t-10 1L14 33z', 2.5),
  tea: D('M8 17h26v16q0 8-8 8H16q-8 0-8-8z') + L('M34 21h4q5 0 5 5t-5 5h-4', 3.5) + D('M11 20h20v3H11z', Y) + L('M15 12q-3-3 0-6M22 12q-3-3 0-6M29 12q-3-3 0-6', 2.5),
  spoon: `<ellipse cx="15" cy="15" rx="8" ry="11" transform="rotate(-45 15 15)" fill="${K}"/><ellipse cx="14" cy="14" rx="4" ry="6.5" transform="rotate(-45 14 14)" fill="#a9b4b6"/>` + L('M21 21L41 41', 5),
  fingers: D('M11 24V12q0-3 3-3t3 3v9V8q0-3 3-3t3 3v13V9q0-3 3-3t3 3v13-9q0-3 3-3t3 3v17q0 13-12 13-8 0-11-6L6 27q-1-3 2-4z') + C(39, 38, 5, Y) + L('M39 43v-0M36 46l3-3', 2.5, Y),
  beige: C(24, 13, 8, '#c8b690') + D('M8 43q0-20 16-20t16 20z', '#c8b690') + L('M24 24v19', 2, '#9b8a64') + L('M17 13h5M26 13h5', 2.5, K),
  magpie: D('M6 22q8-14 20-10l10 2 7 4-8 2q-2 12-14 12-6 0-9-3L4 41z') + D('M16 24q8-4 14 0-4 7-14 0z', W) + C(33, 16, 1.8, W) + C(42, 27, 4, Y),
  carrots: D('M31 16Q22 38 6 43q4-17 22-29z', Y) + L('M20 25l5 3M15 32l4 2', 2, K) + D('M30 16q-2-9 4-12 1 5-1 9 5-7 11-5-2 6-9 8 5-1 7 2-6 3-12-2z', G),
  basket: D('M7 20h34l-5 22H12z', '#c79a5c') + L('M7 20h34l-5 22H12zM10 27h28M11.5 34h25M18 20l2 22M30 20l-2 22') + D('M11 20q3-11 12-9 9-6 14 9z', W) + L('M11 20q3-11 12-9 9-6 14 9z', 2.5),
  butter: D('M5 28l12-12h26v14L31 40H5z', Y) + L('M5 28l12-12h26v14L31 40H5zM5 28h26l12-12M31 28v12', 2.5) + D('M10 40q2 6 5 0z', Y) + L('M22 7l3 4M32 5l-1 5M13 9l3 3', 2.5, R),
  lanyard: L('M13 4l11 15L35 4', 4, R) + D('M11 18h26v26H11z', W) + L('M11 18h26v26H11z') + C(24, 28, 4.5) + D('M16 40q0-7 8-7t8 7z'),
  calm: C(24, 24, 19) + C(24, 24, 15, W) + L('M24 13v11l8 4', 3.5) + L('M9 41q-4-3-5-7M39 7q4 3 5 7', 2.5, R),
  eye: D('M4 24q20-22 40 0-20 22-40 0z') + C(24, 24, 8, W) + C(24, 24, 4) + L('M7 42L41 6', 4.5, R),
  biscuit: D('M12 15q-7-1-7 5 0 4 4 4-4 1-4 5 0 6 7 5h24q7 1 7-5 0-4-4-5 4 0 4-4 0-6-7-5z', Y) + L('M12 15q-7-1-7 5 0 4 4 4-4 1-4 5 0 6 7 5h24q7 1 7-5 0-4-4-5 4 0 4-4 0-6-7-5z', 2.5) + C(18, 24, 1.8) + C(24, 22, 1.8) + C(30, 25, 1.8),
  slippers: D('M4 32q0-13 13-13 8 0 14 6l11 3q4 2 3 8H4z', R) + D('M4 35h41v4H4z') + D('M8 26q8-9 18 0-9 5-18 0z', W),
  coupon: D('M5 12h38v8q-4 0-4 4t4 4v8H5v-8q4 0 4-4t-4-4z', G) + L('M30 12v24', 2, W) + `<text x="18.5" y="30" font-family="Barlow Condensed" font-weight="800" font-size="17" text-anchor="middle" fill="${W}">x2</text>`,
  wind: L('M5 17h23q6 0 6-5t-5-5-5 4M5 25h32q6 0 6 6t-6 5-5-4M5 33h17q5 0 5 5t-4 4', 4) + L('M5 25h20', 4, B),
  duck: D('M9 30q-2 12 12 12h6q14 0 14-14 0-3 3-6-9 1-12 6-4 4-10 0-1-4 1-8 3-10-7-11-9 0-9 8l-6 5 8 2q3 3 0 6z', Y) + C(17, 16, 2) + L('M4 43h40', 2.5, B),
  wheel: `<circle cx="24" cy="21" r="16" fill="none" stroke="${K}" stroke-width="3"/>` + L('M24 5v32M8 21h32M13 10l22 22M35 10L13 32', 1.6) + L('M24 21L14 45M24 21l10 24', 3) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => C(24 + 16 * Math.cos(i * 0.785), 21 + 16 * Math.sin(i * 0.785), 3.4, [R, Y, B][i % 3])).join(''),
  cone: D('M14 22h20L24 46z', '#c98f4e') + C(18, 17, 8, '#f3b7b0') + C(30, 17, 8, W) + C(24, 10, 7.5, Y) + L('M17 28l9 10M31 28l-9 10', 1.6) + L('M30 5l8-3', 4, '#7a5236'),
  sea: D('M0 22q6-5 12 0t12 0 12 0 12 0v22H0z', B) + L('M0 31q6-5 12 0t12 0 12 0 12 0M0 39q6-5 12 0t12 0 12 0 12 0', 2.5, W) + C(34, 11, 6, Y), 
  bun: D('M5 32q0-19 19-19t19 19q0 6-6 6H11q-6 0-6-6z', '#c98f4e') + L('M24 32q-5-1-4-6t7-4 5 9-10 6', 3, '#7a5236') + L('M16 9q-3-3 0-6M25 8q-3-3 0-6M34 9q-3-3 0-6', 2.2),
  tree: D('M21 28h6v17h-6z', '#7a5236') + C(24, 17, 13, G) + C(13, 22, 8, G) + C(35, 22, 8, G) + C(29, 12, 2.5, R) + C(17, 20, 2.5, R),
  kite: D('M26 3l14 13-18 16L12 12z', R) + D('M26 3l-4 29 18-16z', Y) + L('M22 32q-6 4-2 8t-6 6', 2.2), 
  fish: D('M5 24q15-19 30-3l9-8-3 11 3 11-9-7Q20 43 5 24z', Y) + C(14, 21, 2.4) + L('M22 15q5 9 0 17M28 18q3 6 0 12', 2.2, R),
  tent: D('M24 7l21 35H3z', G) + D('M24 17l9 25H15z') + L('M24 7l-3-4M24 7l3-4', 2.5) + C(41, 8, 3.5, Y),
};
export const icon = (id: string): string => svg(ICONS[id] ?? ICONS.excuse);
