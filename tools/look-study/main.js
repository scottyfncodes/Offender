// Renders the key scene in one look: four passes (beauty, flat colour, light only, normals+depth),
// then the look's own print/paint/photograph shader over them.
import * as THREE from 'three';
import { buildScene, BASE_PALETTE } from './scene.js';
import { LOOKS, CAMERAS, GLSL_COMMON } from './looks.js';

const q = new URLSearchParams(location.search);
const look = LOOKS[q.get('look') || 'debug'];
const W = +(q.get('w') || 780), H = +(q.get('h') || 1328);
const camSpec = q.get('cam') ? CAMERAS[q.get('cam')] : look.camera;
const setup = { ...(look.setup || {}), ...(q.get('cam') ? (CAMERAS[q.get('cam')].setup || {}) : {}) };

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

const scene = new THREE.Scene();
const built = buildScene({ normanPose: setup.pose });
scene.add(built.root);
built.norman.rotation.y = setup.yaw ?? Math.PI;
if (setup.normanPos) built.norman.position.set(...setup.normanPos);
if (setup.doyle) { built.doyle.position.set(...setup.doyle.pos); built.doyle.rotation.y = setup.doyle.yaw; }

// ---------------------------------------------------------------- light
const L = { sun: 5.2, sunColor: '#ffb061', hemi: 0.9, hemiSky: '#aac3d4', hemiGround: '#9a8468', lamp: 1.6, bulb: 1.4, corridor: 3.2, walt: 2.6, bounce: 1.2, ...(look.light || {}) };
const WIN = new THREE.Vector3(0, 2.07, -1.8);
const sunDir = new THREE.Vector3(L.sunX ?? 0.065, L.sunY ?? -0.414, 1).normalize();
const sun = new THREE.DirectionalLight(L.sunColor, L.sun);
sun.position.copy(WIN).addScaledVector(sunDir, -9);
sun.target.position.copy(WIN).addScaledVector(sunDir, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = L.shadowRadius ?? 3;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(L.hemiSky, L.hemiGround, L.hemi));
const pt = (c, i, d, x, y, z) => { const p = new THREE.PointLight(c, i, d, 2); p.position.set(x, y, z); scene.add(p); return p; };
pt('#ffbe72', L.lamp, 2.6, 0.9, 1.02, -0.62);
pt('#ffd59a', L.bulb, 5, -0.3, 2.25, 1.05);
pt('#ffb777', L.bounce, 4, 0.25, 0.9, 1.0);
for (const x of [-3.4, 0.4, 4.2]) pt('#cdeedd', L.corridor, 7, x, 2.55, 3.1);
pt('#ffc27a', L.walt, 4.5, -0.9, 2.1, 6.3);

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
camera.updateProjectionMatrix();

// ---------------------------------------------------------------- materials per pass
const EMISSIVE = { glowWarm: 6, glowCool: 3.2, sky: 2.6 };
const pal = { ...BASE_PALETTE, ...(look.palette || {}) };
const hiddenMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const normalMat = new THREE.MeshNormalMaterial();
const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
const cache = {};
const hide = new Set(camSpec.hide || []), remove = new Set(camSpec.remove || []), stubs = new Set(camSpec.stubs || []);
for (const m of built.meshes) {
  const { slot, part } = m.userData;
  if (!(slot in pal)) console.warn('no colour for slot', slot);
  if (part.startsWith('stub:')) { if (!stubs.has(part.slice(5))) { m.visible = false; continue; } }
  else if (remove.has(part) || (camSpec.removeIf && camSpec.removeIf(m))) { m.visible = false; continue; }
  if (!cache[slot]) {
    const c = new THREE.Color(pal[slot]);
    const em = EMISSIVE[slot];
    const emC = em ? c.clone().multiplyScalar(em * (look.emissiveScale ?? 1)) : null;
    cache[slot] = {
      beauty: em ? new THREE.MeshBasicMaterial({ color: emC }) : (look.material ? look.material(slot, c, THREE) : new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })),
      albedo: new THREE.MeshBasicMaterial({ color: em ? c.clone().lerp(new THREE.Color('#ffffff'), 0.25) : c }),
      light: em ? new THREE.MeshBasicMaterial({ color: emC }) : whiteMat,
      normal: normalMat,
    };
  }
  const isHidden = hide.has(part);
  m.userData.mats = isHidden ? { beauty: hiddenMat, albedo: hiddenMat, light: hiddenMat, normal: hiddenMat } : cache[slot];
}

// ---------------------------------------------------------------- render targets
const lo = look.grid ? look.grid : null;                     // low-res looks work on their own pixel grid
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
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
const postScene = new THREE.Scene(); postScene.add(quad);
renderer.setRenderTarget(null);
renderer.render(postScene, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1));

if (look.overlay && !q.get('cam')) document.getElementById('overlay').innerHTML = look.overlay(W, H);
document.fonts.ready.then(() => requestAnimationFrame(() => { window.__done = true; }));
