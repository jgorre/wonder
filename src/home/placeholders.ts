/**
 * PLACEHOLDERS: four questions with no film behind them, here so that the wall feels alive. Clicking one says
 * "Coming soon". Everything about them is in this file.
 *
 * To take them all away: delete this file, and the two lines in cards.ts that name it. As real topics arrive,
 * take one out of PLACEHOLDERS and put the topic's slug in its place in cards.ts.
 */
import { TAU, circle, clamp, lerp, poly, prng, type Ctx } from '../engine/draw';
import { fill, glow, haze, HZ, mod, radial, smooth, sprite } from './paint';
import type { Easel, Paint, Tile } from './tile';

// ------------------------------------------------------------------ the deep sea

/** One slow beat of the bell: it closes, and takes longer to open again. */
const beat = (t: number, T = 5) => Math.sin(Math.PI * mod(t / T, 1) ** 0.68) ** 2;

function jelly(c: Ctx, X: number, Y: number, s: number, alpha: number, t: number) {
  if (alpha <= 0.003) return;
  const q = beat(t);
  const late = beat(t - 0.55);
  const wide = 1 - 0.14 * q;
  c.save();
  c.translate(X + 7 * Math.sin(t * 0.23), Y + 9 * Math.sin(t * 0.31) - 13 * late);
  c.rotate(0.12 + 0.035 * Math.sin(t * 0.27));
  c.scale(s, s);
  c.globalAlpha = alpha;
  glow(c, 0, -10, 330, '#1fb4ff', 0.76 + 0.22 * late);
  c.lineCap = 'round';
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 15; i++) {
    const u = i / 14 - 0.5;
    const len = (190 + 120 * Math.sin(i * 2.3) ** 2) * (1 + 0.07 * late);
    c.strokeStyle = `rgba(110,226,255,${0.2 + 0.25 * (i % 2)})`;
    c.lineWidth = 1.6 + (i % 3);
    c.beginPath();
    c.moveTo(u * 170 * wide, 26);
    for (let k = 1; k <= 22; k++) c.lineTo(u * 170 * lerp(wide, 1, k / 22) * (1 - k * 0.012) + Math.sin(k * 0.42 + i * 0.6 - t * 1.05) * k * 0.95, 26 + (len * k) / 22);
    c.stroke();
  }
  for (let i = 0; i < 4; i++) {
    c.strokeStyle = 'rgba(214,244,255,0.34)';
    c.lineWidth = 11 - i;
    c.beginPath();
    c.moveTo((-27 + i * 18) * wide, 20);
    for (let k = 1; k <= 16; k++) c.lineTo((-27 + i * 18) * wide + Math.sin(k * 0.6 + i * 1.7 - t * 1.2) * (3 + k * 0.6), 20 + k * 9.5 * (1 + 0.05 * late));
    c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
  c.save();
  c.scale(wide, 1 + 0.07 * q);
  const g = c.createRadialGradient(0, -8, 6, 0, -20, 128);
  for (const [u, col] of [[0, 'rgba(240,255,255,0.95)'], [0.3, 'rgba(120,232,255,0.8)'], [0.72, 'rgba(26,132,214,0.62)'], [1, 'rgba(150,240,255,0.85)']] as const) g.addColorStop(u, col);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-106, 26);
  c.bezierCurveTo(-122, -66, -62, -116, 0, -116);
  c.bezierCurveTo(62, -116, 122, -66, 106, 26);
  for (let i = 0; i < 6; i++) c.quadraticCurveTo(106 - (i + 0.5) * 35.3, 44 - 8 * q, 106 - (i + 1) * 35.3, 26);
  c.closePath();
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
  c.restore();
  glow(c, 0, -14, 120 + 16 * late, '#d8fbff', 0.74 + 0.24 * late);
  c.restore();
}

function sea({ layer, put }: Easel): Paint {
  const back = layer((c) => {
    fill(c, 0, 900, [[0, '#053a5c'], [0.3, '#042a4c'], [0.62, '#021428'], [1, '#010812']]);
    haze(c, 800, 380, 640, 420, '#0a86b8', 0.44);
  });
  const r = prng(14);
  const lights = Array.from({ length: 200 }, () => [r() * 1600, r() * 820, r(), 0.25 + 0.6 * r()]);
  return (c, t, v) => {
    put(c, back);
    haze(c, 800, 380, 640, 420, '#0a86b8', 0.02 + 0.14 * beat(t - 0.55) + 0.24 * v);
    lights.forEach(([x, y, q, a], i) => {
      const on = i < 70 ? 1 : smooth(clamp(v * 1.7 - ((i - 70) / 130) * 0.7));
      if (on > 0.003) glow(c, x + 9 * Math.sin(t * 0.3 + i), mod(y - t * (4 + q * 9), 820), 5 + q * 16, q > 0.7 ? '#8affea' : '#39c8ff', a * on);
    });
    jelly(c, 1085, 250 + 30 * (1 - v), 0.4, 0.75 * v, t + 1.7);
    jelly(c, 560, 480 + 30 * (1 - v), 0.3, 0.6 * v, t + 3.1);
    jelly(c, 800, 350, 1.12 + 0.05 * v, 1, t);
    return (beat(t - 0.55) - 0.5) * 0.28;
  };
}

// ------------------------------------------------------------------ the northern lights

function aurora({ layer, put, view }: Easel): Paint {
  const r = prng(31);
  const back = layer((c) => {
    fill(c, 0, HZ + 10, [[0, '#03101c'], [0.5, '#052824'], [1, '#0b4a3c']]);
    for (let i = 0; i < 130; i++) {
      c.fillStyle = `rgba(220,255,240,${0.15 + r() * 0.5})`;
      circle(c, r() * 1600, r() * 440, 0.6 + r());
      c.fill();
    }
    haze(c, 800, 400, 900, 260, '#12b277', 0.4);
  });
  const front = layer((c) => {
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
  });
  const ray = sprite('ray', 2, 256, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    for (const [u, col] of [[0, 'rgba(150,50,200,0)'], [0.28, 'rgba(120,70,190,0.28)'], [0.62, 'rgba(24,210,130,0.6)'], [0.9, 'rgba(120,255,176,1)'], [1, 'rgba(90,255,170,0)']] as const) grad.addColorStop(u, col);
    g.fillStyle = grad;
    g.fillRect(0, 0, 2, 256);
  });
  const curtain = (c: Ctx, t: number, y0: number, amp: number, ph: number, tall: number, a: number, w: number) => {
    if (a <= 0.003) return;
    c.globalCompositeOperation = 'lighter';
    for (let x = view.x; x <= view.x + view.w; x += 3) {
      // the hem sways, the rays slide along it, and a slow swell of brightness travels down its length
      const y = y0 + amp * Math.sin(x / 190 + ph + t * 0.16) + amp * 0.5 * Math.sin(x / 83 + ph * 2.1 - t * 0.21) + (x - 800) * w;
      const q = 0.45 + 0.35 * Math.sin(x / 17 + 3 * Math.sin(x / 61 + ph + t * 0.13) + t * 0.22) + 0.2 * Math.sin(x / 7.3 + ph - t * 0.3);
      const h = tall * (0.7 + 0.3 * Math.sin(x / 47 + ph - t * 0.34));
      c.globalAlpha = Math.min(1, a * Math.max(0.12, q) * (0.96 + 0.3 * Math.sin(x / 210 + ph - t * 0.5)));
      c.drawImage(ray, x, y - h, 3.4, h + 22);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  };
  return (c, t, v) => {
    put(c, back);
    const swell = 0.5 + 0.5 * Math.sin(t * 0.37);
    haze(c, 800 + 160 * Math.sin(t * 0.21), 400, 900, 260, '#12b277', 0.04 + 0.14 * swell + 0.16 * v);
    curtain(c, t, 300, 34, 0.4, 250, 0.5, 0.05);
    curtain(c, t, 388, 30, 2.5, 300, 0.85, -0.06);
    curtain(c, t, 210, 42, 4.4, 230, 0.8 * v, 0.09);
    put(c, front);
    haze(c, 800 + 160 * Math.sin(t * 0.21), HZ + 40, 640, 50, '#12b277', 0.06 + 0.12 * swell + 0.16 * v);
    const fire = 0.84 + 0.07 * Math.sin(t * 0.9) + 0.05 * Math.sin(t * 1.43 + 1);
    glow(c, 800, HZ - 12, 90 + 12 * v, '#ffb14a', fire);
    haze(c, 800, HZ + 20, 80, 14, '#ffb14a', fire * 0.9);
    return (swell - 0.5) * 0.3;
  };
}

// ------------------------------------------------------------------ the bees

function bee(c: Ctx, x: number, y: number, s: number, a: number, t: number, alpha = 1) {
  if (alpha <= 0.003) return;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  // wings too quick to see: two soft ghosts of each, trembling a little
  c.fillStyle = 'rgba(255,250,230,0.44)';
  for (const k of [-1, 1])
    for (const g of [-1, 1]) {
      const beatUp = g * (0.09 + 0.03 * Math.sin(t * 7 + g));
      c.beginPath();
      c.ellipse(4, k * 42, 17, 40, -k * 0.45 + beatUp, 0, TAU);
      c.fill();
      c.beginPath();
      c.ellipse(-16, k * 32, 12, 28, k * 0.5 + beatUp, 0, TAU);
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
}

function honey({ layer, put, view }: Easel): Paint {
  const R = 62;
  const r = prng(9);
  const cells: [number, number, number][] = [];
  for (let j = -1; j < 9; j++) for (let i = -1; i < 17; i++) cells.push([i * R * 1.732 + (j % 2 ? R * 0.866 : 0) - 8, j * R * 1.5 + 8, r()]);
  const hex = (c: Ctx, x: number, y: number) => poly(c, Array.from({ length: 6 }, (_, n) => [x + Math.sin((n / 6) * TAU) * R * 0.9, y - Math.cos((n / 6) * TAU) * R * 0.9]));
  const honeyed = (c: Ctx, [x, y, q]: [number, number, number], a: number) => {
    const g = c.createLinearGradient(x, y - R, x, y + R);
    g.addColorStop(0, `rgba(255,${170 + q * 40},50,${Math.min(1, a)})`);
    g.addColorStop(0.6, `rgba(250,${126 + q * 30},8,${Math.min(1, a)})`);
    g.addColorStop(1, `rgba(206,78,0,${Math.min(1, a)})`);
    hex(c, x, y);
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
  };
  // the comb in the dark, the comb fully lit, and between them a light that wanders behind it
  const dark = layer((c) => {
    fill(c, 0, 900, [[0, '#2a1302'], [0.4, '#4a2203'], [0.75, '#1a0b02'], [1, '#0c0501']]);
    for (const q of cells) {
      hex(c, q[0], q[1]);
      c.fillStyle = '#1c0c02';
      c.fill();
      honeyed(c, q, 0.03);
    }
  });
  const lit = layer((c) => {
    for (const q of cells) honeyed(c, q, 0.6 + q[2] * 0.5);
  });
  const mask = sprite('lamp', 256, 256, (g) => radial(g, Array.from({ length: 17 }, (_, i) => [i / 16, `rgba(0,0,0,${i === 16 ? 0 : Math.exp(-(((i / 16) * 2.4) ** 2))})`])));
  const tmp = document.createElement('canvas');
  [tmp.width, tmp.height] = [lit.width, lit.height];
  const m = tmp.getContext('2d')!;
  const shimmer = cells.filter(([x, y, q]) => q > 0.62 && Math.hypot((x - 800) / 1.35, y - 400) < 330);
  return (c, t, v) => {
    const [x, y, w] = [800 + 64 * Math.sin(t * 0.24), 400 + 34 * Math.sin(t * 0.33), (250 + 70 * v + 14 * Math.sin(t * 0.41)) * 2.4];
    const k = tmp.width / view.w;
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'copy';
    m.drawImage(lit, 0, 0);
    m.globalCompositeOperation = 'destination-in';
    m.drawImage(mask, (x - w * 1.35 - view.x) * k, (y - w - view.y) * k, w * 2.7 * k, w * 2 * k);
    put(c, dark);
    put(c, tmp);
    haze(c, x, y, 420 + 130 * v, 330 + 60 * v, '#ff9a14', 0.48 + 0.05 * Math.sin(t * 0.41) + 0.2 * v);
    shimmer.forEach(([sx, sy, q], i) => haze(c, sx, sy, 66, 66, '#ffb52e', (0.2 + 0.16 * v) * Math.max(0, Math.sin(t * (0.3 + q * 0.25) + i * 2.4)) ** 2));
    fill(c, 600, 900, [[0, 'rgba(12,5,1,0)'], [0.45, 'rgba(12,5,1,0.86)'], [1, 'rgba(12,5,1,1)']]);
    bee(c, 806 + 17 * Math.sin(t * 0.52), 396 + 11 * Math.sin(t * 0.83), 1.25, -0.5 + 0.09 * Math.sin(t * 0.45), t);
    const far = (1 - v) * 90;
    bee(c, 985 + far + 30 * Math.sin(t * 0.43), 300 - far * 0.5 + 18 * Math.cos(t * 0.6), 0.85, 2.5 + 0.2 * Math.sin(t * 0.4), t + 1, v);
    bee(c, 640 - far + 26 * Math.cos(t * 0.37), 500 + far * 0.4 + 16 * Math.sin(t * 0.55), 0.8, 0.5 + 0.2 * Math.sin(t * 0.36), t + 2, v);
    bee(c, 1010 + far + 24 * Math.sin(t * 0.5 + 2), 500 + far * 0.5 + 18 * Math.sin(t * 0.39), 0.7, -2.2 + 0.2 * Math.sin(t * 0.5), t + 3, v);
    return 0.12 * Math.sin(t * 0.41);
  };
}

// ------------------------------------------------------------------ the volcano

function volcano({ layer, put }: Easel): Paint {
  const [X, T] = [800, 336];
  const r = prng(17);
  const back = layer((c) => {
    fill(c, 0, HZ + 40, [[0, '#14030c'], [0.45, '#4a0718'], [0.85, '#a8122a'], [1, '#d8303a']]);
    haze(c, X, T, 620, 360, '#ff1f4a', 0.36);
  });
  const smoke = Array.from({ length: 26 }, (_, i) => [i / 26, r() - 0.5]);
  const path = (k: number, u: number): [number, number] => [X + k * (8 + 150 * u ** 1.5) + Math.sin(u * 13 + k) * 9 * u, T + 4 + (HZ + 40 - T) * u];
  const river = (c: Ctx, k: number, w: number, reach: number) => {
    for (const [m, col] of [[3.2, 'rgba(255,40,30,0.3)'], [1.6, '#ff3a1c'], [0.7, '#ffc46a']] as const) {
      c.strokeStyle = col;
      c.lineWidth = w * m;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(X + k * 8, T + 4);
      for (let i = 1; i <= 24; i++) c.lineTo(...path(k, (i / 24) * reach));
      c.stroke();
    }
  };
  const front = layer((c) => {
    fill(c, HZ + 30, 900, [[0, '#3a0714'], [0.2, '#1e040c'], [0.6, '#0e0307'], [1, '#080204']]);
    const side = (k: number) =>
      Array.from({ length: 31 }, (_, i) => {
        const u = i / 30;
        return [X + k * (34 + 400 * u ** 1.75), T + (HZ + 46 - T) * u + Math.sin(i * 2.7 + k) * 2.4];
      });
    const g = c.createLinearGradient(0, T, 0, HZ + 50);
    g.addColorStop(0, '#4a0a16');
    g.addColorStop(0.4, '#24050e');
    g.addColorStop(1, '#140309');
    c.fillStyle = g;
    poly(c, [...side(-1).reverse(), ...side(1)]);
    c.fill();
    river(c, -1, 5, 0.8);
    river(c, 0.45, 6, 1);
  });
  const third = layer((c) => river(c, 1.7, 5, 0.92));
  const fire = Array.from({ length: 260 }, () => [r() - 0.5, 150 + r() * 150, r()]);
  const embers = Array.from({ length: 34 }, () => [r() - 0.5, r(), r(), r()]);
  return (c, t, v) => {
    // it breathes: a little higher, a little lower
    const swell = 0.5 + 0.3 * Math.sin(t * 0.55) + 0.2 * Math.sin(t * 0.87 + 1);
    put(c, back);
    haze(c, X, T, 620, 360, '#ff1f4a', 0.02 + 0.12 * swell + 0.18 * v);
    for (const [u0, q] of smoke) {
      const u = (u0 + t * 0.018) % 1;
      haze(c, X + 40 + u * 190 + q * 120 * u + 10 * Math.sin(t * 0.2 + u0 * 20), T - 60 - u * 300, 60 + u * 130, 40 + u * 60, '#a01838', 0.16 * smooth(clamp(u * 8)) * smooth(clamp((1 - u) * 5)));
    }
    put(c, front);
    if (v > 0.003) {
      c.globalAlpha = v;
      put(c, third);
      c.globalAlpha = 1;
    }
    for (const [k, reach, on] of [[-1, 0.8, 1], [0.45, 1, 1], [1.7, 0.92, v]])
      for (let i = 0; i < 6; i++) {
        const u = (i / 6 + t * 0.035) % 1;
        const [x, y] = path(k, u * reach);
        glow(c, x, y, 22, '#ffb45a', 0.6 * Math.sin(Math.PI * u) * on);
      }
    fire.forEach(([a0, v0, u0], i) => {
      const on = i < 90 ? 1 : smooth(clamp(v * 1.7 - ((i - 90) / 170) * 0.7));
      if (on <= 0.003) return;
      const u = ((u0 + t * 0.15) % 1) * 1.35;
      const a = -Math.PI / 2 + a0 * (0.9 + 0.5 * v);
      const s = v0 * (1 + 0.35 * v) * (0.92 + 0.16 * swell);
      const [x, y] = [X + Math.cos(a) * s * u, T + Math.sin(a) * s * u + 110 * u * u];
      const q = on * smooth(clamp(u * 12)) * smooth(clamp((1.35 - u) * 4));
      glow(c, x, y, 12 + 14 * (1 - u / 1.5), '#ff4a24', 0.8 * q);
      c.globalAlpha = q;
      c.fillStyle = u < 0.5 ? '#fff0c8' : '#ffab5a';
      circle(c, x, y, lerp(3.2, 1.1, u / 1.35));
      c.fill();
      c.globalAlpha = 1;
    });
    for (const [x0, u0, q, w] of embers) {
      const u = (u0 + t * (0.05 + 0.04 * w)) % 1;
      const x = X + x0 * (120 + 620 * u) + 60 * u + 14 * Math.sin(t * 0.7 + w * 12);
      glow(c, x, T + 10 - u * 290, 7 + q * 7, '#ff7a3a', Math.sin(Math.PI * u) * (0.4 + 0.5 * q) * (0.75 + 0.25 * v));
    }
    glow(c, X, T - 12, 240 + 40 * swell + 80 * v, '#ff5a2a', 0.9 + 0.1 * swell);
    glow(c, X, T - 24, 104 + 12 * swell, '#ffe2a0', 1);
    return (swell - 0.5) * 0.3;
  };
}

export const PLACEHOLDERS: Record<string, Tile> = {
  sea: { face: '#030a14', lit: '#7fd6ff', ring: '#1a9cff', small: { lines: 'What lives\nin the\ndeep sea?', s: 0.4, hy: 160 }, scene: sea },
  aurora: { face: '#040d0c', lit: '#7df0b8', ring: '#1ed08a', small: { lines: 'What are\nthe northern\nlights?', s: 0.38, hy: 160 }, scene: aurora },
  honey: { face: '#100803', lit: '#ffc95e', ring: '#ff9a1c', small: { lines: 'How do\nbees make\nhoney?', s: 0.4, hy: 157 }, scene: honey },
  volcano: { face: '#100409', lit: '#ff9488', ring: '#ff2c48', small: { lines: 'Why do\nvolcanoes\nerupt?', s: 0.4, hy: 156 }, scene: volcano },
};
