// node snap.mjs <dir-to-serve> <path> <out.png> <w> <h> [full]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [dir, rel, out, w, h, full] = process.argv.slice(2);
const types = { '.html': 'text/html', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { let p = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
const errs = []; pg.on('console', m => m.type() === 'error' && errs.push(m.text())); pg.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
await pg.goto(`http://localhost:${srv.address().port}/${rel}`, { waitUntil: 'networkidle' });
await pg.evaluate(async () => { for (const i of document.images) i.loading = 'eager'; await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); await document.fonts.ready; });
const ov = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth);
await pg.screenshot({ path: out, fullPage: !!full });
console.log(rel, 'overflow-x:', ov, errs.length ? errs : 'no errors'); await b.close(); srv.close();
