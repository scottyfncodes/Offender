// Measures the running game in Chromium, scene by scene, so a change to the picture or the frame loop
// can be judged on numbers rather than on feel.
//   npm run build && node e2e/perf.mjs [distDir] [--seconds 4] [--dpr 1] [--query '?perf&ratio=1']
// (Pin the ratio when comparing builds: the pacer would otherwise answer SwiftShader's slowness by drawing less.)
// What it can and cannot say: this machine renders WebGL in software (SwiftShader), so frame times are
// many times a phone's and only *relative* changes between two builds mean anything. The JavaScript
// cost per frame, draw calls (shadow pass included), triangles and allocation are real numbers.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : path.join(root, 'dist'));
const seconds = Number(opt('--seconds', 4)), dpr = Number(opt('--dpr', 1)), query = opt('--query', '');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { let p = path.join(dist, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!p.startsWith(dist) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
const base = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true });
// Count every draw, the shadow pass included, and time the JavaScript in each animation frame.
await ctx.addInitScript(() => {
  const P = window.__perf = { draws: 0, frames: [] };
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const o = C.prototype[f]; if (o) C.prototype[f] = function (...a) { P.draws++; return o.apply(this, a); };
  }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(t => { const d0 = P.draws, s = performance.now(); cb(t); P.frames.push({ t, js: performance.now() - s, draws: P.draws - d0 }); if (P.frames.length > 4000) P.frames.shift(); });
});
const page = await ctx.newPage();
const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto(base + query, { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.clear()); await page.reload({ waitUntil: 'networkidle' });
await page.locator('#b-begin').click();
await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 });
await page.waitForFunction(() => !document.getElementById('fade').classList.contains('on'), null, { timeout: 60000 });
const cdp = await ctx.newCDPSession(page);
const G = (expr) => page.evaluate(`(() => { const g = window.__game; return ${expr}; })()`);

const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
async function measure(name, setup, keys = []) {
  await setup(); await page.waitForTimeout(1500);
  for (const k of keys) await page.keyboard.down(k);
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 2048 });
  const t0 = await page.evaluate(() => performance.now());
  await page.waitForTimeout(seconds * 1000);
  const { profile } = await cdp.send('HeapProfiler.stopSampling');
  for (const k of keys) await page.keyboard.up(k);
  const fr = (await page.evaluate(t0 => window.__perf.frames.filter(f => f.t >= t0), t0)).filter(f => f.draws > 0);
  const iv = fr.slice(1).map((f, i) => f.t - fr[i].t);
  // allocation by function, from the sampling heap profile
  const by = new Map(); let total = 0;
  const walk = n => { const self = n.selfSize; if (self) { total += self; const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`; by.set(k, (by.get(k) || 0) + self); } n.children.forEach(walk); };
  walk(profile.head);
  const top = [...by].filter(([k]) => /assets\//.test(k) || /index-|game-/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${(v / 1024 / seconds).toFixed(1)} KB/s`);
  const info = await G('({ calls: g.calls, tris: g.triangles, ratio: g.ratio, shot: g.shot })');
  const r = { name, frames: fr.length, frameMs: { mean: +mean(iv).toFixed(1), p50: +pct(iv, 0.5).toFixed(1), p95: +pct(iv, 0.95).toFixed(1) },
    jsMs: { mean: +mean(fr.map(f => f.js)).toFixed(2), p95: +pct(fr.map(f => f.js), 0.95).toFixed(2) },
    drawsPerFrame: Math.round(mean(fr.map(f => f.draws))), mainPassCalls: info.calls, triangles: info.tris, ratio: info.ratio, shot: info.shot,
    allocKBps: +(total / 1024 / seconds).toFixed(1), topAlloc: top };
  console.log(JSON.stringify(r, null, 1)); return r;
}
const tp = (x, z, yaw) => () => page.evaluate(([x, z, yaw]) => window.__game.teleport(x, z, yaw), [x, z, yaw]);
const results = [];
results.push(await measure('cell, standing (morning)', tp(0.25, 0.55, Math.PI)));
results.push(await measure('cell, walking in a circle', tp(0.3, 0.2, Math.PI), ['w', 'd']));
results.push(await measure('corridor, walking', tp(-3.0, 3.0, Math.PI / 2), ['d']));
await page.evaluate(() => { const g = window.__game; g.teleport(-0.84, 0.55, 0); });
await page.waitForFunction(() => window.__game.place === 'bed'); await G('g.act()');
await page.waitForFunction(() => window.__game.state.time === 'evening' && window.__game.mode === 'play', null, { timeout: 60000 });
results.push(await measure('cell, standing (evening)', tp(0.25, 0.55, Math.PI)));
console.log(errs.length ? `\nerrors: ${errs.slice(0, 3).join(' | ')}` : '\nno page errors');
fs.mkdirSync(path.join(root, 'e2e', 'out'), { recursive: true });
fs.writeFileSync(path.join(root, 'e2e', 'out', `perf-${path.basename(dist)}.json`), JSON.stringify(results, null, 1));
await browser.close(); server.close();
