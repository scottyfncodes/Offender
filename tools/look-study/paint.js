// Painted flats: the sky outside the window, as a set painter would do it, and the intake placard.

const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function paintSky(kind) {
  const W = 1536, H = 1152, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), r = rnd(kind.length * 977 + 13);
  const grad = (stops) => { const l = g.createLinearGradient(0, 0, 0, H); stops.forEach(([t, c]) => l.addColorStop(t, c)); g.fillStyle = l; g.fillRect(0, 0, W, H); };
  const HZ = H * 0.6;                                   // where the land meets the sky on the flat
  if (kind === 'morning') grad([[0, '#9cc9e4'], [0.45, '#cfe6ee'], [0.6, '#f8ecd2'], [1, '#f3e2c0']]);
  else if (kind === 'evening') grad([[0, '#7f86b8'], [0.3, '#d99aa0'], [0.52, '#ffb878'], [0.62, '#ffd9a0'], [1, '#f6c68a']]);
  else grad([[0, '#0f1a33'], [0.5, '#1d2c4d'], [0.62, '#2d3f5f'], [1, '#22314d']]);
  // brush texture: long soft horizontal strokes
  for (let i = 0; i < 260; i++) {
    const y = r() * H, x = r() * W, w = 200 + r() * 500, a = 0.035 + r() * 0.04;
    g.fillStyle = (r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,40,${a * 0.6})`);
    g.beginPath(); g.ellipse(x, y, w, 6 + r() * 14, 0, 0, 7); g.fill();
  }
  const blob = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); };
  if (kind !== 'night') {
    const cc = kind === 'morning' ? 'rgba(255,255,255,0.85)' : 'rgba(255,214,190,0.8)';
    for (const [x, y, s] of [[300, 250, 1], [760, 170, 1.3], [1210, 300, 0.9], [980, 420, 0.7]]) {
      for (let i = 0; i < 6; i++) blob(x + (i - 2.5) * 60 * s, y + (i % 2) * 14 * s, 80 * s, 38 * s, cc);
    }
    if (kind === 'evening') { const sg = g.createRadialGradient(W * 0.5, HZ - 30, 10, W * 0.5, HZ - 30, 420); sg.addColorStop(0, 'rgba(255,244,200,0.95)'); sg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, H); }
  } else {
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,250,230,${0.4 + r() * 0.6})`; g.beginPath(); g.arc(r() * W, r() * HZ * 0.95, 1.2 + r() * 2.2, 0, 7); g.fill(); }
    blob(W * 0.64, H * 0.24, 46, 46, '#f6efcf'); blob(W * 0.64 + 18, H * 0.24 - 10, 40, 40, '#1b2947');
  }
  // far hills, then the town below the prison: roofs, a spire, and the wheel he can see from his window
  const hill = (base, amp, c, ph) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, base - Math.sin(x / 190 + ph) * amp - Math.sin(x / 71 + ph * 2) * amp * 0.3); g.lineTo(W, H); g.fill(); };
  const tones = kind === 'morning' ? ['#a9c8b4', '#86ad92', '#6f9a7c', '#e9d9b4', '#c96f4a', '#5f7f86']
    : kind === 'evening' ? ['#b98a8a', '#8f6f7c', '#6f5a6f', '#f2c08a', '#b85a3a', '#5a4a66'] : ['#26385a', '#1d2c4a', '#16223c', '#34466a', '#2a3856', '#101a30'];
  hill(HZ + 10, 26, tones[0], 0.4); hill(HZ + 44, 20, tones[1], 2.1);
  const ground = HZ + 74;
  for (let i = 0; i < 26; i++) {
    const x = 40 + i * 58 + r() * 20, w = 34 + r() * 26, h = 26 + r() * 34;
    g.fillStyle = i % 3 ? tones[3] : tones[5]; g.fillRect(x, ground - h, w, h + 40);
    g.fillStyle = tones[4]; g.beginPath(); g.moveTo(x - 5, ground - h); g.lineTo(x + w / 2, ground - h - 16 - r() * 12); g.lineTo(x + w + 5, ground - h); g.fill();
    if (kind === 'night' && r() > 0.45) { g.fillStyle = '#ffd98a'; g.fillRect(x + w * 0.3, ground - h * 0.6, 7, 9); }
  }
  g.fillStyle = tones[5]; g.fillRect(430, ground - 120, 22, 120); g.beginPath(); g.moveTo(424, ground - 120); g.lineTo(441, ground - 176); g.lineTo(458, ground - 120); g.fill();
  const cx = 1010, cy = ground - 104, R = 84;
  g.strokeStyle = tones[5]; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke();
    g.fillStyle = [tones[4], '#e6b84f', '#6d8cab'][i % 3]; g.fillRect(cx + Math.cos(a) * R - 7, cy + Math.sin(a) * R - 4, 14, 12); }
  g.lineWidth = 6; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - 40, ground + 6); g.moveTo(cx, cy); g.lineTo(cx + 40, ground + 6); g.stroke();
  hill(ground + 40, 10, tones[2], 4.2);
  return cv;
}

// The board he is asked to hold. Changeable white letters pressed into black felt.
export function paintPlacard() {
  const W = 1880, H = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#161616'; g.fillRect(0, 0, W, H);
  for (let y = 18; y < H; y += 30) { g.fillStyle = 'rgba(255,255,255,0.045)'; g.fillRect(0, y, W, 3); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, y + 3, W, 4); }   // the grooves
  const line = (txt, y, size, weight, track) => {
    g.font = `${weight} ${size}px "Barlow Condensed"`; g.textBaseline = 'alphabetic';
    const chars = [...txt]; let total = 0; const ws = chars.map(ch => { const w = g.measureText(ch).width + track; total += w; return w; });
    let x = (W - total + track) / 2;
    chars.forEach((ch, i) => { const dy = ((i * 37) % 7 - 3) * 1.6, rot = ((i * 53) % 9 - 4) * 0.004;   // letters set by hand
      g.save(); g.translate(x, y + dy); g.rotate(rot); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillText(ch, 5, 7); g.fillStyle = '#f3efe4'; g.fillText(ch, 0, 0); g.restore(); x += ws[i]; });
  };
  line('MOSSGATE CORRECTIONAL', 190, 118, 600, 16);
  line('offender', 640, 520, 800, 8);
  line('C-14      No. 000212', 930, 150, 600, 12);
  return cv;
}
