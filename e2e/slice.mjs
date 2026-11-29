// Drives the built game through the whole slice in a real browser, at phone and desktop sizes.
//   npm run build && node e2e/slice.mjs [baseUrl]      screenshots land in e2e/out/
// With no URL it serves dist/ itself. Exits non-zero on any page error, failed request or failed check.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'e2e', 'out'); fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown' };
let base = process.argv[2], server;
if (!base) {
  const dist = path.join(root, 'dist');
  server = http.createServer((q, r) => { let p = path.join(dist, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!p.startsWith(dist) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  base = `http://localhost:${server.address().port}/`;
}
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };

for (const v of [{ name: 'phone', width: 390, height: 664, touch: true }, { name: 'desktop', width: 1024, height: 640, touch: false }]) {
  console.log(`\n== ${v.name} ${v.width}x${v.height}`);
  const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.touch ? 2 : 1, hasTouch: v.touch, isMobile: v.touch });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push(String(e)));
  page.on('requestfailed', r => { if (!r.url().includes('haveanapp-pulse')) errs.push('FAILED ' + r.url()); });
  page.on('response', r => { if (r.status() >= 400 && !r.url().includes('haveanapp-pulse')) errs.push(r.status() + ' ' + r.url()); });
  const shot = (n) => page.screenshot({ path: path.join(out, `${v.name}-${n}.png`) });
  const G = (expr) => page.evaluate(`(() => { const g = window.__game; return ${expr}; })()`);
  const until = (expr, ms = 25000) => page.waitForFunction(`(() => { const g = window.__game; return g && (${expr}); })()`, null, { timeout: ms });
  const settle = (ms = 900) => page.waitForTimeout(ms);
  const actBtn = page.locator('#h-act');
  const press = async () => { if (v.touch) await actBtn.tap(); else await page.keyboard.press('e'); };
  const putDown = async () => { if (v.touch) await page.locator('#doc-close').tap(); else await page.keyboard.press('e'); };
  const right = async () => { if (v.touch) await page.locator('#talk .reply.next').tap(); else await page.keyboard.press('e'); };

  await page.goto(base, { waitUntil: 'networkidle' });
  await page.evaluate(() => { localStorage.clear(); }); await page.reload({ waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  check('title shows the booking photo and one way in', await page.locator('#b-begin').isVisible() && !(await page.locator('#b-resume').isVisible()));
  check('the credit is on the first screen', await page.locator('#title [data-haveanapp]').isVisible());
  await shot('01-title');
  const t0 = Date.now();
  if (v.touch) await page.locator('#b-begin').tap(); else await page.locator('#b-begin').click();
  await until('g.ready', 30000);
  await page.waitForFunction(() => !document.getElementById('fade').classList.contains('on'), null, { timeout: 30000 });
  console.log(`     (begin to cell: ${Date.now() - t0} ms in a software renderer)`);
  check('starts in the raised shot, in the cell, in the morning', await G(`g.shot === 'raised' && g.state.time === 'morning' && g.body.z < 1.8`));
  await settle(1400); await shot('02-cell-morning');

  // walk: the stick on a phone, the keys on a desk
  const z0 = await G('g.body.z'), x0 = await G('g.body.x'), p0 = await G('g.state.meta.playSeconds');
  if (v.touch) {
    const cdp = await ctx.newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await touch('touchStart', 120, 420); await touch('touchMove', 120, 380); await touch('touchMove', 120, 350); await settle(700);
    check('the stick appears under the thumb', await page.locator('#h-stick.on').count() === 1);
    await shot('03-stick'); await touch('touchEnd', 0, 0);
  } else { await page.keyboard.down('w'); await settle(1200); await page.keyboard.up('w'); }
  const walked = (await G('g.state.meta.playSeconds')) - p0;
  await settle(600);
  const moved = Math.hypot((await G('g.body.x')) - x0, (await G('g.body.z')) - z0);
  check('he walks when asked, and away from the camera on "up"', moved > 0.3 && (await G('g.body.z')) < z0, `${moved.toFixed(2)} m`); void walked;
  check('he stops when let go', await G('Math.hypot(g.body.vx, g.body.vz) === 0'));

  // the things in the cell
  const visit = async (id, x, z) => { await page.evaluate(([x, z]) => window.__game.teleport(x, z, Math.PI), [x, z]); await until(`g.place === '${id}'`); await settle(250); };
  await visit('plant', 0.2, -1.3);
  check('the button names what he can do', (await actBtn.innerText()).toLowerCase().includes('water the plant'), await actBtn.innerText());
  await press(); await settle(700);
  check('watering the plant is remembered and said', await G('g.state.cell.plantWatered') && await page.locator('#h-caption').isVisible());
  await shot('04-plant');
  await visit('lamp', 0.5, -0.95); await press(); await settle(500);
  check('the lamp switches on', await G('g.state.cell.lampOn'));
  await visit('radio', -0.19, -0.2); await press(); await settle(300);
  check('the radio switches on', await G('g.state.cell.radioOn'));
  await visit('window', -0.34, -1.28); await press(); await until(`g.shot === 'look'`); await settle(1500); await shot('05-window');
  await press(); await until(`g.mode === 'play'`);
  await visit('book', -0.19, -0.95); await press(); await page.locator('.book').waitFor(); await settle(500); await shot('06-book');
  check('the Book of Freedom opens in his hand', await page.locator('.book h2').isVisible());
  if (v.touch) await page.locator('#doc-close').tap(); else await page.keyboard.press('Escape');
  await until(`g.mode === 'play'`);
  await visit('gazette', -0.55, 1.28); await press(); await page.locator('.gazette').waitFor(); await settle(500); await shot('07-gazette');
  check('the Gazette opens in print', await page.locator('.gazette h2').isVisible());
  await putDown(); await until(`g.mode === 'play'`);

  // out of the door: the camera comes down behind him
  await page.evaluate(() => window.__game.teleport(0.05, 1.3, 0));
  if (v.touch) { const cdp = await ctx.newCDPSession(page); const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await touch('touchStart', 120, 420); await touch('touchMove', 120, 460); await touch('touchMove', 120, 490); await until('g.body.z > 2.3', 30000); await touch('touchEnd', 0, 0); }
  else { await page.keyboard.down('s'); await until('g.body.z > 2.3', 30000); await page.keyboard.up('s'); }
  await until(`g.shot === 'behind'`);
  await settle(500); await shot('08-through-the-door');
  await settle(1200);
  check('walking out of the door changes the shot to close behind him', await G(`g.shot === 'behind'`));
  await page.evaluate(() => window.__game.teleport(-1.2, 3.0, -Math.PI / 2));
  if (!v.touch) { await page.keyboard.down('a'); await settle(900); await page.keyboard.up('a'); }
  await settle(1600); await shot('09-corridor');
  await visit('doyle', -3.95, 3.0); await press(); await until(`g.shot === 'talk'`); await page.locator('#talk').waitFor(); await settle(1500); await shot('10-doyle');
  check('talking to Doyle brings the camera in and offers three replies', await page.locator('#talk .reply').count() === 3);
  if (v.touch) await page.locator('#talk .reply').nth(1).tap(); else await page.locator('#talk .reply').nth(1).click();
  await settle(300); await shot('11-doyle-reply');
  await right(); await until(`g.mode === 'play'`);
  await visit('walt', 0.4, 4.0); await press(); await until(`g.shot === 'talk'`); await settle(1500); await shot('12-walt'); await right(); await until(`g.mode === 'play'`);

  // time passes only when he lets it
  await visit('bed', -0.84, 0.55); await press(); await until(`g.state.time === 'evening' && g.mode === 'play'`, 9000); await settle(1500); await shot('13-evening');
  check('resting brings the evening, and takes nothing', await G(`g.state.time === 'evening' && g.state.cell.plantWatered && g.state.seen.plant`));
  await visit('bed', -0.84, 0.55); await press(); await until(`g.state.time === 'night' && g.mode === 'play'`, 9000); await settle(1800); await shot('14-night');
  await visit('door', 0.05, 1.42);
  check('at night the door is shut and says so', (await actBtn.innerText()).toLowerCase().includes('try the door'));
  await page.evaluate(() => window.__game.teleport(0.05, 1.2, 0));
  if (v.touch) { const cdp = await ctx.newCDPSession(page); const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await touch('touchStart', 120, 420); await touch('touchMove', 120, 490); await settle(1500); await touch('touchEnd', 0, 0); }
  else { await page.keyboard.down('s'); await settle(1500); await page.keyboard.up('s'); }
  check('and he cannot walk through it', await G('g.body.z < 1.72'), `z = ${(await G('g.body.z')).toFixed(2)}`);
  await visit('lamp', 0.5, -0.95); await press(); await settle(1200); await shot('15-night-lamp-off');
  await press(); await settle(400);

  // closing the tab loses nothing
  const before = await G('JSON.stringify({ d: g.state.day, t: g.state.time, c: g.state.cell, s: g.state.seen })');
  await page.reload({ waitUntil: 'networkidle' });
  check('after a reload the title offers to resume', await page.locator('#b-resume').isVisible());
  await shot('16-title-resume');
  if (v.touch) await page.locator('#b-resume').tap(); else await page.locator('#b-resume').click();
  await until('g.ready', 30000); await page.waitForFunction(() => !document.getElementById('fade').classList.contains('on'), null, { timeout: 30000 });
  check('and he is exactly where he was', before === await G('JSON.stringify({ d: g.state.day, t: g.state.time, c: g.state.cell, s: g.state.seen })'));
  await visit('bed', -0.84, 0.55); await press(); await until(`g.state.time === 'morning' && g.state.day === 2 && g.mode === 'play'`, 9000);
  check('sleeping brings day 2', true);

  const info = await G('({ calls: g.calls, triangles: g.triangles, frameMs: Math.round(g.frameMs * 10) / 10, ratio: g.ratio })');
  console.log('   draw calls', info.calls, '· triangles', info.triangles, '· frame', info.frameMs, 'ms (software renderer) · pixel ratio', info.ratio);
  check('within the draw-call budget (120)', info.calls <= 120, String(info.calls));
  check('within the triangle budget (150k)', info.triangles <= 150000, String(info.triangles));
  check('no page errors, console errors or failed requests', errs.length === 0, errs.slice(0, 4).join(' | '));
  await ctx.close();
}
await browser.close(); server?.close();
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
process.exit(failures ? 1 : 0);
