// What a frame costs, one room from each wing: draw calls, triangles, script time. Reads the ?perf report.
//   npm run build && npm run perf          numbers from a software renderer: compare them with each other, never with a phone
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), dist = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { let p = path.join(dist, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; if (!p.startsWith(dist) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true })).newPage(); let bad = 0; page.on('pageerror', e => { bad++; console.log(String(e)); });
await page.goto(`http://localhost:${server.address().port}/?perf`, { waitUntil: 'load' }); await page.locator('#b-begin').tap(); const inRoom = () => page.waitForFunction(() => window.__game?.mode === 'room', null, { timeout: 40000 }); await inRoom();
for (const id of ['landing', 'drying', 'machines', 'loading', 'allotment', 'wall']) {
  await page.evaluate(i => __game.play(i), id); await page.waitForTimeout(100); await inRoom(); await page.evaluate(() => __game.hands(r => ({ x: 0, z: r.stats.time % 4 < 2 ? -1 : 1 }))); await page.waitForTimeout(1500);
  const r = await page.evaluate(async () => { let d = 0, t = 0; for (let i = 0; i < 24; i++) { d = Math.max(d, __game.calls); t = Math.max(t, __game.triangles); await new Promise(q => setTimeout(q, 110)); }          // the worst frame seen, shadow pass included
    const p = __game.perf; return { draws: d, tris: t, js: p.jsMs, p50: p.frameMs.p50, programs: p.programs, geometries: p.geometries }; });
  console.log(id.padEnd(10), JSON.stringify(r), r.draws <= 120 && r.tris <= 150000 ? 'within budget' : (bad++, 'OVER BUDGET'));
}
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
