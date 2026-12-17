/**
 * The chip topic's card on the Question Wall (src/home). Only this: the film itself knows nothing of it.
 * The scene is a stand-in until the topic's own first shot is produced, so the card dissolves into the film's dark.
 */
import type { Easel, Paint, Tile } from '../../src/home/tile';
import { add, fill, glow, GLOW, haze, HZ, mod, radial, smooth, sprite } from '../../src/home/paint';
import { TAU, circle, clamp, ease, lerp, poly, prng, rgba } from '../../src/engine/draw';

/** A wafer stepping under a beam that stands still: one die drawn, a small slide, the next. After seven it glides back. */
function chip({ layer, put }: Easel): Paint {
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

export const tile: Tile = {
  face: '#080516',
  lit: '#b09dff',
  ring: '#6a4cff',
  small: { lines: 'How are\nAI chips\nmade?', s: 0.36, hy: 158 },
  scene: chip,
};
