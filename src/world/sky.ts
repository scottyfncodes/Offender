// Painted flats: the sky and the town beyond the window, as a set painter would do them.
// Lower Mossgate, with its roofs, its spire, and the big wheel he can see from cell 14.
import * as THREE from 'three';
import type { TimeOfDay } from '../core/state';

const rnd = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function paint(kind: TimeOfDay): HTMLCanvasElement {
  const W = 1024, H = 768, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d')!, r = rnd(kind.length * 977 + 13), k = W / 1536;
  const grad = (stops: [number, string][]) => { const l = g.createLinearGradient(0, 0, 0, H); stops.forEach(([t, c]) => l.addColorStop(t, c)); g.fillStyle = l; g.fillRect(0, 0, W, H); };
  const HZ = H * 0.6;
  if (kind === 'morning') grad([[0, '#9cc9e4'], [0.45, '#cfe6ee'], [0.6, '#f8ecd2'], [1, '#f3e2c0']]);
  else if (kind === 'evening') grad([[0, '#7f86b8'], [0.3, '#d99aa0'], [0.52, '#ffb878'], [0.62, '#ffd9a0'], [1, '#f6c68a']]);
  else grad([[0, '#0f1a33'], [0.5, '#1d2c4d'], [0.62, '#2d3f5f'], [1, '#22314d']]);
  for (let i = 0; i < 200; i++) {                       // long soft brush strokes
    const a = 0.035 + r() * 0.04;
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,40,${a * 0.6})`;
    g.beginPath(); g.ellipse(r() * W, r() * H, (200 + r() * 500) * k, (6 + r() * 14) * k, 0, 0, 7); g.fill();
  }
  const blob = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * k, y * k, w * k, h * k, 0, 0, 7); g.fill(); };
  if (kind !== 'night') {
    const cc = kind === 'morning' ? 'rgba(255,255,255,0.85)' : 'rgba(255,214,190,0.8)';
    for (const [x, y, s] of [[300, 250, 1], [760, 170, 1.3], [1210, 300, 0.9], [980, 420, 0.7]]) for (let i = 0; i < 6; i++) blob(x + (i - 2.5) * 60 * s, y + (i % 2) * 14 * s, 80 * s, 38 * s, cc);
    if (kind === 'evening') { const sg = g.createRadialGradient(W * 0.5, HZ - 20, 8, W * 0.5, HZ - 20, 280); sg.addColorStop(0, 'rgba(255,244,200,0.95)'); sg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = sg; g.fillRect(0, 0, W, H); }
  } else {
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,250,230,${0.4 + r() * 0.6})`; g.beginPath(); g.arc(r() * W, r() * HZ * 0.95, 0.8 + r() * 1.6, 0, 7); g.fill(); }
    blob(1536 * 0.64, 1152 * 0.24, 46, 46, '#f6efcf'); blob(1536 * 0.64 + 18, 1152 * 0.24 - 10, 40, 40, '#1b2947');
  }
  const hill = (base: number, amp: number, c: string, ph: number) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 12) g.lineTo(x, base - Math.sin(x / (190 * k) + ph) * amp - Math.sin(x / (71 * k) + ph * 2) * amp * 0.3); g.lineTo(W, H); g.fill(); };
  const tones = kind === 'morning' ? ['#a9c8b4', '#86ad92', '#6f9a7c', '#e9d9b4', '#c96f4a', '#5f7f86']
    : kind === 'evening' ? ['#b98a8a', '#8f6f7c', '#6f5a6f', '#f2c08a', '#b85a3a', '#5a4a66'] : ['#26385a', '#1d2c4a', '#16223c', '#34466a', '#2a3856', '#101a30'];
  hill(HZ + 8, 18, tones[0], 0.4); hill(HZ + 30, 14, tones[1], 2.1);
  const ground = HZ + 50;
  for (let i = 0; i < 26; i++) {
    const x = (40 + i * 58 + r() * 20) * k, w = (34 + r() * 26) * k, h = (26 + r() * 34) * k;
    g.fillStyle = i % 3 ? tones[3] : tones[5]; g.fillRect(x, ground - h, w, h + 30);
    g.fillStyle = tones[4]; g.beginPath(); g.moveTo(x - 4, ground - h); g.lineTo(x + w / 2, ground - h - (16 + r() * 12) * k); g.lineTo(x + w + 4, ground - h); g.fill();
    if (kind === 'night' && r() > 0.45) { g.fillStyle = '#ffd98a'; g.fillRect(x + w * 0.3, ground - h * 0.6, 5, 6); }
  }
  g.fillStyle = tones[5]; g.fillRect(430 * k, ground - 80, 15, 80); g.beginPath(); g.moveTo(426 * k, ground - 80); g.lineTo(441 * k, ground - 118); g.lineTo(456 * k, ground - 80); g.fill();
  const cx = 1010 * k, cy = ground - 70, R = 56;
  g.strokeStyle = tones[5]; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  g.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke();
    g.fillStyle = kind === 'night' ? '#ffd98a' : [tones[4], '#e6b84f', '#6d8cab'][i % 3]; g.fillRect(cx + Math.cos(a) * R - 5, cy + Math.sin(a) * R - 3, 10, 8); }
  g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - 27, ground + 4); g.moveTo(cx, cy); g.lineTo(cx + 27, ground + 4); g.stroke();
  hill(ground + 28, 7, tones[2], 4.2);
  return cv;
}

export function makeSkies(): Record<TimeOfDay, THREE.CanvasTexture> {
  const one = (t: TimeOfDay) => { const x = new THREE.CanvasTexture(paint(t)); x.colorSpace = THREE.SRGBColorSpace; return x; };
  return { morning: one('morning'), evening: one('evening'), night: one('night') };
}
