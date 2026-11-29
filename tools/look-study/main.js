// Renders one picture: a set, a camera and some light, through one look.
// Four passes (lit, flat colour, light only, normals+depth), then the look's own shader over them.
//   ?shot=<id>                 a named shot from shots.js (the first-screen plates, icons, documents)
//   ?look=<id>[&cam=<name>]    one of the eight exploration looks, optionally from a study camera
import * as THREE from 'three';
import { buildScene, buildIntake, buildStill, BASE_PALETTE } from './scene.js';
import { LOOKS, CAMERAS, GLSL_COMMON } from './looks.js';
import { SHOTS } from './shots.js';
import { wobble } from './clay.js';
import { paintSky, paintPlacard } from './paint.js';

const q = new URLSearchParams(location.search);
const shot = q.get('shot') ? SHOTS[q.get('shot')] : null;
const base = LOOKS[shot ? shot.look : (q.get('look') || 'debug')];
const look = shot ? { ...base, ...(shot.lookOver || {}), light: { ...(base.light || {}), ...(shot.light || {}) }, palette: { ...(base.palette || {}), ...(shot.palette || {}) }, uniforms: { ...(base.uniforms || {}), ...(shot.uniforms || {}) } } : base;
const W = shot ? shot.size[0] : +(q.get('w') || 780), H = shot ? shot.size[1] : +(q.get('h') || 1328);
const camSpec = shot ? shot.camera : (q.get('cam') ? CAMERAS[q.get('cam')] : look.camera);
const setup = shot ? (shot.setup || {}) : { ...(look.setup || {}), ...(q.get('cam') ? (CAMERAS[q.get('cam')].setup || {}) : {}) };
const setName = shot ? (shot.set || 'cell') : 'cell';

const canvas = document.getElementById('c');
const frame = document.getElementById('frame');
frame.style.width = canvas.style.width = W + 'px';
frame.style.height = canvas.style.height = H + 'px';
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
const OUT = +(q.get('scale') || 1.5);
renderer.setSize(W * OUT, H * OUT, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = look.hardShadows ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

await document.fonts.load('800 40px "Barlow Condensed"'); await document.fonts.load('600 40px "Barlow Condensed"');
const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const skyTex = setup.sky ? tex(paintSky(setup.sky)) : null;

const scene = new THREE.Scene();
let built;
if (setName === 'intake') built = buildIntake({ normanPose: setup.pose, placard: tex(paintPlacard()) });
else if (setName.startsWith('still:')) built = buildStill(setName.slice(6), shot.setOpts || {});
else built = buildScene({ normanPose: setup.pose, sky: skyTex, wearingSlippers: !!shot });
scene.add(built.root);
if (built.norman) {
  built.norman.rotation.y = setup.yaw ?? (setName === 'cell' ? Math.PI : 0);
  if (setup.normanPos) built.norman.position.set(...setup.normanPos);
  if (setup.lean) built.norman.rotation.x = setup.lean;
}
if (setup.doyle && built.doyle) { built.doyle.position.set(...setup.doyle.pos); built.doyle.rotation.y = setup.doyle.yaw; }
if (setup.walt && built.walt) { built.walt.position.set(...setup.walt.pos); built.walt.rotation.y = setup.walt.yaw; }
if (look.handmade) wobble(THREE, built.root, built.meshes, look.handmade);

// ---------------------------------------------------------------- light
const L = { sun: 5.2, sunColor: '#ffb061', hemi: 0.9, hemiSky: '#aac3d4', hemiGround: '#9a8468', lamp: 1.6, bulb: 1.4, corridor: 3.2, walt: 2.6, bounce: 1.2, ...(look.light || {}) };
const WIN = new THREE.Vector3(0, 2.07, -1.8);
const sun = new THREE.DirectionalLight(L.sunColor, L.sun);
if (L.sunPos) { sun.position.set(...L.sunPos); sun.target.position.set(...(L.sunTarget || [0, 0.8, 0])); }
else {
  const sunDir = new THREE.Vector3(L.sunX ?? 0.065, L.sunY ?? -0.414, 1).normalize();
  sun.position.copy(WIN).addScaledVector(sunDir, -9); sun.target.position.copy(WIN).addScaledVector(sunDir, 3);
}
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
const ext = L.shadowExtent ?? 6;
Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: 30 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = L.shadowRadius ?? 3;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(L.hemiSky, L.hemiGround, L.hemi));
const pt = (c, i, d, x, y, z) => { if (!i) return; const p = new THREE.PointLight(c, i, d, 2); p.position.set(x, y, z); scene.add(p); };
if (setName === 'cell') {
  pt(L.lampColor || '#ffbe72', L.lamp, L.lampReach || 2.6, 0.9, 1.02, -0.62);
  pt('#ffd59a', L.bulb, 5, -0.3, 2.25, 1.05);
  pt('#ffb777', L.bounce, 4, 0.25, 0.9, 1.0);
  for (const x of [-3.4, 0.4, 4.2]) pt(L.corridorColor || '#cdeedd', L.corridor, 7, x, 2.55, 3.1);
  pt('#ffc27a', L.walt, 4.5, -0.9, 2.1, 6.3);
}
for (const e of L.extra || []) pt(e.color, e.intensity, e.reach || 6, ...e.pos);

// ---------------------------------------------------------------- camera
const aspect = W / H;
let camera;
if (camSpec.type === 'ortho') {
  const h = camSpec.height, w = h * aspect;
  camera = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, camSpec.near || 1, camSpec.far || 60);
} else {
  camera = new THREE.PerspectiveCamera(camSpec.fov, aspect, camSpec.near || 0.12, camSpec.far || 40);
}
camera.position.set(...camSpec.pos);
camera.lookAt(new THREE.Vector3(...camSpec.target));
if (camSpec.shift) camera.setViewOffset(W, H, camSpec.shift[0] * W, camSpec.shift[1] * H, W, H);   // re-frame without changing perspective
camera.updateProjectionMatrix();

// ---------------------------------------------------------------- materials per pass
const EMISSIVE = { glowWarm: 6, glowCool: 3.2, sky: 2.6 };
const pal = { ...BASE_PALETTE, ...(look.palette || {}) };
const hiddenMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const normalMat = new THREE.MeshNormalMaterial();
const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
const cache = {};
const hide = new Set(camSpec.hide || []), remove = new Set(camSpec.remove || []), stubs = new Set(camSpec.stubs || []);
const matsFor = (slot, map) => {
  const c = new THREE.Color(pal[slot]);
  const em = EMISSIVE[slot] ? EMISSIVE[slot] * (look.emissive?.[slot] ?? look.emissiveScale ?? 1) : 0;
  const emC = em ? (map ? new THREE.Color(1, 1, 1) : c.clone()).multiplyScalar(em) : null;
  const beauty = em ? new THREE.MeshBasicMaterial({ color: emC, map: map || null })
    : (look.material ? look.material(slot, map ? new THREE.Color('#ffffff') : c, THREE) : new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : c, roughness: 0.9 }));
  if (map && !em) beauty.map = map;
  return {
    beauty,
    albedo: new THREE.MeshBasicMaterial({ color: map ? '#ffffff' : (em ? c.clone().lerp(new THREE.Color('#ffffff'), 0.25) : c), map: map || null }),
    light: em ? new THREE.MeshBasicMaterial({ color: emC, map: map || null }) : whiteMat,
    normal: normalMat,
  };
};
for (const m of built.meshes) {
  const { slot, part } = m.userData;
  if (!(slot in pal)) console.warn('no colour for slot', slot);
  if (part.startsWith('stub:')) { if (!stubs.has(part.slice(5))) { m.visible = false; continue; } }
  else if (remove.has(part) || (camSpec.removeIf && camSpec.removeIf(m))) { m.visible = false; continue; }
  const map = m.userData.map || (slot === 'sky' ? skyTex : null);
  if (map) m.userData.mats = matsFor(slot, map);
  else m.userData.mats = (cache[slot] ||= matsFor(slot, null));
  if (hide.has(part)) m.userData.mats = { beauty: hiddenMat, albedo: hiddenMat, light: hiddenMat, normal: hiddenMat };
}

// ---------------------------------------------------------------- render targets
const lo = look.grid ? look.grid : null;
const RW = lo ? lo[0] : Math.round(W * OUT), RH = lo ? lo[1] : Math.round(H * OUT);
const filt = lo ? THREE.NearestFilter : THREE.LinearFilter;
const mk = (samples, depth) => {
  const t = new THREE.WebGLRenderTarget(RW, RH, { type: THREE.HalfFloatType, samples, minFilter: filt, magFilter: filt });
  if (depth) { t.depthTexture = new THREE.DepthTexture(RW, RH); t.depthTexture.type = THREE.FloatType; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; }
  return t;
};
const ms = lo ? 0 : 4;
const rt = { beauty: mk(ms), albedo: mk(ms), light: mk(ms), normal: mk(0, true) };
const bg = look.clear || { beauty: '#000000', albedo: '#ffffff', light: '#ffffff' };
const pass = (key, clear) => {
  for (const m of built.meshes) if (m.visible) m.material = m.userData.mats[key];
  renderer.setRenderTarget(rt[key]);
  renderer.setClearColor(new THREE.Color(clear), 1);
  renderer.clear();
  renderer.render(scene, camera);
};
pass('beauty', bg.beauty);
pass('albedo', bg.albedo);
pass('light', bg.light);
renderer.shadowMap.autoUpdate = false;
pass('normal', '#8080ff');

// ---------------------------------------------------------------- the look's shader
const uniforms = {
  tBeauty: { value: rt.beauty.texture }, tAlbedo: { value: rt.albedo.texture }, tLight: { value: rt.light.texture },
  tNormal: { value: rt.normal.texture }, tDepth: { value: rt.normal.depthTexture },
  res: { value: new THREE.Vector2(W * OUT, H * OUT) }, grid: { value: new THREE.Vector2(RW, RH) }, px: { value: OUT },
  near: { value: camera.near }, far: { value: camera.far }, isOrtho: { value: camSpec.type === 'ortho' ? 1 : 0 },
  seed: { value: 7.3 }, exposure: { value: look.exposure ?? 1.0 },
};
const srgb = (hex) => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
for (const [k, v] of Object.entries(look.uniforms || {})) {
  uniforms[k] = { value: typeof v === 'string' ? srgb(v) : Array.isArray(v) && typeof v[0] === 'string' ? v.map(srgb) : v };
}
const post = new THREE.ShaderMaterial({
  uniforms, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: GLSL_COMMON + look.frag,
});
const postScene = new THREE.Scene(); postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
renderer.setRenderTarget(null);
renderer.render(postScene, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));

if (look.overlay && !q.get('cam') && !shot) document.getElementById('overlay').innerHTML = look.overlay(W, H);
document.fonts.ready.then(() => requestAnimationFrame(() => { window.__done = true; }));
