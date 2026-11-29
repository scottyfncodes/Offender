// Eight interpretations of the same scene. A look is: a camera, a little lighting, how surfaces are made,
// and the shader that turns the passes into a picture.

import { clayMaterial } from './clay.js';

export const GLSL_COMMON = /* glsl */`
precision highp float;
uniform sampler2D tBeauty, tAlbedo, tLight, tNormal, tDepth;
uniform vec2 res, grid;
uniform float near, far, seed, exposure, isOrtho, px;
varying vec2 vUv;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + 17.; a *= .5; } return s; }
vec3 toS(vec3 c){ return pow(clamp(c, 0., 1.), vec3(1./2.2)); }
vec3 tone(vec3 c){ c *= exposure; return clamp((c*(2.51*c + .03)) / (c*(2.43*c + .59) + .14), 0., 1.); }
vec3 beauty(vec2 uv){ return toS(tone(texture2D(tBeauty, uv).rgb)); }
vec3 albedo(vec2 uv){ return toS(texture2D(tAlbedo, uv).rgb); }
vec3 lightc(vec2 uv){ return toS(tone(texture2D(tLight, uv).rgb)); }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
float rawDepth(vec2 uv){ return texture2D(tDepth, uv).x; }
float depth(vec2 uv){ float d = rawDepth(uv); if (isOrtho > .5) return near + d*(far - near);
  float z = d*2. - 1.; return 2.*near*far / (far + near - z*(far - near)); }
vec3 nrm(vec2 uv){ return texture2D(tNormal, uv).xyz*2. - 1.; }
// an outline wherever depth or surface direction breaks; w is the line half-width in output pixels
float edge(vec2 uv, float w){
  vec2 o = w * px / res; float d0 = depth(uv);
  float dl = depth(uv - vec2(o.x,0.)), dr = depth(uv + vec2(o.x,0.)), du = depth(uv + vec2(0.,o.y)), dd = depth(uv - vec2(0.,o.y));
  float lap = abs(dl + dr - 2.*d0) + abs(du + dd - 2.*d0);
  float de = smoothstep(.010, .030, lap / d0);
  vec3 n0 = nrm(uv);
  float nd = max(max(distance(n0, nrm(uv - vec2(o.x,0.))), distance(n0, nrm(uv + vec2(o.x,0.)))),
                 max(distance(n0, nrm(uv + vec2(0.,o.y))), distance(n0, nrm(uv - vec2(0.,o.y)))));
  return max(de, smoothstep(.45, .8, nd));
}
float dots(vec2 p, float ang, float cell, float v){
  float c = cos(ang), s = sin(ang); vec2 q = vec2(c*p.x - s*p.y, s*p.x + c*p.y) / (cell * px);
  vec2 g = fract(q) - .5; float r = sqrt(clamp(v, 0., 1.)) * .74; return smoothstep(r + .07, r - .07, length(g));
}
vec3 sat(vec3 c, float k){ return mix(vec3(lum(c)), c, k); }
`;

// ---------------------------------------------------------------- cameras
// Portrait first: every frame is an iPhone browser viewport (390 x 664).
export const CAMERAS = {
  // 1 · over his shoulder, inside the cell: as close as the game could ever sit
  shoulder: { type: 'persp', fov: 50, pos: [0.95, 1.9, 2.75], target: [-0.12, 1.12, -1.0], hide: ['front'], setup: { yaw: Math.PI - 0.75, normanPos: [0.12, 0.03, 0.35] } },
  // 2 · from the corridor, through the bars
  bars: { type: 'persp', fov: 50, pos: [0.0, 1.42, 3.72], target: [0.0, 1.42, -1.8], setup: { yaw: Math.PI + 0.3, normanPos: [0.32, 0.03, 0.2] } },
  // 3 · the play camera proposed in the design: raised, following, front of the cell cut away
  diorama: { type: 'persp', fov: 40, pos: [1.25, 5.3, 5.3], target: [0.0, 0.85, -0.35], remove: ['ceiling', 'corrCeil', 'front', 'sideFront', 'sidePiers', 'sideBack'], stubs: ['front'], setup: { yaw: 0.35 } },
  // 4 · the whole block as a doll's house: the far end of the range
  dollhouse: { type: 'ortho', height: 10.8, pos: [5.74 + 0.25, 12.86 + 0.9, 14.2 + 2.7], target: [0.25, 0.9, 2.7], near: 1, far: 50,
    remove: ['ceiling', 'corrCeil', 'oppCeil', 'front', 'wallR', 'onR', 'oppBack', 'sky'], removeIf: (m) => m.userData.part === 'oppWalls' && m.position.x > 0,
    stubs: ['front', 'wallR', 'oppBack', 'oppWalls'], setup: { yaw: 0.5, doyle: { pos: [-0.9, 0, 3.1], yaw: Math.PI * 0.5 } } },
  // 5 · eye level, a step inside the door
  eye: { type: 'persp', fov: 60, pos: [-0.72, 1.42, 1.5], target: [0.55, 1.12, -0.9], setup: { yaw: -0.5, normanPos: [0.3, 0.03, 0.15] } },
  // 6 · close on his face, the block behind him
  portrait: { type: 'persp', fov: 46, pos: [-0.2, 1.32, -0.95], target: [0.2, 1.2, 0.5], setup: { yaw: Math.PI + 0.02, doyle: { pos: [1.35, 0, 3.15], yaw: Math.PI * 1.25 } } },
  // 7 · the classic follow camera, behind and above
  follow: { type: 'persp', fov: 58, pos: [-0.1, 2.5, -1.56], target: [0.2, 0.95, 1.7], setup: { yaw: 0.12, pose: 'wave', normanPos: [0.28, 0.03, 0.85], doyle: { pos: [-0.85, 0, 3.15], yaw: Math.PI * 0.5 } } },
  // 8 · square-on from where the back wall was: a stage
  stage: { type: 'persp', fov: 23.5, pos: [0.0, 1.45, -7.6], target: [0.0, 1.42, 1.8], hide: ['wallBack', 'onBack', 'ceiling', 'corrCeil', 'oppCeil'], remove: ['sky'], setup: { yaw: Math.PI + 0.18, normanPos: [0.1, 0.03, 0.55], doyle: { pos: [-0.72, 0, 3.15], yaw: Math.PI * 0.5 } } },
};

const mix = (a, b, t) => a + (b - a) * t;

export const LOOKS = {
  // -------------------------------------------------------------- plain render, to check the set
  debug: {
    camera: CAMERAS.diorama, setup: CAMERAS.diorama.setup,
    frag: /* glsl */`void main(){ gl_FragColor = vec4(beauty(vUv), 1.); }`,
  },

  // -------------------------------------------------------------- 1 · STOP-MOTION (atlas family: 3D)
  'low-poly-3d': {
    name: 'Stop-motion', camera: CAMERAS.shoulder, setup: CAMERAS.shoulder.setup,
    exposure: 1.12,
    light: { sun: 6.5, hemi: 0.7, hemiSky: '#9db3c6', lamp: 2.6, bulb: 1.7, bounce: 2.4, shadowRadius: 4 },
    material: (slot, c, THREE) => {
      const soft = ['blanket', 'blanket2', 'pillow', 'mattress', 'cardigan', 'uniform', 'uniform2', 'rug', 'rugStripe', 'slipper', 'nHair', 'wHair'].includes(slot);
      const shiny = ['mug', 'glass', 'steel', 'plate', 'mirror', 'bars', 'barsPlate'].includes(slot);
      return new THREE.MeshStandardMaterial({ color: c, roughness: shiny ? 0.35 : soft ? 1 : 0.78, metalness: slot === 'steel' ? 0.5 : 0,
        bumpMap: clayBump(THREE), bumpScale: soft ? 2.2 : 1.1 });
    },
    uniforms: { focus: 2.75, aperture: 0.85 },
    frag: /* glsl */`
      uniform float focus, aperture;
      void main(){
        vec2 p = vUv * res;
        float d0 = depth(vUv);
        float coc = clamp(abs(d0 - focus) / d0 * aperture - .08, 0., 1.);
        vec3 acc = vec3(0.); float ws = 0.;
        for (int i = 0; i < 40; i++){
          float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 40.);
          vec2 u = vUv + vec2(cos(a), sin(a)) * r * coc * 13. * px / res;
          float ds = depth(u); float cs = clamp(abs(ds - focus) / ds * aperture - .08, 0., 1.);
          float w = (ds < d0 - .08) ? max(cs, .05) : 1.;       // sharp things in front do not smear backwards
          acc += texture2D(tBeauty, u).rgb * w; ws += w;
        }
        vec3 col = toS(tone(acc / ws));
        col = mix(col, col * col * (3. - 2. * col), .35);       // a little more shape in the mids
        col = pow(col, vec3(.96, 1., 1.06));                    // warm the shadows
        vec2 c = vUv - .5; col *= 1. - dot(c, c) * .55;
        col += (hash(p + seed) - .5) * .028;
        gl_FragColor = vec4(col, 1.);
      }`,
  },

  // -------------------------------------------------------------- THE APPROVED DIRECTION: stop-motion, properly
  // Hand-pressed clay, felt, worn paint; one warm practical light; a real lens with a shallow focus.
  stopmotion: {
    name: 'Stop-motion', camera: CAMERAS.shoulder, setup: CAMERAS.shoulder.setup,
    handmade: 0.007, exposure: 1.1,
    light: { sun: 6.5, hemi: 0.7, hemiSky: '#9db3c6', lamp: 2.6, bulb: 1.7, bounce: 2.4, shadowRadius: 4 },
    material: (slot, c, THREE) => clayMaterial(THREE, slot, c),
    uniforms: { focus: 2.75, aperture: 0.85, tilt: 0, aoAmt: 0.75, bloomAmt: 0.5, vig: 0.5, hdrClamp: 3.0 },
    frag: /* glsl */`
      uniform float focus, aperture, tilt, aoAmt, bloomAmt, vig, hdrClamp;
      float cocAt(float d, vec2 uv){ float c = abs(d - focus) / d * aperture - .06;
        return clamp(max(c, tilt * smoothstep(.16, .5, abs(uv.y - .5))), 0., 1.); }
      void main(){
        vec2 p = vUv * res; float d0 = depth(vUv); float coc = cocAt(d0, vUv);
        float jit = hash(p) * 6.2832;
        vec3 acc = vec3(0.), bl = vec3(0.); float ws = 0.;
        for (int i = 0; i < 48; i++){
          float a = float(i) * 2.39996 + jit, r = sqrt((float(i) + .5) / 48.); vec2 dir = vec2(cos(a), sin(a));
          vec2 u = vUv + dir * r * coc * 15. * px / res; float ds = depth(u); float cs = cocAt(ds, u);
          float w = (ds < d0 - .08) ? max(cs, .04) : 1.;                 // sharp things in front do not smear backwards
          acc += min(texture2D(tBeauty, u).rgb, vec3(hdrClamp)) * w; ws += w;
          vec3 hb = texture2D(tBeauty, vUv + dir * (.15 + r) * 34. * px / res).rgb;      // the lamp blooms a little
          bl += clamp(hb - vec3(1.1), 0., 2.2);
        }
        // things that touch darken each other, as they do on a real table-top set
        float occ = 0., rad = .055 / d0;
        for (int i = 0; i < 14; i++){
          float a = float(i) * 2.39996 + jit, r = sqrt((float(i) + .5) / 14.);
          float df = d0 - depth(vUv + vec2(cos(a) * res.y / res.x, sin(a)) * r * rad);
          occ += smoothstep(.012, .07, df) * smoothstep(.45, .12, df);
        }
        float ao = 1. - occ / 14. * aoAmt * (1. - coc * .7);
        vec3 lin = acc / ws * mix(vec3(.80, .74, .78), vec3(1.), ao) * mix(.82, 1., ao) + bl / 48. * bloomAmt;
        vec3 col = toS(tone(lin));
        col = mix(col, col * col * (3. - 2. * col), .28);
        col = pow(col, vec3(.97, 1., 1.05));                             // warm the shadows
        col = col * .975 + .02;                                          // film blacks are never black
        vec2 c = vUv - .5; col *= 1. - dot(c, c) * vig;
        col += (hash(p + seed) - .5) * .03;
        gl_FragColor = vec4(col, 1.);
      }`,
  },

  // -------------------------------------------------------------- 2 · BLOCK PRINT (vector)
  linocut: {
    name: 'Block print', camera: CAMERAS.bars, setup: CAMERAS.bars.setup,
    light: { sun: 7, hemi: 0.95, corridor: 1.6, bulb: 1.4, lamp: 2.6, bounce: 1.6 },
    uniforms: { paper: '#efe5cf', ink: '#1d2623', ink2: '#7f9a86', spot: '#e08a3c' },
    frag: /* glsl */`
      uniform vec3 paper, ink, ink2, spot;
      void main(){
        vec2 p = vUv * res / px;
        vec2 uv = vUv + (vec2(fbm(p*.02 + seed), fbm(p*.02 + seed + 40.)) - .5) * 5. * px / res;   // the cutter's hand
        vec3 lc = lightc(uv); float Lm = lum(lc); float warm = lc.r - lc.b;
        vec3 al = albedo(uv + vec2(3., -2.) * px / res);         // colour blocks sit a hair off-register
        vec3 n = nrm(uv);
        float e = edge(uv, 2.6);
        // carving follows the form: the line direction turns with the surface
        float ang = .65 + floor((n.x * 1.25 + n.y * .45) * 2.5 + .5) / 2.5;      // a few honest directions, as a gouge would
        float t = dot(p, vec2(cos(ang), sin(ang))) + fbm(p * .03) * 7.;
        float s = .5 + .5 * sin(t * .62);
        float la = lum(al);
        float warmCol = smoothstep(.12, .24, al.r - al.b) * smoothstep(.5, .62, al.r);   // third block: his cardigan, the lamp, the rug,
        float tn = max(smoothstep(.10, .62, Lm * (.6 + .4 * la)), warmCol * .5);   // 0 dark … 1 light
        float k = smoothstep(tn - .09, tn + .09, s);
        k = mix(k, 1., 1. - smoothstep(.03, .14, tn));
        k *= 1. - smoothstep(.78, .92, tn);
        float solid = smoothstep(.40, .34, la);                    // ironwork, hair, ink: the key block, barely cut
        k = max(max(k, solid * smoothstep(.16, .3, s)), e);
        k *= 1. - step(.962, vnoise(p * 1.1)) * .9;                // specks where the ink did not take
        k *= .93 + .07 * vnoise(p * .5);
        float a2 = smoothstep(.72, .56, la) * .9 * (1. - solid);    // second block: the green of the walls and everything mid
        float sp = max(warmCol * .95, smoothstep(.10, .17, warm) * smoothstep(.5, .6, Lm) * .6);   // and wherever the evening sun lands
        vec3 col = paper * (.97 + .03 * fbm(p * .08)) - vnoise(p * 1.6) * .02;
        col = mix(col, col * (ink2 / paper), a2 * (1. - warmCol) * (.82 + .18 * vnoise(p * .7)));
        col = mix(col, col * (spot / paper), sp * (.85 + .15 * vnoise(p * .9 + 3.)));
        col = mix(col, ink, k);
        // the edge of the block
        vec2 c = abs(vUv - .5) * 2.; float bd = max(c.x + .03 * (fbm(p * .02 + 9.) - .5) * 2., c.y + .016 * (fbm(p * .02 + 5.) - .5) * 2.);
        float inside = 1. - smoothstep(.935, .945, bd);
        col = mix(paper * (.97 + .03 * fbm(p * .08)), col, inside);
        gl_FragColor = vec4(col, 1.);
      }`,
  },

  // -------------------------------------------------------------- 3 · RISO (raster)
  risograph: {
    name: 'Riso', camera: CAMERAS.diorama, setup: CAMERAS.diorama.setup,
    exposure: 1.05,
    light: { sun: 4.2, sunColor: '#ffe2bd', hemi: 1.5, hemiSky: '#e3e6e6', hemiGround: '#cfc6b6', lamp: 1.2, bulb: 0.8, bounce: 0.5 },
    material: (slot, c, THREE) => new THREE.MeshToonMaterial({ color: c, gradientMap: ramp(THREE, [0.5, 0.78, 1.0]) }),
    uniforms: { paper: '#f4ecd9', inkT: '#1c7f86', inkO: '#ff6f52', inkY: '#ffd23f' },
    frag: /* glsl */`
      uniform vec3 paper, inkT, inkO, inkY;
      vec3 src(vec2 uv){ return beauty(uv); }
      void main(){
        vec2 p = vUv * res;
        vec2 o = px / res;
        vec3 cT = src(vUv + vec2(1.6, -1.1) * o), cO = src(vUv + vec2(-1.8, .9) * o), cY = src(vUv + vec2(.4, 2.2) * o);
        // three drums, each asked a different question of the picture
        float dT = clamp(1.08 - lum(cT) * 1.25 + (cT.b - cT.r) * 1.1 + (cT.g - cT.r) * .5, 0., 1.);        // how dark, how cool
        float dO = clamp((cO.r - max(cO.g, cO.b) * 1.02) * 2.6, 0., 1.);                                    // how red
        float dY = clamp((min(cY.r, cY.g) - cY.b) * 2.3 - .1, 0., 1.);                                       // how yellow
        float aT = smoothstep(.34, .37, dT) * .34 + smoothstep(.56, .59, dT) * .33 + smoothstep(.78, .81, dT) * .33;   // the teal drum carries the drawing, in flat steps
        aT = max(aT, dots(p, 1.31, 4.6, dT * dT * .9) * step(.1, dT));
        aT = max(aT, edge(vUv + vec2(1.6, -1.1) * o, 1.0) * .62);
        float aO = dots(p, .26, 4.6, pow(dO, .8));
        float aY = dots(p, .0, 4.6, pow(dY, .9));
        float g1 = vnoise(p * .9 / px), g2 = vnoise(p * .9 / px + 51.), g3 = vnoise(p * .9 / px + 93.);
        aT *= .80 + .2 * g1; aO *= .78 + .22 * g2; aY *= .80 + .2 * g3;
        vec3 col = paper * (.975 + .025 * fbm(p * .06 / px));
        col *= mix(vec3(1.), inkY, aY);
        col *= mix(vec3(1.), inkO, aO * .92);
        col *= mix(vec3(1.), inkT, aT);
        gl_FragColor = vec4(col, 1.);
      }`,
  },

  // -------------------------------------------------------------- 4 · DOLL'S HOUSE (vector)
  isometric: {
    name: 'Doll’s house', camera: CAMERAS.dollhouse, setup: CAMERAS.dollhouse.setup,
    light: { sun: 4.6, hemi: 1.25, hemiSky: '#c5d3da', hemiGround: '#b7a58b', sunX: -0.42, sunY: -1.05, lamp: 1.4, bulb: 0.6, corridor: 1.2, walt: 1.6, bounce: 0.3, shadowRadius: 2 },
    uniforms: { bg1: '#dfe6d6', bg2: '#f1ead7', shadowTint: '#8e94b8', lineCol: '#3a3f47' },
    frag: /* glsl */`
      uniform vec3 bg1, bg2, shadowTint, lineCol;
      vec3 shade(vec2 uv){
        if (rawDepth(uv) > .9999) return mix(bg1, bg2, uv.y);
        vec3 al = albedo(uv), lc = lightc(uv); float Lm = lum(lc);
        float lit = smoothstep(.50, .54, Lm), hi = smoothstep(.80, .84, Lm);
        vec3 col = al * mix(shadowTint * 1.08, vec3(1.), lit);
        col = mix(col, 1. - (1. - col) * (1. - vec3(.16, .11, .02)), hi * smoothstep(.02, .1, lc.r - lc.b));
        return col;
      }
      void main(){
        float band = smoothstep(.30, .52, abs(vUv.y - .52));       // miniature photography: sharp only in the middle
        vec3 col = shade(vUv);
        float e = edge(vUv, 1.15) * step(rawDepth(vUv), .9999);
        col = mix(col, lineCol, e * .8);
        if (band > .01){
          vec3 acc = col; float n = 1.;
          for (int i = 0; i < 14; i++){ float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 14.);
            acc += shade(vUv + vec2(cos(a), sin(a)) * r * band * 7. * px / res); n += 1.; }
          col = mix(col, acc / n, band);
        }
        vec2 c = vUv - .5; col *= 1. - dot(c, c) * .18;
        gl_FragColor = vec4(col, 1.);
      }`,
  },

  // -------------------------------------------------------------- 5 · NORMAN'S SKETCHBOOK (vector)
  notebook: {
    name: 'Sketchbook', camera: CAMERAS.eye, setup: CAMERAS.eye.setup,
    light: { sun: 6, hemi: 0.95, lamp: 2.2, bulb: 1.3 },
    uniforms: { paper: '#f6efdf', graphite: '#3a3b44' },
    frag: /* glsl */`
      uniform vec3 paper, graphite;
      void main(){
        vec2 p = vUv * res / px;
        vec2 w1 = (vec2(fbm(p*.006 + seed), fbm(p*.006 + seed + 31.)) - .5) * 9. * px / res;     // the hand wanders
        vec2 w2 = (vec2(fbm(p*.035 + seed + 5.), fbm(p*.035 + seed + 77.)) - .5) * 2.6 * px / res;  // and trembles
        vec2 uL = vUv + w1 + w2;
        vec2 uW = vUv + w1 * 1.5 + (vec2(fbm(p*.004 + 9.), fbm(p*.004 + 19.)) - .5) * 7. * px / res; // colour never quite meets the line
        vec3 al = albedo(uW), lc = lightc(uW); float Lm = lum(lc);
        float sh = smoothstep(.28, .7, Lm);
        vec3 wash = sat(al, 1.15) * mix(vec3(.60, .64, .80), vec3(1.05, 1.0, .93), sh);
        float bare = smoothstep(.80, .96, Lm) * .7;                // highlights are the paper itself
        float gran = fbm(p * .5) * .55 + fbm(p * .045) * .45;
        vec2 c = vUv - .5;
        float un = smoothstep(.43, .52, max(abs(c.x) * 1.04, abs(c.y)) + (fbm(p * .008 + 3.) - .5) * .16);   // left unfinished at the edges
        float strength = clamp((.80 + .5 * (gran - .5)) * (1. - bare) * (1. - un), 0., 1.);
        vec3 col = mix(paper, paper * pow(wash, vec3(.85)), strength);
        float pool = edge(uW, 3.2); col *= 1. - pool * .16 * strength;   // pigment gathers at the edge of a wash
        float e = edge(uL, 1.25), e2 = edge(uL + vec2(3.5, 2.5) * px / res, 1.0) * .32;   // and a construction line he did not rub out
        float tooth = .5 + .5 * vnoise(p * 1.1);
        float pencil = clamp(max(e, e2) * (.55 + .6 * tooth), 0., 1.) * (1. - un * .45);
        col = mix(col, graphite, pencil * .86);
        col *= .975 + .025 * vnoise(p * .8); col += (fbm(p * .02) - .5) * .025;
        gl_FragColor = vec4(col, 1.);
      }`,
    overlay: (W, H) => `
      <div style="position:absolute;left:${W * 0.07}px;top:${H * 0.045}px;font:700 ${W * 0.062}px Caveat;color:#3a3b44;transform:rotate(-3deg)">C-14, evening</div>
      <div style="position:absolute;right:${W * 0.07}px;bottom:${H * 0.05}px;font:400 ${W * 0.05}px Caveat;color:#3a3b44;transform:rotate(-2deg);text-align:right;line-height:1.05">tea: adequate.<br>plant: thriving.</div>`,
  },

  // -------------------------------------------------------------- 6 · THE FUNNIES (raster)
  'halftone-comic': {
    name: 'The funnies', camera: CAMERAS.portrait, setup: CAMERAS.portrait.setup,
    light: { sun: 6.5, hemi: 0.85, corridor: 3.6, bounce: 0.8, sunX: 0.105 },
    hardShadows: true,
    uniforms: { inkK: '#17151c', paper: '#f7f1e3' },
    frag: /* glsl */`
      uniform vec3 inkK, paper;
      void main(){
        vec2 p = vUv * res;
        vec3 al = sat(albedo(vUv), 1.35); al = clamp((al - .5) * 1.08 + .52, 0., 1.);
        vec3 lc = lightc(vUv); float Lm = lum(lc);
        float lit = smoothstep(.47, .50, Lm);
        float deep = 1. - smoothstep(.17, .20, Lm);
        vec3 shadow = al * vec3(.62, .58, .86);
        vec3 col = mix(shadow, al, lit);
        float bd = dots(p, .785, 5.4, .5 * (1. - smoothstep(.2, .5, Lm)) + .12);     // ben-day dots, heavier as it darkens
        col = mix(col, shadow * .62, bd * (1. - lit));
        float warm = smoothstep(.07, .16, lc.r - lc.b) * lit;
        col = mix(col, col * vec3(1.08, 1.0, .84) + vec3(.05, .03, 0.), warm);
        col = mix(col, inkK, deep);
        float wgt = 2.1 + 1.3 * fbm(vUv * 9. + seed);                                // a brush line: it swells and thins
        float e = max(edge(vUv, wgt), edge(vUv, 1.1));
        col = mix(col, inkK, e);
        col = mix(col, col * paper, .9) * (.965 + .035 * vnoise(p * .7 / px));
        gl_FragColor = vec4(col, 1.);
      }`,
    overlay: (W, H) => `
      <div style="position:absolute;inset:${W * 0.028}px;border:${W * 0.012}px solid #17151c;box-shadow:0 0 0 ${W * 0.05}px #f7f1e3"></div>
      <div style="position:absolute;left:${W * 0.028}px;top:${W * 0.028}px;background:#ffe27a;border:${W * 0.009}px solid #17151c;padding:${W * 0.014}px ${W * 0.03}px ${W * 0.01}px;font:700 ${W * 0.043}px 'Comic Neue';letter-spacing:.02em;color:#17151c;max-width:${W * 0.7}px;line-height:1.15">DAY 212. THE TEA WAS, AGAIN, PERFECTLY FINE.</div>`,
  },

  // -------------------------------------------------------------- 7 · CRUNCHY (raster)
  'pixel-art': {
    name: 'Crunchy', camera: CAMERAS.follow, setup: CAMERAS.follow.setup,
    grid: [234, 398],
    exposure: 1.0,
    light: { sun: 6.5, hemi: 0.8, lamp: 2.0, bounce: 1.6 },
    material: (slot, c, THREE) => new THREE.MeshToonMaterial({ color: c, gradientMap: ramp(THREE, [0.35, 0.62, 0.86, 1.0]) }),
    hardShadows: true,
    uniforms: { pal: ['#1c2126', '#2f3a3a', '#4a5a55', '#6b8572', '#8ea68f', '#bccaa9', '#e7dcc2', '#f8f1da', '#b9b2a4', '#8c897f', '#5f5d59', '#6d8cab', '#9bb1c4', '#46607c', '#2b3950',
      '#d3a443', '#f2c96d', '#ffe9a8', '#c4573d', '#9a3f3a', '#ea8f6c', '#f2c8a6', '#c99672', '#7a5236', '#b07c4f', '#5f9d57', '#3f7343', '#ffc98a', '#ff9d5c', '#fff6d6', '#6a4a35', '#4a3326'] },
    frag: /* glsl */`
      uniform vec3 pal[32];
      float b2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
      float b4(vec2 a){ return b2(.5 * a) * .25 + b2(a); }
      void main(){
        vec2 g = floor(vUv * grid); vec2 uv = (g + .5) / grid;
        vec3 c = toS(tone(texture2D(tBeauty, uv).rgb));
        c = sat(c, 1.18);
        vec3 col = floor(c * 11. + b4(g) * .9) / 11.;
        vec2 o = 1. / grid; float d0 = depth(uv);
        float lap = abs(depth(uv + vec2(o.x, 0.)) + depth(uv - vec2(o.x, 0.)) - 2. * d0) + abs(depth(uv + vec2(0., o.y)) + depth(uv - vec2(0., o.y)) - 2. * d0);
        col = mix(col, col * vec3(.38, .36, .5), step(.05, lap / d0) * .85);
        gl_FragColor = vec4(col, 1.);
      }`,
  },

  // -------------------------------------------------------------- 8 · POSTER (vector)
  'flat-geometric': {
    name: 'Poster', camera: CAMERAS.stage, setup: CAMERAS.stage.setup,
    light: { sun: 7, hemi: 0.75, corridor: 2.2, bulb: 0.4, lamp: 1.8, bounce: 0.5, walt: 3.2, shadowRadius: 1 },
    hardShadows: true,
    palette: { wallLo: '#7fa08c', wallTrim: '#5f8672', wallHi: '#ecdfc0', ceiling: '#ecdfc0', floor: '#d8c9a8', corrFloor: '#b9ab8f', bars: '#2f4a4a', barsPlate: '#2f4a4a', steel: '#8fa7a6',
      blanket: '#3f6f82', blanketStripe: '#ecdfc0', mattress: '#ecdfc0', pillow: '#f7efdc', wood: '#c98a4b', woodDark: '#8a5a33', cork: '#c98a4b', rug: '#d2553a', rugStripe: '#f2c66a',
      cardigan: '#e2a93b', uniform: '#8fb0c2', uniform2: '#5f879e', nSkin: '#f2c4a0', nNose: '#eab08c', nHair: '#5a3d2b', slipper: '#d2553a', lampShade: '#f2c66a', lampBody: '#2f4a4a',
      guard: '#24384f', guard2: '#1c2c40', leaf: '#4f9a63', pot: '#d2553a', dark: '#2f4a4a', paper: '#f7efdc', mug: '#f7efdc', line: '#f2c66a', radio: '#d2553a' },
    uniforms: { shadeTint: '#7f8fb5', sunTint: '#ffd27a', surround: '#23403f' },
    frag: /* glsl */`
      uniform vec3 shadeTint, sunTint, surround;
      void main(){
        vec2 p = vUv * res / px;
        if (rawDepth(vUv) > .9999){ gl_FragColor = vec4(surround + (hash(p * 1.7) - .5) * .03, 1.); return; }
        vec3 lc = vec3(0.);
        for (int i = 0; i < 6; i++){ float a = float(i) * 1.0472; lc += lightc(vUv + vec2(cos(a), sin(a)) * 1.6 * px / res); }
        lc /= 6.; float Lm = lum(lc); float warm = lc.r - lc.b;
        vec3 al = albedo(vUv);
        float grain = hash(p + seed);
        float shade = smoothstep(.435, .455, Lm);
        float stip = step(grain, smoothstep(.22, .46, Lm)) ;                         // sprayed stipple at the foot of each shadow
        float sunm = smoothstep(.085, .10, warm) * smoothstep(.58, .60, Lm);
        vec3 col = mix(al * shadeTint * 1.12, al, shade);
        col = mix(col * vec3(.78, .78, .9), col, max(shade, stip));
        col = mix(col, 1. - (1. - col) * (1. - sunTint * .38), sunm);
        col *= .97 + .05 * vUv.y;
        col += (hash(p * 1.7) - .5) * .035;
        col = mix(col, col * vec3(.99, .97, .92), .6);
        gl_FragColor = vec4(col, 1.);
      }`,
  },
};

// stepped ramp for cel-shaded surfaces
const ramps = {};
function ramp(THREE, steps) {
  const key = steps.join();
  if (!ramps[key]) {
    const data = new Uint8Array(steps.length * 4);
    steps.forEach((s, i) => { data.set([s * 255, s * 255, s * 255, 255], i * 4); });
    const t = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
    ramps[key] = t;
  }
  return ramps[key];
}

// thumb-pressed clay: a soft noise the light can catch
let _bump;
function clayBump(THREE) {
  if (_bump) return _bump;
  const n = 512, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [count, r0, r1, a] of [[260, 26, 60, 0.10], [900, 8, 22, 0.10], [5200, 2, 6, 0.09]]) {
    for (let i = 0; i < count; i++) {
      const x = rnd() * n, y = rnd() * n, r = mix(r0, r1, rnd()), v = rnd() > 0.5 ? 255 : 0;
      for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        gr.addColorStop(0, `rgba(${v},${v},${v},${a})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
        g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, r, 0, 7); g.fill();
      }
    }
  }
  _bump = new THREE.CanvasTexture(cv); _bump.wrapS = _bump.wrapT = THREE.RepeatWrapping; _bump.repeat.set(2, 2);
  return _bump;
}
