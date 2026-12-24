// Plays the built game in a real browser at phone and desktop sizes, with real fingers and real keys.
//   npm run build && node e2e/night.mjs [baseUrl] [phone|desktop]      screenshots land in e2e/out/
// With no URL it serves dist/ itself. Exits non-zero on any page error, failed request or failed check.
// Rooms are proven crossable by tests/rooms.test.ts; here most are skipped, and the joins between them are what is tested.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'e2e', 'out'); fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let base = process.argv.slice(2).find(a => a.startsWith('http')), server; const only = process.argv.slice(2).find(a => a === 'phone' || a === 'desktop');
if (!base) {
  const dist = path.join(root, 'dist');
  server = http.createServer((q, r) => { let p = path.join(dist, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!p.startsWith(dist) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  base = `http://localhost:${server.address().port}/`;
}
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failures = 0;

async function play(v) {
  const check = (name, ok, detail = '') => { if (!ok) failures++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${v.name}: ${name}${detail !== '' ? ' - ' + detail : ''}`); };
  const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: 1, hasTouch: v.touch, isMobile: v.touch });
  const page = await ctx.newPage(), errs = [], outside = u => u.includes('haveanapp-pulse');
  page.on('console', m => { if (m.type() === 'error' && !outside(m.location().url ?? '')) errs.push(m.text()); }); page.on('pageerror', e => errs.push(String(e)));
  page.on('requestfailed', r => { if (!outside(r.url())) errs.push('FAILED ' + r.url()); }); page.on('response', r => { if (r.status() >= 400 && !outside(r.url())) errs.push(r.status() + ' ' + r.url()); });
  const shot = n => page.screenshot({ path: path.join(out, `${v.name}-${n}.png`) }), G = f => page.evaluate(f), ms = t => page.waitForTimeout(t);
  const until = (f, t = 40000) => page.waitForFunction(f, null, { timeout: t }), press = async q => { const l = page.locator(q).first(); await (v.touch ? l.tap() : l.click()); };
  const cdp = v.touch ? await ctx.newCDPSession(page) : null, finger = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const inRoom = () => until(() => window.__game?.mode === 'room');

  await page.goto(base, { waitUntil: 'load' }); await ms(400);
  check('title', await page.locator('#title').isVisible()); check('credit', (await page.locator('[data-haveanapp]').first().getAttribute('href'))?.startsWith('https://haveanapp.com')); await shot('01-title');
  await press('#b-begin'); await inRoom(); check('first tap goes straight into the first room', await G(() => __game.room.def.id === 'landing')); await ms(1200); await shot('02-room');

  // walking: a thumb on the glass, or keys
  const z0 = await G(() => __game.room.me.z);
  if (v.touch) { await finger('touchStart', [[90, 420]]); await finger('touchMove', [[90, 360]]); } else await page.keyboard.down('w');
  await until(z => __game.room.me.z < 14.5, 20000).catch(() => {}); const z1 = await G(() => __game.room.me.z); check('he walks up when pushed up', z1 < z0 - 1, `${z0.toFixed(1)} to ${z1.toFixed(1)}`); await shot('03-walking');
  // running, with the other thumb
  const rb = await page.locator('#h-run').boundingBox();
  if (v.touch) await finger('touchStart', [[90, 360], [rb.x + rb.width / 2, rb.y + rb.height / 2]]); else await page.keyboard.down('Shift');
  await until(() => __game.room?.me.running, 8000).catch(() => {}); check('he runs when asked', await G(() => !!__game.room?.me.running));
  if (v.touch) await finger('touchEnd', []); else { await page.keyboard.up('Shift'); await page.keyboard.up('w'); }
  await until(() => Math.hypot(__game.room.me.vx, __game.room.me.vz) < 0.05, 5000).catch(() => {}); check('he stops when let go', await G(() => Math.hypot(__game.room.me.vx, __game.room.me.vz) < 0.05));
  const m0 = await G(() => __game.room.marbles); if (v.touch) await press('#h-toss'); else await page.keyboard.press('Space'); await until(m => __game.room.marbles < m, 5000).catch(() => {}); await ms(400); check('he throws a marble', await G(() => __game.room.marbles) === m0 - 1);

  // seen, excused, seen again, and caught, by the real rules: stand him in front of the torch
  await G(() => { __game.hands(r => { const g = r.guards[0]; if (r.state === 'on' && !['chase', 'dazed', 'down'].includes(g.mode) && r.me.safe <= 0) for (const far of [1.5, 0.8]) { const x = g.x + Math.sin(g.yaw) * far, z = g.z + Math.cos(g.yaw) * far; if ('.no'.includes(r.g.cells[Math.floor(z)]?.[Math.floor(x)] ?? '#')) { r.me.x = x; r.me.z = z; break; } } return { x: 0, z: 0 }; }); });
  await until(() => __game.room?.excuses === 1, 90000); check('an excuse is spent before he is caught', true); await shot('04-excuse');
  await page.waitForSelector('.gazette', { timeout: 100000 }); await ms(700); check('caught: the morning paper', await page.locator('.gazette h2').innerText().then(t => t.length > 5)); await shot('05-paper');
  check('one more night is on screen without scrolling', await page.locator('[data-k="again"]').evaluate(e => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }));
  check('his sentence grew', await G(() => __game.state.sentence === 413)); check('the night is over', await G(() => __game.state.run === null && __game.state.night === 2));
  await G(() => __game.hands(null)); await press('[data-k="cell"]'); await page.waitForSelector('.hub', { timeout: 20000 }); await ms(900); await shot('06-cell');

  // shopping
  await G(() => { __game.state.noodles = 60; }); await press('[data-k="shop"]'); await ms(300); await shot('07-walt'); await press('[data-k="buy:story"]'); check('Walt sells for noodles, and keeps them', await G(() => __game.state.upgrades.story === 1 && __game.state.noodles === 0)); await press('[data-k="back"]');
  await press('[data-k="book"]'); await ms(200); await shot('08-book'); await press('[data-k="back"]');

  // a whole night, through every join, to the pond
  await press('[data-k="go"]'); await inRoom(); check('the bought excuse is there', await G(() => __game.room.excuses === 3));
  for (let i = 0; i < 10; i++) {
    await inRoom(); if (i === 2) { await page.keyboard.press('Escape'); await ms(200); await shot('09-pause'); check('pause stops the clock', await G(async () => { const a = __game.room.stats.time; await new Promise(r => setTimeout(r, 400)); return __game.room.stats.time === a; })); await press('[data-k="on"]'); await inRoom(); }
    if (i === 4) { await page.reload({ waitUntil: 'load' }); await ms(300); await press('#b-resume'); await page.waitForSelector('.hub', { timeout: 20000 }); check('a night survives a reload', await G(() => __game.state.run?.index === 4)); await press('[data-k="go"]'); await inRoom(); }
    if (i === 9) { await ms(1200); await shot('11-wall'); check('the last room is the wall', await G(() => __game.room.def.id === 'wall')); }
    await G(() => __game.skip()); if (i < 9) { await page.waitForSelector('.card', { timeout: 20000 }); if (i === 5) { await ms(500); await shot('10-tricks'); check('three tricks to choose from', await page.locator('.card').count() === 3); } await press('.card'); await until(() => !document.querySelector('.card')); }
  }
  await until(() => __game.mode === 'free'); await ms(5200); await shot('12-pond'); await page.waitForSelector('.gazette', { timeout: 60000 }); await ms(700); await shot('13-out');
  check('he got out, and has a postcard', await G(() => __game.state.escapes === 1 && __game.state.postcards.length === 1)); check('security goes up', await G(() => __game.state.level === 1));
  check('budget: draw calls', await G(() => __game.calls) <= 120); check('no errors', errs.length === 0, errs.slice(0, 4).join(' | ')); await ctx.close();
}
const sizes = [{ name: 'phone', width: 390, height: 664, touch: true }, { name: 'desktop', width: 1024, height: 640, touch: false }].filter(v => !only || v.name === only);
await Promise.all(sizes.map(v => play(v).catch(e => { failures++; console.log(`FAIL ${v.name}: ${String(e).slice(0, 400)}`); })));
await browser.close(); server?.close(); console.log(failures ? `\n${failures} failed` : '\nall passed'); process.exit(failures ? 1 : 0);
