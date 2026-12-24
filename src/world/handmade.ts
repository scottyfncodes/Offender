// Handmade surfaces, for a phone.
// One lit material draws everything. Each vertex carries its colour and what it is made of; the shader
// adds what a hand would: an uneven pressed surface, colour that is never flat, wear where shoulders
// and shoes have been. All of it comes from one small tiling noise texture, looked up by position in
// the world, so nothing needs unwrapping and the whole set is a handful of draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PALETTE: Record<string, string> = {
  wallLo: '#8ea68f', wallTrim: '#6f8a76', wallHi: '#e7dcc2', ceiling: '#d9d2bf', floor: '#b3ada1', corrFloor: '#98958c', line: '#d9b54a',
  dark: '#3c4743', bars: '#4f5e59', barsPlate: '#3f4c48', sill: '#c9c2b2', fixture: '#cfd3cb',
  steel: '#8f9b9b', mattress: '#e3dccb', blanket: '#6d8cab', blanketStripe: '#e9e1cf', blanket2: '#a45c4a', pillow: '#f2ecde',
  wood: '#b07c4f', woodDark: '#7a5236', cork: '#c2935e', string: '#c8402f', paper: '#efe8d6', ink: '#2c2a2c', plate: '#f1ece0', pastry: '#b9783f', icing: '#f6efe1', paperBag: '#c9a36b',
  book1: '#b5523b', book2: '#d2a23f', book3: '#3f7f7a', book4: '#5c6f9c', bookFreedom: '#c8402f', glass: '#cfe6ea', radio: '#c96f4a', radioDial: '#efe8d6',
  posterSky: '#f2c96d', posterSun: '#e4573d', posterHill: '#4f8a78', posterBand: '#2f5d5c',
  card1: '#7fb7c9', card2: '#f0a35e', card3: '#9bc48b', card4: '#e98b8b', chess: '#d8cfba', tape: '#e9dfbf', scratch: '#6f8272',
  pot: '#c4683f', soil: '#4a3a2e', leaf: '#5f9d57', leafDark: '#3f7343', mug: '#f0ead9', mugBand: '#6d8cab', tea: '#9a5b34',
  lampBody: '#3f6f77', lampShade: '#e6b84f', paperShade: '#f0dcae', mirror: '#bcd3d6',
  rug: '#c4573d', rugStripe: '#edd9b2', slipper: '#9a3f3a', shoe: '#3a3533',
  nSkin: '#dcab8b', nNose: '#d39a7c', nHair: '#57402f', cardigan: '#ad8a4a', cardiganTrim: '#8e6f37', uniform: '#93a9bd', uniform2: '#6f8aa3', eye: '#26221f', mouth: '#8a4b3c', wire: '#2f2c2b',
  wSkin: '#c99672', wHair: '#f1eee6', dSkin: '#e0b494', dHair: '#5b4636', guard: '#34455e', guard2: '#2b3950', guardShirt: '#c9d3dc',
  // the rest of the prison
  lauLo: '#5f8f94', lauTrim: '#d8e4e0', lauHi: '#c9d8d4', wrkLo: '#8a5140', wrkTrim: '#5c3529', wrkHi: '#b98566', yrdLo: '#5d6468', yrdTrim: '#474d52', yrdHi: '#777f83', gatLo: '#4a4550', gatTrim: '#8f3a2e', gatHi: '#6b6470',
  cap: '#2b3331', tileA: '#a49e92', tileB: '#968f83', lauA: '#c7d2ce', lauB: '#8fa9a8', wrkA: '#8f7760', wrkB: '#806a55', yrdA: '#68705a', yrdB: '#5f6853', gatA: '#77737a', gatB: '#6a666e', ply: '#b48a58', plyEdge: '#8a6238',
  white: '#e9ebe4', chrome: '#a9b4b6', door: '#2a3b44', crate: '#b98a54', crateDark: '#8d6539', barrel: '#4f7a86', barrelHoop: '#38535c', stone: '#8d8890', locker: '#4f86a8', lockerDark: '#3a6480', sheetA: '#f0ece0', sheetB: '#c5d7e2', sheetC: '#efc9a4', peg: '#c96f4a',
  grassA: '#6f9a4c', grassB: '#557f40', grassC: '#8db25c', dust: '#d9b87e', gravel: '#a7a49a', water: '#7fb0c4', crack: '#d8c8a4', grate: '#22292a', fuse: '#e0b23c', fuseDark: '#2a2a28', red: '#c0392b', green: '#4fa86a',
  noodle: '#f08a2c', noodleBand: '#fff1d0', noodleRed: '#d63f2a', gold: '#ffd257', marbleA: '#5ab4e8', marbleB: '#e8605a', marbleC: '#7ed07a', keyGold: '#ffcf4a', dogA: '#a8713f', dogB: '#5a3a24', dogC: '#e8d8bf', torch: '#33383a', basket: '#c79a5c', basketDark: '#9b7440', skin3: '#8a5a3c', skin4: '#6b4530', hairB: '#2b2320', hairG: '#b9aa98',
};

const KIND = { clay: 0, fabric: 1, wood: 2, paint: 3, concrete: 4, metal: 5, ceramic: 6, paper: 7 } as const;
type Kind = keyof typeof KIND;
const BY_KIND: Record<Exclude<Kind, 'clay'>, string[]> = {
  fabric: ['blanket', 'blanketStripe', 'blanket2', 'pillow', 'mattress', 'cardigan', 'cardiganTrim', 'uniform', 'uniform2', 'rug', 'rugStripe', 'slipper', 'guard', 'guard2', 'guardShirt', 'paperShade', 'lampShade', 'sheetA', 'sheetB', 'sheetC', 'dogA', 'dogB', 'dogC'],
  wood: ['wood', 'woodDark', 'cork', 'chess', 'crate', 'crateDark', 'ply', 'plyEdge', 'basket', 'basketDark'],
  paint: ['wallLo', 'wallHi', 'wallTrim', 'ceiling', 'dark', 'lauLo', 'lauTrim', 'lauHi', 'wrkLo', 'wrkTrim', 'wrkHi', 'gatTrim', 'fuse', 'red', 'green', 'locker', 'lockerDark', 'barrel'],
  concrete: ['floor', 'corrFloor', 'sill', 'yrdLo', 'yrdTrim', 'yrdHi', 'gatLo', 'gatHi', 'cap', 'tileA', 'tileB', 'wrkA', 'wrkB', 'yrdA', 'yrdB', 'gatA', 'gatB', 'stone', 'gravel', 'dust', 'crack'],
  metal: ['bars', 'barsPlate', 'steel', 'lampBody', 'fixture', 'wire', 'chrome', 'grate', 'fuseDark', 'barrelHoop', 'torch', 'door', 'keyGold'],
  ceramic: ['mug', 'mugBand', 'plate', 'glass', 'mirror', 'pot', 'eye', 'tea', 'white', 'lauA', 'lauB', 'marbleA', 'marbleB', 'marbleC', 'water'],
  paper: ['paper', 'card1', 'card2', 'card3', 'card4', 'posterSky', 'posterSun', 'posterHill', 'posterBand', 'paperBag', 'tape', 'book1', 'book2', 'book3', 'book4', 'bookFreedom', 'line', 'scratch', 'ink', 'mouth', 'string', 'noodle', 'noodleBand', 'noodleRed', 'gold'],
};
const kindOf = (slot: string): number => { for (const k in BY_KIND) if (BY_KIND[k as keyof typeof BY_KIND].includes(slot)) return KIND[k as Kind]; return KIND.clay; };
/** Things that are drawn or machined keep their shape; everything else is slightly out of true. */
const CRISP = new Set(['eye', 'mouth', 'wire', 'ink', 'string', 'line', 'scratch', 'tea']);

// ------------------------------------------------------------------ noise, made once
const hash3 = (x: number, y: number, z: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
function noise3(x: number, y: number, z: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t: number) => t * t * (3 - 2 * t), xf = s(x - xi), yf = s(y - yi), zf = s(z - zi), L = (a: number, b: number, t: number) => a + (b - a) * t;
  return L(L(L(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), xf), L(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), xf), yf),
           L(L(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), xf), L(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), xf), yf), zf);
}

/** A tiling texture with three sizes of irregularity: lumps in red, marks in green, grain in blue. */
function makeNoise(): THREE.DataTexture {
  const N = 256, data = new Uint8Array(N * N * 4);
  const tile = (x: number, y: number, period: number, seed: number) => {      // value noise that wraps at `period`
    const xi = Math.floor(x), yi = Math.floor(y), s = (t: number) => t * t * (3 - 2 * t), xf = s(x - xi), yf = s(y - yi);
    const h = (a: number, b: number) => hash3(((a % period) + period) % period, ((b % period) + period) % period, seed);
    return (h(xi, yi) * (1 - xf) + h(xi + 1, yi) * xf) * (1 - yf) + (h(xi, yi + 1) * (1 - xf) + h(xi + 1, yi + 1) * xf) * yf;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 4;
    data[i] = 255 * (tile(u * 6, v * 6, 6, 1) * 0.6 + tile(u * 13, v * 13, 13, 2) * 0.4);
    data[i + 1] = 255 * (tile(u * 28, v * 28, 28, 3) * 0.6 + tile(u * 57, v * 57, 57, 4) * 0.4);
    data[i + 2] = 255 * (tile(u * 128, v * 128, 128, 5) * 0.55 + hash3(x, y, 6) * 0.45);
    data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
let noiseTex: THREE.DataTexture | null = null;

// ------------------------------------------------------------------ light the rules know about
// Torches, cameras and searchlights are drawn from the same looks the rules take: a row of distances per light,
// one per direction, says how far it gets before something is in the way. If he is lit, he is seen.
export const RAYS = 96, LIGHTS = 14;
const rayTex = new THREE.DataTexture(new Float32Array(RAYS * LIGHTS), RAYS, LIGHTS, THREE.RedFormat, THREE.FloatType);
rayTex.minFilter = rayTex.magFilter = THREE.NearestFilter; rayTex.needsUpdate = true;
const none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); none.needsUpdate = true;
export const LIT = {
  uRays: { value: rayTex }, uN: { value: 0 },
  uA: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector4()) },        // x, z, facing x, facing z
  uB: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector4()) },        // half angle, reach, strength, 1 = a pool of light and not a cone
  uC: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector3()) },
  uLamp: { value: none as THREE.Texture }, uLampBox: { value: new THREE.Vector4(0, 0, 0, 0) }, uLampK: { value: 1 },
  uMe: { value: new THREE.Vector3(0, 0, 0) },                                      // where he is, and whether walls should step aside for him
};
const FRAG_HEAD = /* glsl */`
uniform highp sampler2D uRays; uniform int uN; uniform vec4 uA[${LIGHTS}]; uniform vec4 uB[${LIGHTS}]; uniform vec3 uC[${LIGHTS}];
uniform sampler2D uLamp; uniform vec4 uLampBox; uniform float uLampK; uniform vec3 uMe; uniform float uCut;
uniform sampler2D uNoise; uniform float uFade;
uniform float uGlow; varying vec3 vWPos; varying vec3 vWN; varying float vKind;
vec3 hmNoise;
float hmB2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
float hmB4(vec2 a){ return hmB2(.5 * a) * .25 + hmB2(a); }
`;

/** The one material. Every instance shares a program; only `uFade` (for cut-away walls) differs. */
export type Hand = THREE.MeshStandardMaterial & { fade: { value: number }; cut: { value: number }; glow: { value: number } };
export function handmade(): Hand {
  noiseTex ??= makeNoise();
  const fade = { value: 1 };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }) as Hand;
  m.fade = fade; m.cut = { value: 0 }; m.glow = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNoise = { value: noiseTex }; sh.uniforms.uFade = fade; sh.uniforms.uCut = m.cut; sh.uniforms.uGlow = m.glow; Object.assign(sh.uniforms, LIT);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aKind; varying vec3 vWPos; varying vec3 vWN; varying float vKind;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n
#ifdef USE_INSTANCING
vWPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
#else
vWPos = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);
#endif
vKind = aKind;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <clipping_planes_fragment>', /* glsl */`#include <clipping_planes_fragment>
        if (uCut > .5 && uMe.z > .5 && vWPos.y > .30) {                             // whatever stands between him and the camera thins out
          vec2 q = vWPos.xz - uMe.xy; float k = smoothstep(1.15, .7, abs(q.x)) * smoothstep(-.05, .12, q.y) * smoothstep(1.75, 1.2, q.y);
          if (hmB4(gl_FragCoord.xy) + .02 < k * .84) discard;
        }
        if (uFade < .995 && hmB4(gl_FragCoord.xy) + .04 > uFade) discard;          // walls step aside as a screen of dots, with no sorting to pay for`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        {
          float k = floor(vKind + .5);
          bool stroked = k > 1.5 && k < 3.5;                                  // wood and paint run in one direction
          vec3 q = vWPos * (stroked ? vec3(.55, 3.2, .55) : vec3(1.)) * 1.15;
          vec3 w = pow(abs(vWN), vec3(4.)); w /= (w.x + w.y + w.z);
          hmNoise = texture2D(uNoise, q.zy).rgb * w.x + texture2D(uNoise, q.xz).rgb * w.y + texture2D(uNoise, q.xy).rgb * w.z;
          float fine = clamp(2.4 / length(vViewPosition), 0., 1.);
          vec3 c = diffuseColor.rgb * (.90 + .20 * hmNoise.r);                // never one flat colour
          if (k == 3.) {
            float y = vWPos.y;
            float where = .06 + .95 * smoothstep(.30, .0, y) + .42 * exp(-pow((y - 1.0) / .14, 2.));   // skirting height, and where shoulders rub
            where *= .45 + .55 * sin(vWPos.x * 1.9 + vWPos.z * 2.6 + y * 1.3) * sin(vWPos.x * .7 - vWPos.z * 1.1 + 2.);   // in patches, never evenly
            float chip = smoothstep(.77 - .22 * where, .79 - .22 * where, hmNoise.r * .6 + hmNoise.g * .4);
            float pale = dot(c, vec3(.3, .6, .1));
            c = mix(c, mix(c, vec3(.61, .55, .44), .7), chip * (1. - pale * .75));   // old plaster shows through, most on the dark paint
            c *= 1. - .22 * smoothstep(.55, .0, y) * hmNoise.g;               // and the floor line is never clean
          } else if (k == 2.) { c *= .82 + .34 * hmNoise.g; }
          else if (k == 4.) { c *= (.90 + .20 * hmNoise.b * fine) * (1. - .16 * smoothstep(.58, .8, hmNoise.r)); }
          else if (k == 5.) { c = mix(c, c * 1.5 + .04, smoothstep(.70, .78, hmNoise.g * .75 + hmNoise.b * .25) * .6); }
          else if (k == 1.) { c *= .88 + .24 * hmNoise.b * fine; }
          diffuseColor.rgb = c;
        }`)
      .replace('#include <roughnessmap_fragment>', /* glsl */`#include <roughnessmap_fragment>
        { float k = floor(vKind + .5);
          roughnessFactor = (k == 0. ? .80 : k == 1. ? 1. : k == 2. ? .68 : k == 3. ? .88 : k == 4. ? .95 : k == 5. ? .46 : k == 6. ? .24 : .94) + (hmNoise.r - .5) * .14; }`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = floor(vKind + .5) == 5. ? .5 : 0.;')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        {
          float k = floor(vKind + .5), fine = clamp(2.4 / length(vViewPosition), 0., 1.);
          float h = k == 0. ? hmNoise.r + hmNoise.g * .5 + hmNoise.b * .2 * fine                // thumbs
                  : k == 1. ? hmNoise.g * .3 + hmNoise.b * .9 * fine                             // felt
                  : k == 4. ? hmNoise.g * .5 + hmNoise.b * .6 * fine                             // poured
                  : k == 6. ? hmNoise.r * .4 : k == 7. ? hmNoise.b * .3 * fine
                  : hmNoise.g * .8 + hmNoise.b * .2 * fine;                                      // grain and brush
          float amt = k == 0. ? .0042 : k == 1. ? .0024 : k == 2. ? .0018 : k == 3. ? .0015 : k == 4. ? .0022 : k == 5. ? .0010 : k == 6. ? .0006 : .0005;
          vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
          vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx);
          float det = dot(dpdx, r1);
          normal = normalize(abs(det) * normal - amt * sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
        }`)
      .replace('#include <opaque_fragment>', /* glsl */`
        { float k = floor(vKind + .5); float fuzz = k == 1. ? .42 : k == 0. ? .10 : .02;        // wool catches the light at its edge
          outgoingLight += fuzz * pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6) * diffuseColor.rgb * .5;
          vec3 wn = normalize(vWN), dif = diffuseColor.rgb;
          if (uLampBox.z > 0.) {                                                                // lamps and corners, worked out when the room was built
            vec4 lm = texture2D(uLamp, (vWPos.xz + wn.xz * .34 - uLampBox.xy) / uLampBox.zw);
            float low = smoothstep(1.5, .0, vWPos.y);
            outgoingLight *= mix(1., lm.a, low * (.45 + .55 * max(0., wn.y)));
            outgoingLight += dif * lm.rgb * 2. * uLampK * (.42 + .58 * max(0., wn.y)) * (.55 + .45 * low);
          }
          for (int i = 0; i < ${LIGHTS}; i++) {
            if (i >= uN) break;
            vec4 a = uA[i], b = uB[i]; vec2 d = vWPos.xz + wn.xz * .03 - a.xy; float L = length(d);
            if (L > b.y + .25) continue;
            float lit, rim;
            if (b.w > .5) { lit = smoothstep(b.y, b.y - .22, L); rim = smoothstep(b.y - .20, b.y - .07, L) * lit; }
            else {
              float ang = atan(d.x * a.w - d.y * a.z, dot(d, a.zw)), u = ang / b.x; if (abs(u) > 1.02) continue;
              float s = clamp(u * .5 + .5, 0., 1.) * float(${RAYS - 1}), f = floor(s);
              float da = texelFetch(uRays, ivec2(int(f), i), 0).r, db = texelFetch(uRays, ivec2(int(min(f + 1., float(${RAYS - 1}))), i), 0).r;
              float reach = abs(da - db) > .6 ? (s - f < .5 ? da : db) : mix(da, db, s - f);
              float side = (1. - abs(u)) * L * b.x;                                           // distance in from the edge of the beam
              float stop = step(reach, b.y - .02) ;                                           // did it hit something, or just run out?
              lit = smoothstep(reach + mix(0., .16, stop), reach + mix(-.35, .06, stop), L) * smoothstep(0., .10, side) * smoothstep(.12, .4, L);
              rim = lit * max(smoothstep(.15, .05, side), smoothstep(reach - .32, reach - .16, L) * (1. - stop));
              lit *= mix(1.25, .55, L / b.y) * mix(.8, 1.1, 1. - abs(u));
            }
            float face = wn.y > .6 ? .9 : .35 + .75 * max(0., -dot(wn.xz, d / max(L, .001)));
            float up = smoothstep(1.55, .9, vWPos.y);
            outgoingLight += (dif * .95 + .045) * uC[i] * lit * face * up * b.z;
            if (wn.y > .6 && vWPos.y < .2) outgoingLight += uC[i] * rim * .16 * b.z;
          }
          outgoingLight += dif * uGlow; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'handmade';
  return m;
}

// ------------------------------------------------------------------ building things
export interface Opt { rot?: [number, number, number]; scale?: [number, number, number]; part?: string; still?: boolean; r?: number; seg?: number; /** how many facets a rounded edge gets */ q?: number; }

/** Collects shapes, bakes colour and material kind into their vertices, and merges each part into one mesh. */
export class Builder {
  /** Fewer facets on round things, for people who are only ever seen from across the room. */
  static detail = 1;
  private static seg(n: number): number { return Math.max(5, Math.round(n * Builder.detail)); }
  part = 'props';
  private parts = new Map<string, THREE.BufferGeometry[]>();
  constructor(private origin: [number, number, number] = [0, 0, 0], private amount = 0.007, private seed = 0, private q = 3) {}

  add(geo: THREE.BufferGeometry, slot: string, x: number, y: number, z: number, o: Opt = {}): void {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))), new THREE.Vector3(...(o.scale ?? [1, 1, 1])));
    this.place(geo, slot, m, o);
  }
  place(geo: THREE.BufferGeometry, slot: string, m: THREE.Matrix4, o: Opt = {}): void {
    const g = geo.index ? geo.toNonIndexed() : geo;                       // one form for everything, so parts can be merged
    g.applyMatrix4(m);
    const pos = g.attributes.position as THREE.BufferAttribute;
    if (!o.still && !CRISP.has(slot)) {
      g.computeBoundingBox();
      const size = g.boundingBox!.getSize(new THREE.Vector3()), amp = Math.min(this.amount, Math.max(size.x, size.y, size.z) * 0.035), s = this.seed;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);            // moved by where it is, so vertices that meet still meet
        pos.setXYZ(i,
          px + ((noise3(px * 9 + s, py * 9, pz * 9) - 0.5) * 2 + (noise3(px * 31 + 7, py * 31, pz * 31 + s) - 0.5) * 0.5) * amp,
          py + ((noise3(px * 9 + 40, py * 9 + 3 + s, pz * 9) - 0.5) * 2 + (noise3(px * 31, py * 31 + 9, pz * 31) - 0.5) * 0.5) * amp,
          pz + ((noise3(px * 9 + 11, py * 9, pz * 9 + 60 + s) - 0.5) * 2 + (noise3(px * 31, py * 31, pz * 31 + 5) - 0.5) * 0.5) * amp);
      }
    }
    const [ox, oy, oz] = this.origin;
    if (ox || oy || oz) g.translate(-ox, -oy, -oz);
    const hex = PALETTE[slot];
    if (!hex) throw new Error(`no colour for ${slot}`);
    const c = new THREE.Color(hex), n = pos.count, col = new Float32Array(n * 3), kind = new Float32Array(n).fill(kindOf(slot));
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
    g.deleteAttribute('uv');
    const key = o.part ?? this.part;
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key)!.push(g);
  }
  box(w: number, h: number, d: number, slot: string, x: number, y: number, z: number, o: Opt = {}): void {
    const r = o.r ?? 0.02;
    this.add(r <= 0 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, Builder.detail < 1 ? 1 : o.q ?? this.q, Math.min(r, 0.49 * Math.min(w, h, d))), slot, x, y, z, o);
  }
  cyl(rt: number, rb: number, h: number, slot: string, x: number, y: number, z: number, o: Opt = {}): void { this.add(new THREE.CylinderGeometry(rt, rb, h, Builder.seg(o.seg ?? 18)), slot, x, y, z, o); }
  ball(r: number, slot: string, x: number, y: number, z: number, o: Opt = {}): void { this.add(new THREE.SphereGeometry(r, Builder.seg(o.seg ?? 20), Builder.seg((o.seg ?? 20) * 0.7)), slot, x, y, z, o); }
  limb(a: [number, number, number], b: [number, number, number], r: number, slot: string, o: Opt = {}): void {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    this.place(new THREE.CapsuleGeometry(r, len, Builder.detail < 1 ? 3 : 5, Builder.seg(12)), slot, new THREE.Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), o);
  }
  /** One mesh per part. `into` receives them; the returned map lets walls be faded and doors be moved. */
  build(into: THREE.Object3D, shadows = true): Map<string, THREE.Mesh<THREE.BufferGeometry, Hand>> {
    const out = new Map<string, THREE.Mesh<THREE.BufferGeometry, Hand>>();
    for (const [key, list] of this.parts) {
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      const mesh = new THREE.Mesh(merged, handmade());
      mesh.name = key; mesh.castShadow = shadows; mesh.receiveShadow = true;
      into.add(mesh); out.set(key, mesh);
    }
    this.parts.clear();
    return out;
  }
}
