/**
 * volcanoes: a floor of buckets. One of them holds magma; the rest are what its gas would fill
 * if it all came out at once. Every bucket has a place on the floor, and the floor fills
 * outward from the first, wave after wave.
 */
import { cached, clamp, lerp, offscreen, prng, rgba, type Ctx } from '../../../src/engine/draw';
import { C, light } from '../look';

/** How the floor is looked at. */
export interface View {
  /** Where the first bucket stands on the stage, and the distance between buckets in the nearest row. */
  x: number;
  y: number;
  u: number;
  /** How far up the stage the farthest row is. */
  depth: number;
}
export const mixView = (a: View, b: View, k: number): View => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), u: lerp(a.u, b.u, k), depth: lerp(a.depth, b.depth, k) });

const COLS = 40, ROWS = 25, FAR = 0.6;
/** The most buckets the floor holds. */
export const MOST = COLS * ROWS;

interface Place {
  col: number;
  row: number;
  /** Its turn: 0 is the bucket of magma, then outward from it. */
  turn: number;
  seed: number;
}
const places = (() => {
  const r = prng(5);
  const all: (Place & { d: number })[] = [];
  for (let row = 0; row < ROWS; row++)
    for (let col = -COLS / 2; col < COLS / 2; col++) all.push({ col, row, turn: 0, seed: r(), d: col === 0 && row === 0 ? -1 : row * 100 + Math.abs(col + 0.25) });
  [...all].sort((a, b) => a.d - b.d).forEach((p, i) => (p.turn = i));
  // (drawn from the back row forward)
  return all.sort((a, b) => b.row - a.row || a.col - b.col);
})();

const SW = 150, SH = 200, RIM = 0.34;
/** A wisp of steam: a soft pale breath. */
const wisp = () =>
  cached('vol-wisp', () => {
    const [cv, g] = offscreen(64, 64);
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(236,243,255,0.9)');
    rg.addColorStop(0.5, 'rgba(214,227,246,0.34)');
    rg.addColorStop(1, 'rgba(200,216,240,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
    return cv;
  });

/** A pail, drawn once: empty, full of steam, or full of magma. */
function pail(kind: 'empty' | 'steam' | 'magma') {
  return cached('vol-pail-' + kind, () => {
    const [cv, g] = offscreen(SW, SH);
    const w = SW * 0.46, top = 78, bot = SH - 22, ry = w * RIM;
    const cx = SW / 2;
    // the handle, standing
    g.beginPath();
    g.ellipse(cx, top, w * 0.98, w * 0.92, 0, Math.PI, 0);
    g.strokeStyle = '#8ea6c6';
    g.lineWidth = 3;
    g.stroke();
    // the body
    const body = g.createLinearGradient(cx - w, 0, cx + w, 0);
    body.addColorStop(0, '#6b83a6');
    body.addColorStop(0.2, '#b4c7e0');
    body.addColorStop(0.5, '#5f7699');
    body.addColorStop(1, '#1c2a44');
    g.beginPath();
    g.moveTo(cx - w, top);
    g.lineTo(cx - w * 0.74, bot);
    g.ellipse(cx, bot, w * 0.74, ry * 0.74, 0, Math.PI, 0, true);
    g.lineTo(cx + w, top);
    g.closePath();
    g.fillStyle = body;
    g.fill();
    if (kind === 'magma') {
      // (its heat shows through the metal)
      const heat = g.createLinearGradient(0, top, 0, bot);
      heat.addColorStop(0, rgba(C.fire, 0.5));
      heat.addColorStop(1, rgba(C.ember, 0.12));
      g.fillStyle = heat;
      g.fill();
    }
    // two hoops
    g.strokeStyle = rgba('#0a1428', 0.35);
    g.lineWidth = 2;
    for (const k of [0.3, 0.72]) {
      g.beginPath();
      g.ellipse(cx, lerp(top, bot, k), w * lerp(1, 0.74, k), ry * lerp(1, 0.74, k), 0, 0, Math.PI);
      g.stroke();
    }
    // the mouth
    g.beginPath();
    g.ellipse(cx, top, w, ry, 0, 0, Math.PI * 2);
    g.fillStyle = '#c9d8ec';
    g.fill();
    g.beginPath();
    g.ellipse(cx, top + 1, w * 0.9, ry * 0.86, 0, 0, Math.PI * 2);
    if (kind === 'empty') g.fillStyle = '#0a1322';
    else {
      const fill = g.createRadialGradient(cx - w * 0.2, top - 2, 2, cx, top, w);
      if (kind === 'steam') {
        fill.addColorStop(0, '#ffffff');
        fill.addColorStop(1, '#b9cce6');
      } else {
        fill.addColorStop(0, '#fff0c2');
        fill.addColorStop(0.45, '#ffab4a');
        fill.addColorStop(1, '#e8641c');
      }
      g.fillStyle = fill;
    }
    g.fill();
    return cv;
  });
}

export interface Floor {
  view: View;
  /** How many buckets stand on it (the first is the magma). */
  count: number;
  /** How far the steam has come: 0 none, 1 every bucket full of it. */
  steam: number;
  life: number;
  alpha?: number;
}

/** The floor and everything standing on it. */
export function buckets(c: Ctx, o: Floor) {
  const v = o.view;
  const alpha = o.alpha ?? 1;
  const a = 1 / FAR - 1;
  // the floor: dark, with a pool of cold light on it, and the magma's own
  const far = v.y - v.depth;
  const from = far - v.u * 2.2, to = v.y + v.u * 2.5;
  const fl = c.createLinearGradient(0, from, 0, to);
  fl.addColorStop(0, rgba('#0e1c36', 0));
  fl.addColorStop(Math.min(0.6, (v.u * 3.2) / (to - from)), rgba('#12233f', 0.9 * alpha));
  fl.addColorStop(1, rgba('#0b1830', 0.95 * alpha));
  c.fillStyle = fl;
  c.fillRect(0, from, 1600, 900 - from);
  light(c, v.x, v.y - v.depth * 0.35, Math.max(520, v.u * 9), '#5a82c4', 0.2 * alpha);
  light(c, v.x, v.y + v.u * 0.1, v.u * 2.6, C.ember, 0.3 * alpha);
  const empty = pail('empty'), steam = pail('steam'), hot = pail('magma');
  const most = Math.max(o.count, 1);
  c.save();
  for (const p of places) {
    const here = p.turn === 0 ? 1 : clamp(o.count - p.turn);
    if (here <= 0.01) continue;
    const s = 1 / (1 + (a * p.row) / (ROWS - 1));
    const x = v.x + p.col * v.u * s;
    const y = v.y - (v.depth * (1 - s)) / (1 - FAR);
    if (x < -80 || x > 1680 || y < -60 || y > 1000) continue;
    const pop = 1 - (1 - here) * (1 - here);
    const w = v.u * 0.78 * s * (0.7 + 0.3 * pop), h = (w * SH) / SW;
    // its shadow
    c.globalAlpha = alpha * here * 0.5;
    c.fillStyle = '#030712';
    c.beginPath();
    c.ellipse(x + w * 0.1, y - h * 0.11 + w * 0.06, w * 0.42, w * 0.13, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = alpha * here;
    const dx = x - w / 2, dy = y - h * 0.94;
    if (p.turn === 0) c.drawImage(hot, dx, dy, w, h);
    else {
      const full = clamp((o.steam * 1.4 - (0.4 * p.turn) / most) / 0.25);
      if (full < 1) c.drawImage(empty, dx, dy, w, h);
      if (full > 0.01) {
        c.globalAlpha = alpha * here * full;
        c.drawImage(steam, dx, dy, w, h);
        // and a wisp of it going up
        const cyc = (o.life * (0.16 + 0.08 * p.seed) + p.seed * 7.13) % 1;
        const r = w * (0.3 + 0.55 * cyc);
        c.globalAlpha = alpha * full * 0.55 * Math.min(1, cyc * 6) * (1 - cyc);
        c.drawImage(wisp(), x + Math.sin(p.seed * 40 + o.life * 0.7) * w * 0.14 - r, y - h * (0.62 + 1.2 * cyc) - r * 1.3, r * 2, r * 2.6);
      }
    }
  }
  c.restore();
  // the magma's light on what stands near it
  const first = v.u * 0.78;
  light(c, v.x, v.y - first * 0.86, first * 1.5, C.fire, 0.34 * alpha * (0.9 + 0.1 * Math.sin(o.life * 1.3)));
  light(c, v.x, v.y - first * 0.9, first * 0.5, C.hot, 0.3 * alpha);
}
