// Named shots: a set, a camera, some light. Data only, so Node can read the sizes.
// Sizes are CSS pixels; pass --scale to render denser.
const PI = Math.PI;
const P = [390, 844], Lw = [1440, 900], PLAY = [960, 540], PLAYP = [390, 664], ICON = [512, 512];

// ---- light at three times of day
const NIGHT = { sun: 1.3, sunColor: '#8ea8dc', hemi: 0.34, hemiSky: '#4a5f92', hemiGround: '#2b2c3a', lamp: 2.3, lampReach: 2.9, bulb: 0, bounce: 0, corridor: 0.55, corridorColor: '#9cc4cc', walt: 1.6, shadowRadius: 5 };
const MORNING = { sun: 5.6, sunColor: '#fff0d6', sunY: -0.78, sunX: 0.1, hemi: 1.15, hemiSky: '#cfe2ee', hemiGround: '#b3a58c', lamp: 0, bulb: 0.8, bounce: 1.6, corridor: 2.4, walt: 0.6, shadowRadius: 4 };
const EVENING = { sun: 6.5, hemi: 0.7, hemiSky: '#9db3c6', lamp: 2.6, bulb: 1.7, bounce: 2.4, shadowRadius: 4 };
const INTAKE = { sunPos: [2.4, 4.6, 5.0], sunTarget: [0, 1.0, -0.2], sun: 3.2, sunColor: '#fff1dc', hemi: 1.1, hemiSky: '#dfe6e6', hemiGround: '#b9ad98', shadowRadius: 6, shadowExtent: 4,
  extra: [{ color: '#ffd9a8', intensity: 2.0, pos: [-2.2, 2.0, 2.4], reach: 8 }] };
const STILL = { sunPos: [2.2, 4.2, 3.6], sunTarget: [0, 0.3, 0], sun: 3.6, sunColor: '#fff0d8', hemi: 0.95, hemiSky: '#dde6ea', hemiGround: '#b9ad98', shadowRadius: 6, shadowExtent: 3 };

// ---- A · lights out: seen from the corridor at night, one lamp on
const A_SETUP = { pose: 'sit', yaw: PI / 2, normanPos: [0.5, -0.14, -0.42], sky: 'night' };
const A_LOOK = { exposure: 1.2, emissive: { sky: 0.9, glowWarm: 3.2, glowCool: 0.5 } };
// ---- B · the windowsill: morning, standing where he stands every morning
const B_SETUP = { yaw: PI + 0.22, normanPos: [0.2, 0.03, -0.55], sky: 'morning' };
const B_LOOK = { exposure: 1.0, emissive: { sky: 0.95, glowCool: 0.8 } };

export const SHOTS = {
  'a-title-p': { look: 'stopmotion', size: P, camera: { type: 'persp', fov: 44, pos: [0.72, 1.25, 3.5], target: [0.5, 1.52, -0.6] }, setup: A_SETUP, light: NIGHT, lookOver: A_LOOK, uniforms: { focus: 4.0, aperture: 1.0, vig: 0.75, hdrClamp: 1.5 } },
  'a-title-l': { look: 'stopmotion', size: Lw, camera: { type: 'persp', fov: 30, pos: [1.1, 1.25, 3.9], target: [-0.35, 1.25, -0.6] }, setup: A_SETUP, light: NIGHT, lookOver: A_LOOK, uniforms: { focus: 4.3, aperture: 1.25, vig: 0.75, hdrClamp: 1.5 } },
  'a-play-l': { look: 'stopmotion', size: PLAY, camera: { type: 'persp', fov: 36, pos: [-0.35, 3.5, 3.9], target: [-0.1, 0.85, -0.5], remove: ['ceiling', 'corrCeil', 'front', 'sideFront', 'sidePiers', 'sideBack', 'corridor'], stubs: ['front'] },
    setup: { yaw: 2.1, normanPos: [0.3, 0.03, 0.1], sky: 'night' }, light: NIGHT, lookOver: A_LOOK, uniforms: { focus: 4.6, aperture: 0.5, vig: 0.7, hdrClamp: 1.5 } },
  'a-play-p': { look: 'stopmotion', size: PLAYP, camera: { type: 'persp', fov: 46, pos: [0.9, 4.4, 4.2], target: [0.05, 0.85, -0.5], remove: ['ceiling', 'corrCeil', 'front', 'sideFront', 'sidePiers', 'sideBack'], stubs: ['front'] },
    setup: { yaw: 2.1, normanPos: [0.3, 0.03, 0.1], sky: 'night' }, light: NIGHT, lookOver: A_LOOK, uniforms: { focus: 5.4, aperture: 0.5, vig: 0.7, hdrClamp: 1.5 } },

  'b-title-p': { look: 'stopmotion', size: [390, 520], camera: { type: 'persp', fov: 44, pos: [0.78, 1.72, 1.7], target: [-0.02, 1.8, -1.8] }, setup: B_SETUP, light: MORNING, lookOver: B_LOOK, uniforms: { focus: 2.6, aperture: 0.42, vig: 0.35 } },
  'b-title-l': { look: 'stopmotion', size: [900, 900], camera: { type: 'persp', fov: 40, pos: [0.82, 1.7, 1.7], target: [-0.12, 1.66, -1.8] }, setup: B_SETUP, light: MORNING, lookOver: B_LOOK, uniforms: { focus: 2.6, aperture: 0.42, vig: 0.35 } },
  'b-play-l': { look: 'stopmotion', size: PLAY, camera: { type: 'persp', fov: 42, pos: [-3.5, 1.72, 3.5], target: [1.0, 1.2, 2.95] },
    setup: { pose: 'relaxed', yaw: PI / 2, normanPos: [-1.9, 0, 3.15], sky: 'morning', doyle: { pos: [1.5, 0, 3.4], yaw: -PI / 2 + 0.2 } }, light: { ...MORNING, corridor: 3.4 }, lookOver: B_LOOK, uniforms: { focus: 1.9, aperture: 0.55, vig: 0.4 } },
  'b-play-p': { look: 'stopmotion', size: PLAYP, camera: { type: 'persp', fov: 62, pos: [-3.6, 1.8, 3.45], target: [1.0, 1.25, 3.0] },
    setup: { pose: 'relaxed', yaw: PI / 2, normanPos: [-2.0, 0, 3.2], sky: 'morning', doyle: { pos: [1.2, 0, 3.4], yaw: -PI / 2 + 0.2 } }, light: { ...MORNING, corridor: 3.4 }, lookOver: B_LOOK, uniforms: { focus: 1.8, aperture: 0.55, vig: 0.4 } },

  'c-title-p': { look: 'stopmotion', set: 'intake', size: P, camera: { type: 'persp', fov: 34, pos: [0, 1.06, 3.6], target: [0, 1.06, 0] }, light: INTAKE, uniforms: { focus: 3.55, aperture: 0.7, vig: 0.4 } },
  'c-title-l': { look: 'stopmotion', set: 'intake', size: Lw, camera: { type: 'persp', fov: 30, pos: [0, 1.25, 2.9], target: [0, 1.22, 0] }, light: INTAKE, uniforms: { focus: 2.85, aperture: 0.7, vig: 0.4 } },
  'c-play-l': { look: 'stopmotion', size: PLAY, camera: { type: 'persp', fov: 36, pos: [-0.55, 1.6, 0.25], target: [0.05, 1.36, 2.45] },
    setup: { yaw: 0.1, normanPos: [0.3, 0.03, 1.15], sky: 'evening', doyle: { pos: [-0.1, 0, 2.5], yaw: PI - 0.15 } }, light: { ...EVENING, corridor: 3.6 }, uniforms: { focus: 2.6, aperture: 0.5, vig: 0.45 } },
  'c-play-p': { look: 'stopmotion', size: PLAYP, camera: { type: 'persp', fov: 54, pos: [-0.55, 1.6, 0.25], target: [0.2, 1.36, 2.45] },
    setup: { yaw: 0.1, normanPos: [0.07, 0.03, 1.2], sky: 'evening', doyle: { pos: [0.2, 0, 2.5], yaw: PI + 0.25 } }, light: { ...EVENING, corridor: 3.6 }, uniforms: { focus: 2.35, aperture: 0.5, vig: 0.45 } },

  // ---- app icon options, two from each design
  'icon-window': { look: 'stopmotion', set: 'still:window', size: ICON, camera: { type: 'persp', fov: 24, pos: [0, 1.02, 3.3], target: [0, 1.02, 0] },
    light: { sunPos: [-2, 3, 4], sunTarget: [0, 1, 0], sun: 1.1, sunColor: '#9fb6e0', hemi: 0.3, hemiSky: '#44557c', hemiGround: '#2b2a33', shadowExtent: 3, extra: [{ color: '#ffc880', intensity: 1.6, pos: [0, 1.0, 0.9], reach: 3 }] },
    palette: { sky: '#ffc76a', iconWall: '#22373a', sill: '#3d5552', bars: '#1c2a2a' }, lookOver: { exposure: 1.1, emissive: { sky: 1.15 } }, uniforms: { aperture: 0, vig: 0.3, bloomAmt: 0.25 } },
  'icon-slippers': { look: 'stopmotion', set: 'still:slippers', size: ICON, camera: { type: 'persp', fov: 24, pos: [0, 1.5, 3.2], target: [0, 0.3, 0.2] },
    light: { ...STILL, sun: 2.4, sunColor: '#ffd29a', hemi: 0.55, hemiSky: '#5b6c8c', extra: [{ color: '#ffb866', intensity: 3.0, pos: [0.8, 1.2, -0.3], reach: 4 }] },
    palette: { floor: '#3d4f4c', wallLo: '#2c4340', bars: '#55675f' }, uniforms: { aperture: 0, vig: 0.35, bloomAmt: 0.1 } },
  'icon-plant': { look: 'stopmotion', set: 'still:plant', size: ICON, camera: { type: 'persp', fov: 24, pos: [0, 0.78, 3.7], target: [0, 0.74, 0] },
    light: STILL, palette: { sky: '#a8d3ea', sill: '#e2d7bd', bars: '#3f4f4b' }, lookOver: { emissive: { sky: 0.42 } }, uniforms: { aperture: 0, vig: 0.2, bloomAmt: 0.05 } },
  'icon-mug': { look: 'stopmotion', set: 'still:mug', size: ICON, camera: { type: 'persp', fov: 24, pos: [0, 0.74, 3.7], target: [0, 0.7, 0] },
    light: STILL, palette: { sky: '#f0bd7c', sill: '#e2d7bd', bars: '#3f4f4b' }, lookOver: { emissive: { sky: 0.42 } }, uniforms: { aperture: 0, vig: 0.2, bloomAmt: 0.05 } },
  'icon-face': { look: 'stopmotion', set: 'still:face', size: ICON, camera: { type: 'persp', fov: 22, pos: [0, 1.4, 1.75], target: [0, 1.4, 0] },
    light: { ...INTAKE, sunTarget: [0, 1.3, 0] }, palette: { iconWall: '#8ea68f' }, uniforms: { aperture: 0, vig: 0.2 } },
  'icon-peek': { look: 'stopmotion', set: 'still:peek', size: ICON, camera: { type: 'persp', fov: 22, pos: [0, 1.36, 1.75], target: [0, 1.36, 0] },
    light: { ...INTAKE, sunTarget: [0, 1.3, 0] }, palette: { iconWall: '#e7dcc2', iconLedge: '#1f1f1f' }, uniforms: { aperture: 0, vig: 0.2 } },

  // ---- the two companion languages: Norman's sketchbook, and the institution's block print
  'sketch-plant': { look: 'notebook', set: 'still:pot', setOpts: { bare: true }, size: [420, 420], camera: { type: 'persp', fov: 24, pos: [1.2, 1.3, 3.2], target: [0, 0.55, 0] }, light: STILL },
  'sketch-cup': { look: 'notebook', set: 'still:cup', setOpts: { bare: true }, size: [420, 420], camera: { type: 'persp', fov: 24, pos: [1.0, 1.1, 2.4], target: [0, 0.2, 0] }, light: STILL },
  'sketch-pastry': { look: 'notebook', set: 'still:pastry', setOpts: { bare: true }, size: [420, 420], camera: { type: 'persp', fov: 24, pos: [0.8, 1.2, 2.2], target: [0, 0.08, 0] }, light: STILL },
  'print-photo': { look: 'linocut', set: 'intake', size: [420, 520], camera: { type: 'persp', fov: 26, pos: [0, 1.3, 2.3], target: [0, 1.28, 0] }, light: INTAKE },
  'print-cell': { look: 'linocut', size: [640, 420], camera: { type: 'persp', fov: 40, pos: [0.6, 1.5, 3.6], target: [0.1, 1.3, -1.0] }, setup: { yaw: PI + 0.3, normanPos: [0.32, 0.03, 0.2] } },
};
