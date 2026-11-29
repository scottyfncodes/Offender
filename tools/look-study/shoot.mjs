// node shoot.mjs <outDir> <look[,look…]> [--cam name] [--w 780 --h 1328] [--scale 1.5]
// node shoot.mjs <outDir> --shots <id[,id…]> [--scale 1.5]      named shots from shots.js
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const outDir = args[0];
const shotIds = opt('shots', '');
const { SHOTS } = await import('./shots.js');
const looks = shotIds ? shotIds.split(',') : args[1].split(',');
const W = +opt('w', 780), H = +opt('h', 1328), scale = opt('scale', '1.5'), cam = opt('cam', '');
const root = path.dirname(new URL(import.meta.url).pathname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = false;
for (const look of looks) {
  const sz = shotIds ? SHOTS[look].size : [W, H];
  const page = await browser.newPage({ viewport: { width: sz[0], height: sz[1] }, deviceScaleFactor: +scale });
  const errs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push(String(e)));
  const t0 = Date.now();
  await page.goto(shotIds ? `http://localhost:${port}/index.html?shot=${look}&scale=${scale}` : `http://localhost:${port}/index.html?look=${look}&w=${W}&h=${H}&scale=${scale}${cam ? '&cam=' + cam : ''}`);
  try { await page.waitForFunction('window.__done === true', null, { timeout: 180000 }); }
  catch (e) { failed = true; console.log(look, 'did not finish'); }
  const file = path.join(outDir, `${look}${cam ? '-' + cam : ''}.png`);
  await page.locator('#frame').screenshot({ path: file });
  console.log(look, cam, ((Date.now() - t0) / 1000).toFixed(1) + 's', errs.length ? '\n  ' + errs.slice(0, 6).join('\n  ') : '');
  if (errs.some(e => /ERROR|Error|error/.test(e))) failed = true;
  await page.close();
}
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
