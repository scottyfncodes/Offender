// Handmade surfaces. Every material is a standard lit material with three things added in the shader,
// all driven by position in the world so they need no textures: a pressed, uneven surface for the light
// to catch, colour that is never quite even, and wear where hands and feet would have put it.

const KIND = { clay: 0, fabric: 1, wood: 2, paint: 3, concrete: 4, metal: 5, ceramic: 6, paper: 7 };
const BY_SLOT = {
  fabric: ['blanket', 'blanketStripe', 'blanket2', 'pillow', 'mattress', 'cardigan', 'cardiganTrim', 'uniform', 'uniform2', 'rug', 'rugStripe', 'slipper', 'slipperIn', 'guard', 'guard2', 'guardShirt', 'paperShade', 'lampShade'],
  wood: ['wood', 'woodDark', 'cork', 'chess'],
  paint: ['wallLo', 'wallHi', 'wallTrim', 'ceiling', 'dark', 'wallCut', 'iconWall', 'iconLedge'],
  concrete: ['floor', 'corrFloor', 'sill', 'iconGround'],
  metal: ['bars', 'barsPlate', 'steel', 'lampBody', 'fixture', 'wire'],
  ceramic: ['mug', 'mugBand', 'plate', 'glass', 'mirror', 'pot'],
  paper: ['paper', 'card1', 'card2', 'card3', 'card4', 'posterSky', 'posterSun', 'posterHill', 'posterBand', 'paperBag', 'tape', 'book1', 'book2', 'book3', 'book4', 'bookFreedom', 'board', 'boardEdge', 'line', 'chart', 'scratch', 'ink'],
};
const kindOf = (slot) => { for (const k in BY_SLOT) if (BY_SLOT[k].includes(slot)) return k; return 'clay'; };
//                 roughness, metalness, bump (m), fuzz, wear
const SPEC = {
  clay:     [0.80, 0.0, 0.0034, 0.10, 0.0],
  fabric:   [1.00, 0.0, 0.0022, 0.42, 0.0],
  wood:     [0.68, 0.0, 0.0016, 0.04, 0.5],
  paint:    [0.88, 0.0, 0.0013, 0.02, 1.0],
  concrete: [0.95, 0.0, 0.0022, 0.02, 0.6],
  metal:    [0.46, 0.55, 0.0009, 0.0, 0.8],
  ceramic:  [0.26, 0.0, 0.0006, 0.0, 0.0],
  paper:    [0.94, 0.0, 0.0005, 0.03, 0.2],
};

const NOISE = /* glsl */`
varying vec3 vWPos;
uniform float uKind, uBump, uFuzz, uWear;
float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fb3(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a * n3(p); p = p * 2.02 + 11.; a *= .5; } return s; }
// how far the surface stands proud, 0..1, for each kind of making
float surfaceH(vec3 p, float fine){
  if (uKind < .5) return fb3(p * 13.) + sin(fb3(p * 7.) * 46.) * .10 * fine + n3(p * 70.) * .18 * fine;   // thumbs, and their prints
  if (uKind < 1.5) return fb3(p * 22.) * .6 + n3(p * 160.) * .7 * fine;                                    // felt and wool
  if (uKind < 2.5) return fb3(p * vec3(7., 46., 7.)) * .8 + n3(p * 90.) * .2 * fine;                       // grain
  if (uKind < 3.5) return fb3(p * vec3(5., 34., 5.)) * .7 + n3(p * 60.) * .25 * fine;                      // brushed on, more than once
  if (uKind < 4.5) return fb3(p * 16.) * .8 + n3(p * 130.) * .5 * fine;                                    // poured and pitted
  if (uKind < 5.5) return n3(p * 34.) * .6 + n3(p * 110.) * .3 * fine;
  if (uKind < 6.5) return fb3(p * 9.) * .5;
  return n3(p * 220.) * .5 * fine;
}
`;

export function clayMaterial(THREE, slot, color, o = {}) {
  const kind = kindOf(slot);
  const [rough, metal, bump, fuzz, wear] = SPEC[kind];
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const uniforms = { uKind: { value: KIND[kind] }, uBump: { value: bump * (o.bump ?? 1) }, uFuzz: { value: fuzz }, uWear: { value: wear * (o.wear ?? 1) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
        {
          vec3 p = vWPos; float fine = clamp(2.2 / length(vViewPosition), 0., 1.);
          vec3 c = diffuseColor.rgb;
          c *= .93 + .14 * fb3(p * 3.1 + uKind);                                           // never one flat colour
          if (uKind > 2.5 && uKind < 3.5) {                                                // painted walls
            float where = .10 + .95 * smoothstep(.30, .0, p.y) + .40 * exp(-pow((p.y - 1.0) / .14, 2.));   // skirting height, and where shoulders rub
            float chip = smoothstep(.80 - .17 * where, .83 - .17 * where, fb3(p * 10.) + .22 * n3(p * 37.) * fine);
            c = mix(c, mix(c, vec3(.80, .76, .68), .72) * .96, chip * uWear * .9);        // old plaster shows through
            c *= 1. - .20 * smoothstep(.55, .0, p.y) * fb3(p * 4.);                        // and the floor line is never clean
            c *= .97 + .05 * n3(p * vec3(3., 44., 3.));                                    // brush marks
          } else if (uKind > 1.5 && uKind < 2.5) {
            c *= .84 + .30 * n3(p * vec3(6., 74., 6.) + 3.);
            c = mix(c, c * 1.22, smoothstep(.62, .7, fb3(p * 9.)) * uWear * .5);           // edges rubbed pale
          } else if (uKind > 3.5 && uKind < 4.5) {
            c *= .90 + .18 * n3(p * 54.) * fine + .04;
            c *= 1. - .16 * smoothstep(.52, .72, fb3(p * 2.3)) * uWear;                    // old spills
          } else if (uKind > 4.5 && uKind < 5.5) {
            float chip = smoothstep(.70, .76, n3(p * 26.) * .7 + n3(p * 70.) * .3 * fine);
            c = mix(c, c * 1.5 + .06, chip * uWear * .7);                                  // paint knocked off the iron
          } else if (uKind > .5 && uKind < 1.5) {
            c *= .88 + .22 * n3(p * 150.) * fine + .02;
          }
          diffuseColor.rgb = c;
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (fb3(vWPos * 9.) - .5) * .16, .05, 1.);')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        {
          float fine = clamp(2.2 / length(vViewPosition), 0., 1.);
          float hC = surfaceH(vWPos, fine);
          vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
          float dhx = dFdx(hC), dhy = dFdy(hC);
          vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx);
          float det = dot(dpdx, r1);
          vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
          normal = normalize(abs(det) * normal - uBump * grad);
        }`)
      .replace('#include <opaque_fragment>', /* glsl */`
        outgoingLight += uFuzz * pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6) * diffuseColor.rgb * .55;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'clay' + kind;
  return m;
}

// Nothing made by hand has a true edge. Push every vertex a few millimetres by where it is in the world.
const hash3 = (x, y, z) => { let n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
const noise3 = (x, y, z) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t), xf = s(x - xi), yf = s(y - yi), zf = s(z - zi), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), xf), L(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), xf), yf),
           L(L(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), xf), L(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), xf), yf), zf);
};
const CRISP = new Set(['eye', 'mouth', 'wire', 'ink', 'string', 'board', 'sky', 'glowWarm', 'glowCool', 'line', 'chart', 'scratch', 'tea']);
export function wobble(THREE, root, meshes, amount = 0.006) {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3(), inv = new THREE.Matrix4();
  for (const m of meshes) {
    if (m.userData.still || CRISP.has(m.userData.slot)) continue;
    const pos = m.geometry.attributes.position;
    const sc = new THREE.Vector3().setFromMatrixScale(m.matrixWorld);
    const size = new THREE.Box3().setFromBufferAttribute(pos).getSize(new THREE.Vector3()).multiply(sc);
    const amp = Math.min(amount, Math.max(size.x, size.y, size.z) * 0.035);      // small things move less
    inv.copy(m.matrixWorld).invert();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      // a direction that depends only on the place, so vertices that meet still meet afterwards
      const x = v.x, y = v.y, z = v.z;
      v.x += ((noise3(x * 9, y * 9, z * 9) - 0.5) * 2 + (noise3(x * 31 + 7, y * 31, z * 31) - 0.5) * 0.5) * amp;
      v.y += ((noise3(x * 9 + 40, y * 9 + 3, z * 9) - 0.5) * 2 + (noise3(x * 31, y * 31 + 9, z * 31) - 0.5) * 0.5) * amp;
      v.z += ((noise3(x * 9 + 11, y * 9, z * 9 + 60) - 0.5) * 2 + (noise3(x * 31, y * 31, z * 31 + 5) - 0.5) * 0.5) * amp;
      v.applyMatrix4(inv);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
  }
}
