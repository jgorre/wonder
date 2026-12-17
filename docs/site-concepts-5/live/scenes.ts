/**
 * The six scenes of round five's wall, alive. Each is a pure function of its own clock `t` (seconds) and of how
 * awake it is, `v`: 0 in its gentle loop, 1 under the pointer, and anything between while it wakes.
 * At t = 0, v = 0 each looks like its still. The cattle drive is the film's own shot 1.1, walking on for ever;
 * the other five are round two's and three's placeholders, set moving.
 *
 * What never moves is painted once into a layer; only what moves is painted every frame.
 */
import { TAU, circle, clamp, ease, lerp, poly, prng, rgba, type Ctx } from '../../../src/engine/draw';
import { paint11 } from '../../../topics/cattle-drive/scenes/ch1/s11';
import { HZ, type SceneName } from '../../site-concepts-3/kit/scenes';

export { HZ };
/** The part of the 1600×900 scene that is painted: all that a small card or its light ever shows. */
export interface View { x: number; y: number; w: number; h: number }
const PART: View = { x: 200, y: 70, w: 1200, h: 620 };
const WHOLE: View = { x: 0, y: 0, w: 1600, h: 900 };

const smooth = (u: number) => u * u * (3 - 2 * u);
const mod = (a: number, n: number) => ((a % n) + n) % n;

// ---- soft lights: house.ts's glow and haze, on sprites of their own (the herd keeps the engine's cache busy) ----
const sprites = new Map<string, HTMLCanvasElement>();
function sprite(key: string, w: number, h: number, draw: (g: Ctx) => void) {
  let cv = sprites.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    [cv.width, cv.height] = [w, h];
    draw(cv.getContext('2d')!);
    sprites.set(key, cv);
  }
  return cv;
}
const radial = (g: Ctx, stops: [number, string][]) => {
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [u, col] of stops) grad.addColorStop(u, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
};
function add(c: Ctx, cv: HTMLCanvasElement, x: number, y: number, rx: number, ry: number, a: number) {
  if (a <= 0.003) return;
  const [was, op] = [c.globalAlpha, c.globalCompositeOperation];
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = was * clamp(a);
  c.drawImage(cv, x - rx, y - ry, rx * 2, ry * 2);
  c.globalAlpha = was;
  c.globalCompositeOperation = op;
}
const GLOW = [[0, 1], [0.06, 0.82], [0.14, 0.52], [0.26, 0.28], [0.42, 0.13], [0.6, 0.05], [0.8, 0.014], [1, 0]];
const glow = (c: Ctx, x: number, y: number, r: number, col: string, a = 1) =>
  add(c, sprite('g' + col, 256, 256, (g) => radial(g, GLOW.map(([u, q]) => [u, rgba(col, q)]))), x, y, r, r, a);
const haze = (c: Ctx, x: number, y: number, rx: number, ry: number, col: string, a = 1) =>
  add(c, sprite('h' + col, 256, 256, (g) => radial(g, Array.from({ length: 13 }, (_, i) => [i / 12, rgba(col, (1 - (i / 12) ** 2) ** 2)]))), x, y, rx, ry, a);

function fill(c: Ctx, y0: number, y1: number, stops: [number, string][]) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [u, col] of stops) g.addColorStop(u, col);
  c.fillStyle = g;
  c.fillRect(0, y0, 1600, y1 - y0);
}

/** Makes the layers of one scene at one size. `put` lays one into the picture. */
type Layer = (draw: (g: Ctx) => void) => HTMLCanvasElement;
/** Paints a moment, and says how much more (or less) light than usual the scene gives at it: its own slow rhythm, for the wall. */
type Paint = (c: Ctx, t: number, v: number) => number;
const put = (c: Ctx, cv: HTMLCanvasElement) => c.drawImage(cv, PART.x, PART.y, PART.w, PART.h);

// ------------------------------------------------------------------ the herd

const MOTES = (() => {
  const r = prng(61);
  return Array.from({ length: 60 }, () => [r() * 1700, r() * 420, r(), r()]);
})();
function cattle(k: number): Paint {
  return (c, t, v) => {
    // (the film's camera leans in over the shot; here it holds where the still has it, and only walks)
    paint11(c, { t: 5, duration: 20, life: 5 + t, film: 5 + t, k, scale: 1, reduced: false, live: false });
    c.setTransform(k, 0, 0, k, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    // dust thickening and thinning in front of the sun; under the pointer, the sun comes through it
    haze(c, 1010 + 60 * Math.sin(t * 0.19), 470, 620, 260, '#ff8a40', 0.07 * (0.5 - 0.5 * Math.cos(t * 0.42)) + 0.12 * v);
    glow(c, 1030, 480, 620, '#ffb060', 0.3 * v);
    if (v > 0.01)
      for (const [x0, y0, q, w] of MOTES) {
        const x = mod(x0 - t * (14 + q * 26), 1700) - 50;
        const y = 640 - mod(y0 + t * (6 + w * 12), 420);
        const a = Math.sin((Math.PI * (640 - y)) / 420) * v * (0.35 + 0.5 * q);
        glow(c, x, y + 6 * Math.sin(t * 0.6 + w * 9), 5 + q * 9, '#ffcf94', a);
      }
    return -0.13 * Math.cos(t * 0.42);
  };
}

// ------------------------------------------------------------------ the chip

/** A wafer stepping under a beam that stands still: one die drawn, a small slide, the next. After seven it glides back. */
function chip(layer: Layer): Paint {
  const back = layer((c) => {
    fill(c, 0, HZ, [[0, '#070420'], [0.45, '#160d4e'], [1, '#3a27a6']]);
    fill(c, HZ, 900, [[0, '#1c1262'], [0.3, '#0d0834'], [0.62, '#060318'], [1, '#05020f']]);
    haze(c, 800, HZ - 30, 760, 300, '#5a3cff', 0.5);
  });
  const [X, Y, RX, RY, py, n] = [800, HZ + 34, 330, 74, 214, 11];
  const plate = layer((c) => {
    poly(c, [[X - 74, py - 13], [X + 74, py - 13], [X + 92, py + 13], [X - 92, py + 13]]);
    c.fillStyle = '#1b1157';
    c.fill();
    c.strokeStyle = 'rgba(206,196,255,0.85)';
    c.lineWidth = 1.6;
    c.stroke();
    c.fillStyle = 'rgba(224,216,255,0.9)';
    for (let i = -5; i <= 5; i++) for (let j = 0; j < 3; j++) if ((i * 7 + j * 5 + 70) % 3 !== 0) c.fillRect(X + i * (11.5 + j * 1.3) - 4, py - 8.5 + j * 6.4, 8, 3.4);
  });
  const r = prng(4);
  const sparks = Array.from({ length: 54 }, () => [-Math.PI * (0.06 + r() * 0.88), r(), 7 + r() * 12, 0.8 + r() * 1.5]);
  const [STEP, MOVE, BACK] = [2.6, 1.1, 3.4];
  const LOOP = STEP * 7 + BACK;
  return (c, t, v) => {
    const T = mod(t + STEP * 3 + MOVE, LOOP);
    const homing = T >= STEP * 7;
    const s = Math.min(6, Math.floor(T / STEP));
    const f = T - s * STEP;
    const gone = T - STEP * 7;
    // which die is under the beam, how bright the beam is, and how much of the row is still drawn
    const at = homing ? lerp(3, -3, ease.sine(clamp(gone / BACK))) : lerp(s ? s - 4 : -3, s - 3, ease.sine(clamp(f / MOVE)));
    const b = homing ? 1 - 0.42 * smooth(clamp(gone / 0.9)) * smooth(clamp((BACK - gone) / 0.9)) : s ? 1 - 0.2 * Math.sin(Math.PI * clamp(f / MOVE)) ** 2 : 1;
    const row = homing ? 1 - smooth(clamp(gone / (BACK * 0.8))) : 1;
    const W = X - (at * RX) / n;

    put(c, back);
    c.save();
    c.beginPath();
    c.ellipse(W, Y + 5, RX, RY, 0, 0, TAU);
    c.fillStyle = '#0a0628';
    c.fill();
    c.beginPath();
    c.ellipse(W, Y, RX, RY, 0, 0, TAU);
    const g = c.createLinearGradient(X - RX, Y, X + RX, Y);
    for (const [u, col] of [[0, '#2a1c86'], [0.3, '#4d55d8'], [0.5, '#a58cff'], [0.7, '#4f49cc'], [1, '#251878']] as const) g.addColorStop(u, col);
    c.fillStyle = g;
    c.fill();
    c.clip();
    for (const done of [false, true]) {
      c.fillStyle = done ? '#d6ceff' : '#0c0632';
      for (let j = -n; j <= n; j++)
        for (let i = -n; i <= n; i++) {
          if ((i * i + j * j) / (n * n) > 0.86) continue;
          let q = j < 0 || (j === 0 && i < -3) ? 1 : 0;
          if (j === 0 && Math.abs(i) <= 3) q = homing ? row : i < s - 3 ? 1 : i === s - 3 ? smooth(clamp((f - MOVE) / (STEP - MOVE))) * 0.9 : 0;
          const x = W + (i / n) * RX;
          const d = Math.hypot((x - X) / RX, j / n);
          const near = clamp(1 - d * 1.3);
          const a = done ? q * (0.3 + near * 0.55 + v * Math.max(0, 1 - d * 1.6) * 0.3) : (1 - q) * (0.42 - near * 0.2);
          if (a <= 0.003) continue;
          c.globalAlpha = Math.min(1, a);
          c.fillRect(x - (RX / n) * 0.42, Y + (j / n) * RY - (RY / n) * 0.4, (RX / n) * 0.84, (RY / n) * 0.8);
        }
    }
    c.restore();
    c.strokeStyle = 'rgba(200,190,255,0.7)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(W, Y, RX, RY, 0, 0.05, Math.PI - 0.05);
    c.stroke();
    c.globalCompositeOperation = 'lighter';
    for (const [y0, y1, w0, w1, a] of [[0, py, 62, 54, 0.5], [py, Y, 50, 11, 0.9 * b]])
      for (const [m, q] of [[1, 0.3], [0.62, 0.45], [0.26, 0.9]]) {
        c.fillStyle = `rgba(150,124,255,${a * q})`;
        poly(c, [[X - w0 * m, y0], [X + w0 * m, y0], [X + w1 * m, y1], [X - w1 * m, y1]]);
        c.fill();
      }
    c.globalCompositeOperation = 'source-over';
    put(c, plate);
    haze(c, X, Y, 520, 150, '#7a5cff', 0.6 * v * b);
    if (v > 0.01)
      for (const [a, u0, size, dot] of sparks) {
        const u = (u0 + t * 0.32) % 1;
        const d = 24 + u * 246;
        const [x, y] = [X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.62 + u * u * 40];
        const q = (1 - u) * smooth(clamp(u * 8)) * v * b;
        glow(c, x, y, size, '#b9a8ff', q);
        c.fillStyle = `rgba(255,255,255,${q})`;
        circle(c, x, y, dot);
        c.fill();
      }
    glow(c, X, Y, 260 + 40 * v, '#7a5cff', 0.75 * b);
    glow(c, X, Y, 90, '#cfc4ff', b);
    add(c, sprite('streak', 256, 256, (q) => radial(q, GLOW.map(([u, w]) => [u, rgba('#e8e2ff', w)]))), X, Y, 330, 5, 0.8 * b);
    c.fillStyle = '#fff';
    c.beginPath();
    c.ellipse(X, Y, 10, 5, 0, 0, TAU);
    c.fill();
    return (b - 0.94) * 0.35;
  };
}

// ------------------------------------------------------------------ the jellyfish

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

function sea(layer: Layer): Paint {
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

function aurora(layer: Layer): Paint {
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
    for (let x = PART.x; x <= PART.x + PART.w; x += 3) {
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

// ------------------------------------------------------------------ the honeycomb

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

function honey(layer: Layer): Paint {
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
    const k = tmp.width / PART.w;
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'copy';
    m.drawImage(lit, 0, 0);
    m.globalCompositeOperation = 'destination-in';
    m.drawImage(mask, (x - w * 1.35 - PART.x) * k, (y - w - PART.y) * k, w * 2.7 * k, w * 2 * k);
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

function volcano(layer: Layer): Paint {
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

// ------------------------------------------------------------------ one scene, on its own canvas

export interface Living {
  cv: HTMLCanvasElement;
  view: View;
  /** Returns how much more light than usual it gives at this moment (0: as usual). */
  paint(t: number, v: number): number;
}
/** A scene at `k` pixels a unit. */
export function living(name: SceneName, k: number): Living {
  const view = name === 'cattle' ? WHOLE : PART;
  const cv = document.createElement('canvas');
  cv.width = Math.round(view.w * k);
  cv.height = Math.round(view.h * k);
  const at = (c: Ctx) => c.setTransform(cv.width / view.w, 0, 0, cv.height / view.h, (-view.x * cv.width) / view.w, (-view.y * cv.height) / view.h);
  const layer: Layer = (draw) => {
    const l = document.createElement('canvas');
    [l.width, l.height] = [cv.width, cv.height];
    const g = l.getContext('2d')!;
    at(g);
    draw(g);
    return l;
  };
  const c = cv.getContext('2d')!;
  const paint = name === 'cattle' ? cattle(k) : { chip, sea, aurora, honey, volcano }[name](layer);
  return {
    cv,
    view,
    paint(t, v) {
      at(c);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      return paint(c, t, v);
    },
  };
}
