/**
 * The six scenes round three looks at. The cattle drive and the chip are round two's painters, unchanged.
 * The other four are placeholders: invented questions and simple pictures, there to glow in their own colours.
 * All stand on the same horizon (HZ) with their subject near x = 800.
 */
import { TAU, circle, lerp, poly, prng, type Ctx } from '../../../src/engine/draw';
import { glow, haze } from '../../../src/engine/house';
import { HZ, scene as before } from '../../site-concepts-2/kit/scenes';

export { HZ };
export type SceneName = 'cattle' | 'chip' | 'sea' | 'aurora' | 'honey' | 'volcano';
export const ALL: SceneName[] = ['cattle', 'chip', 'sea', 'aurora', 'honey', 'volcano'];

function fill(c: Ctx, y0: number, y1: number, stops: [number, string][]) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [u, col] of stops) g.addColorStop(u, col);
  c.fillStyle = g;
  c.fillRect(0, y0, 1600, y1 - y0);
}

/** One jellyfish, lit from inside, and the small lights around it. */
function sea(c: Ctx, live: number) {
  fill(c, 0, 900, [[0, '#053a5c'], [0.3, '#042a4c'], [0.62, '#021428'], [1, '#010812']]);
  haze(c, 800, 380, 640, 420, '#0a86b8', 0.5 + 0.25 * live);
  const r = prng(14);
  for (let i = 0; i < 70 + 130 * live; i++) {
    const [x, y, q] = [r() * 1600, r() * 820, r()];
    glow(c, x, y, 5 + q * 16, q > 0.7 ? '#8affea' : '#39c8ff', 0.25 + 0.6 * r());
  }
  const jelly = (X: number, Y: number, s: number, a: number) => {
    c.save();
    c.translate(X, Y);
    c.rotate(0.12);
    c.scale(s, s);
    c.globalAlpha = a;
    glow(c, 0, -10, 330, '#1fb4ff', 0.8);
    c.lineCap = 'round';
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 15; i++) {
      const u = i / 14 - 0.5;
      const len = 190 + 120 * Math.sin(i * 2.3) ** 2;
      c.strokeStyle = `rgba(110,226,255,${0.2 + 0.25 * (i % 2)})`;
      c.lineWidth = 1.6 + (i % 3);
      c.beginPath();
      c.moveTo(u * 170, 26);
      for (let k = 1; k <= 22; k++) c.lineTo(u * 170 * (1 - k * 0.012) + Math.sin(k * 0.42 + i * 0.6) * k * 0.95, 26 + (len * k) / 22);
      c.stroke();
    }
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = 'rgba(214,244,255,0.34)';
      c.lineWidth = 11 - i;
      c.beginPath();
      c.moveTo(-27 + i * 18, 20);
      for (let k = 1; k <= 16; k++) c.lineTo(-27 + i * 18 + Math.sin(k * 0.6 + i * 1.7) * (3 + k * 0.6), 20 + k * 9.5);
      c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
    const bell = () => {
      c.beginPath();
      c.moveTo(-106, 26);
      c.bezierCurveTo(-122, -66, -62, -116, 0, -116);
      c.bezierCurveTo(62, -116, 122, -66, 106, 26);
      for (let i = 0; i < 6; i++) c.quadraticCurveTo(106 - (i + 0.5) * 35.3, 44, 106 - (i + 1) * 35.3, 26);
      c.closePath();
    };
    const g = c.createRadialGradient(0, -8, 6, 0, -20, 128);
    for (const [u, col] of [[0, 'rgba(240,255,255,0.95)'], [0.3, 'rgba(120,232,255,0.8)'], [0.72, 'rgba(26,132,214,0.62)'], [1, 'rgba(150,240,255,0.85)']] as const) g.addColorStop(u, col);
    c.fillStyle = g;
    bell();
    c.fill();
    c.strokeStyle = 'rgba(214,252,255,0.85)';
    c.lineWidth = 2;
    c.stroke();
    c.strokeStyle = 'rgba(232,255,255,0.28)';
    c.lineWidth = 1.5;
    for (const u of [-0.66, -0.33, 0, 0.33, 0.66]) {
      c.beginPath();
      c.moveTo(u * 150, 24);
      c.quadraticCurveTo(u * 170, -70, u * 24, -112);
      c.stroke();
    }
    glow(c, 0, -14, 120, '#d8fbff', 0.8);
    c.restore();
  };
  if (live) {
    jelly(1085, 250, 0.4, 0.75);
    jelly(560, 480, 0.3, 0.6);
  }
  jelly(800, 350, 1.12 + 0.05 * live, 1);
}

/** Curtains of green light over a row of firs, and one lit window. */
function aurora(c: Ctx, live: number) {
  fill(c, 0, HZ + 10, [[0, '#03101c'], [0.5, '#052824'], [1, '#0b4a3c']]);
  const r = prng(31);
  for (let i = 0; i < 130; i++) {
    c.fillStyle = `rgba(220,255,240,${0.15 + r() * 0.5})`;
    circle(c, r() * 1600, r() * 440, 0.6 + r());
    c.fill();
  }
  haze(c, 800, 400, 900, 260, '#12b277', 0.5);
  c.save();
  c.globalCompositeOperation = 'lighter';
  const curtain = (y0: number, amp: number, ph: number, tall: number, a: number, w: number) => {
    for (let x = 0; x <= 1600; x += 3) {
      const y = y0 + amp * Math.sin(x / 190 + ph) + amp * 0.5 * Math.sin(x / 83 + ph * 2.1) + (x - 800) * w;
      const ray = 0.45 + 0.35 * Math.sin(x / 17 + 3 * Math.sin(x / 61 + ph)) + 0.2 * Math.sin(x / 7.3 + ph);
      const h = tall * (0.7 + 0.3 * Math.sin(x / 47 + ph));
      const g = c.createLinearGradient(0, y - h, 0, y + 22);
      const q = a * Math.max(0.12, ray);
      g.addColorStop(0, 'rgba(150,50,200,0)');
      g.addColorStop(0.28, `rgba(120,70,190,${q * 0.28})`);
      g.addColorStop(0.62, `rgba(24,210,130,${q * 0.6})`);
      g.addColorStop(0.9, `rgba(120,255,176,${q})`);
      g.addColorStop(1, 'rgba(90,255,170,0)');
      c.fillStyle = g;
      c.fillRect(x, y - h, 3.4, h + 22);
    }
  };
  curtain(300, 34, 0.4, 250, 0.5, 0.05);
  curtain(388, 30, 2.5, 300, 0.85, -0.06);
  if (live) curtain(210, 42, 4.4, 230, 0.8, 0.09);
  c.restore();
  // the snow takes the colour of the sky
  fill(c, HZ - 4, 900, [[0, '#1d7a5e'], [0.1, '#115040'], [0.34, '#07261f'], [0.65, '#04120f'], [1, '#020a08']]);
  for (let i = 0; i < 64; i++) {
    const x = i * 26 + r() * 20;
    if (Math.abs(x - 800) < 62) continue;
    const h = 34 + r() * 60 + 22 * Math.sin(i * 0.7);
    c.fillStyle = '#031310';
    for (let k = 0; k < 4; k++) {
      const [w, y] = [h * (0.1 + k * 0.065), HZ + 4 - h * (1 - k * 0.25)];
      poly(c, [[x, y], [x + w, y + h * 0.32], [x - w, y + h * 0.32]]);
      c.fill();
    }
  }
  c.fillStyle = '#041512';
  poly(c, [[758, HZ + 8], [758, HZ - 22], [748, HZ - 22], [800, HZ - 58], [852, HZ - 22], [842, HZ - 22], [842, HZ + 8]]);
  c.fill();
  c.strokeStyle = 'rgba(180,255,220,0.6)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(748, HZ - 22);
  c.lineTo(800, HZ - 58);
  c.lineTo(852, HZ - 22);
  c.stroke();
  c.fillStyle = '#ffd58a';
  c.fillRect(789, HZ - 22, 22, 18);
  glow(c, 800, HZ - 12, 90, '#ffb14a', 0.9);
  haze(c, 800, HZ + 20, 80, 14, '#ffb14a', 0.8);
}

/** A comb with the light behind it, and a bee. */
function honey(c: Ctx, live: number) {
  fill(c, 0, 900, [[0, '#2a1302'], [0.4, '#4a2203'], [0.75, '#1a0b02'], [1, '#0c0501']]);
  const r = prng(9);
  const R = 62;
  for (let j = -1; j < 9; j++)
    for (let i = -1; i < 17; i++) {
      const [x, y] = [i * R * 1.732 + (j % 2 ? R * 0.866 : 0) - 8, j * R * 1.5 + 8];
      const d = Math.hypot((x - 800) / 1.35, y - 400);
      const q = r();
      const a = Math.max(0.03, Math.exp(-((d / (250 + 70 * live)) ** 2)) * (0.6 + q * 0.5));
      const hex = (k: number) => poly(c, Array.from({ length: 6 }, (_, n) => [x + Math.sin((n / 6) * TAU) * R * k, y - Math.cos((n / 6) * TAU) * R * k]));
      const g = c.createLinearGradient(x, y - R, x, y + R);
      g.addColorStop(0, `rgba(255,${170 + q * 40},50,${Math.min(1, a)})`);
      g.addColorStop(0.6, `rgba(250,${126 + q * 30},8,${Math.min(1, a)})`);
      g.addColorStop(1, `rgba(206,78,0,${Math.min(1, a)})`);
      hex(0.9);
      c.fillStyle = '#1c0c02';
      c.fill();
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = `rgba(255,222,130,${Math.min(0.9, a)})`;
      c.lineWidth = 2;
      c.stroke();
      c.strokeStyle = `rgba(255,250,214,${Math.min(0.8, a * 0.8)})`;
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - R * 0.56, y + R * 0.14);
      c.lineTo(x - R * 0.56, y - R * 0.28);
      c.lineTo(x - R * 0.2, y - R * 0.5);
      c.stroke();
    }
  haze(c, 800, 400, 420 + 130 * live, 330 + 60 * live, '#ff9a14', 0.5 + 0.22 * live);
  fill(c, 600, 900, [[0, 'rgba(12,5,1,0)'], [0.45, 'rgba(12,5,1,0.86)'], [1, 'rgba(12,5,1,1)']]);
  const bee = (x: number, y: number, s: number, a: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(s, s);
    c.fillStyle = 'rgba(255,250,230,0.72)';
    for (const k of [-1, 1]) {
      c.beginPath();
      c.ellipse(4, k * 42, 17, 40, -k * 0.45, 0, TAU);
      c.fill();
      c.beginPath();
      c.ellipse(-16, k * 32, 12, 28, k * 0.5, 0, TAU);
      c.fill();
    }
    c.save();
    c.beginPath();
    c.ellipse(-28, 0, 44, 23, 0, 0, TAU);
    c.fillStyle = '#241002';
    c.fill();
    c.clip();
    c.fillStyle = '#ffc23a';
    for (const u of [-58, -38, -18]) c.fillRect(u, -30, 9, 60);
    c.restore();
    c.fillStyle = '#3a1c04';
    circle(c, 18, 0, 20);
    c.fill();
    c.fillStyle = '#1c0c02';
    circle(c, 43, 0, 13);
    c.fill();
    c.strokeStyle = '#1c0c02';
    c.lineWidth = 3;
    for (const k of [-1, 1]) {
      c.beginPath();
      c.moveTo(50, k * 6);
      c.quadraticCurveTo(64, k * 10, 70, k * 20);
      c.stroke();
    }
    c.restore();
  };
  bee(806, 396, 1.25, -0.5);
  if (live) {
    bee(985, 300, 0.85, 2.5);
    bee(640, 500, 0.8, 0.5);
    bee(1010, 500, 0.7, -2.2);
  }
}

/** A dark cone, a fountain of fire, and two rivers of it coming down. */
function volcano(c: Ctx, live: number) {
  fill(c, 0, HZ + 40, [[0, '#14030c'], [0.45, '#4a0718'], [0.85, '#a8122a'], [1, '#d8303a']]);
  const [X, T] = [800, 336];
  haze(c, X, T, 620, 360, '#ff1f4a', 0.42 + 0.2 * live);
  const r = prng(17);
  for (let i = 0; i < 26; i++) {
    const u = i / 26;
    haze(c, X + 40 + u * 190 + (r() - 0.5) * 120 * u, T - 60 - u * 300, 60 + u * 130, 40 + u * 60, '#a01838', 0.16);
  }
  fill(c, HZ + 30, 900, [[0, '#3a0714'], [0.2, '#1e040c'], [0.6, '#0e0307'], [1, '#080204']]);
  const side = (k: number) => {
    const p: number[][] = [];
    for (let i = 0; i <= 30; i++) {
      const u = i / 30;
      p.push([X + k * (34 + 400 * u ** 1.75), T + (HZ + 46 - T) * u + Math.sin(i * 2.7 + k) * 2.4]);
    }
    return p;
  };
  const g = c.createLinearGradient(0, T, 0, HZ + 50);
  g.addColorStop(0, '#4a0a16');
  g.addColorStop(0.4, '#24050e');
  g.addColorStop(1, '#140309');
  c.fillStyle = g;
  poly(c, [...side(-1).reverse(), ...side(1)]);
  c.fill();
  const river = (k: number, w: number, reach: number) => {
    for (const [m, col] of [[3.2, 'rgba(255,40,30,0.3)'], [1.6, '#ff3a1c'], [0.7, '#ffc46a']] as const) {
      c.strokeStyle = col;
      c.lineWidth = w * m;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(X + k * 8, T + 4);
      for (let i = 1; i <= 24; i++) {
        const u = (i / 24) * reach;
        c.lineTo(X + k * (8 + 150 * u ** 1.5) + Math.sin(u * 13 + k) * 9 * u, T + 4 + (HZ + 40 - T) * u);
      }
      c.stroke();
    }
  };
  river(-1, 5, 0.8);
  river(0.45, 6, 1);
  if (live) river(1.7, 5, 0.92);
  const n = 90 + 170 * live;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * (0.9 + 0.5 * live);
    const v = (150 + r() * 150) * (1 + 0.35 * live);
    const u = r() * 1.35;
    const x = X + Math.cos(a) * v * u;
    const y = T + Math.sin(a) * v * u + 110 * u * u;
    if (y > T + 60) continue;
    glow(c, x, y, 12 + 14 * (1 - u / 1.5), '#ff4a24', 0.8);
    c.fillStyle = u < 0.5 ? '#fff0c8' : '#ffab5a';
    circle(c, x, y, lerp(3.2, 1.1, u / 1.35));
    c.fill();
  }
  glow(c, X, T - 12, 260 + 90 * live, '#ff5a2a', 1);
  glow(c, X, T - 24, 110, '#ffe2a0', 1);
}

const painters = { sea, aurora, honey, volcano };
const made = new Map<string, HTMLCanvasElement>();
/** A whole scene, 1600×900 at two pixels a unit. `live`: 0 in its gentle loop, 1 under the pointer. */
export function scene(name: SceneName, live = 0): HTMLCanvasElement {
  if (name === 'cattle' || name === 'chip') return before(name, 2, live);
  const key = `${name}${live}`;
  let cv = made.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = 3200;
    cv.height = 1800;
    const c = cv.getContext('2d')!;
    c.scale(2, 2);
    painters[name](c, live);
    made.set(key, cv);
  }
  return cv;
}

export function sheet(host: HTMLElement) {
  const cv = document.createElement('canvas');
  cv.width = 3200;
  cv.height = 1800;
  cv.style.cssText = 'width:1600px;height:900px';
  host.appendChild(cv);
  const c = cv.getContext('2d')!;
  ALL.slice(2).forEach((n, i) => [0, 1].forEach((l) => c.drawImage(scene(n, l), (i % 2) * 1600 + l * 800, Math.floor(i / 2) * 900, 790, 444)));
}
