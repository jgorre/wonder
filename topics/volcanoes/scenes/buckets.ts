/**
 * volcanoes: buckets. One bucket of magma, and the buckets of gas it would fill: a symbol
 * drawn once large (3.6) and then many times small (3.7, 3.8). The first bucket is the
 * magma's, and warm; the rest are steam, in the night's cold light.
 */
import { clamp, hexMix, lerp, rgba, type Ctx } from '../../../src/engine/draw';
import { glow, haze } from '../../../src/engine/house-kit';
import { COLD, V } from '../look';

/** One bucket's outline about the middle of its mouth-to-base box: `w` wide at the mouth, `h` tall. */
function pail(c: Ctx, x: number, y: number, w: number, h: number) {
  c.moveTo(x - w / 2, y - h / 2);
  c.lineTo(x + w / 2, y - h / 2);
  c.lineTo(x + w * 0.36, y + h / 2);
  c.lineTo(x - w * 0.36, y + h / 2);
  c.closePath();
}

/** The one bucket, large: cold metal, full of magma. `s` is its height. */
export function bucket(c: Ctx, x: number, y: number, s: number, a = 1, clock = 0, px = 1) {
  if (a <= 0.003) return;
  const w = s * 0.96;
  const breath = 0.94 + 0.06 * Math.sin(clock * 1.1);
  c.save();
  c.globalAlpha *= clamp(a);
  glow(c, x, y, s * 2.3, V.halo, 0.4 * breath);
  // the magma in it
  c.save();
  c.beginPath();
  pail(c, x, y, w, s);
  c.clip();
  const g = c.createLinearGradient(0, y - s / 2, 0, y + s / 2);
  g.addColorStop(0, V.pale);
  g.addColorStop(0.5, V.halo);
  g.addColorStop(1, '#D8471A');
  c.fillStyle = g;
  c.fillRect(x - w, y - s * 0.36, w * 2, s);
  haze(c, x, y + s * 0.02, w * 0.36, s * 0.3, V.hot, 0.75 * breath);
  c.fillStyle = rgba(V.hot, 0.8);
  c.fillRect(x - w, y - s * 0.36, w * 2, Math.max(1.5 / px, s * 0.012));
  c.restore();
  // the bucket itself
  c.strokeStyle = rgba(COLD.snow, 0.9);
  c.lineWidth = Math.max(1.3 / px, s * 0.014);
  c.lineJoin = 'round';
  c.beginPath();
  pail(c, x, y, w, s);
  c.stroke();
  // its handle
  c.strokeStyle = rgba(COLD.pale, 0.6);
  c.beginPath();
  c.ellipse(x, y - s / 2, w * 0.47, s * 0.3, 0, Math.PI, Math.PI * 2);
  c.stroke();
  c.restore();
}

export interface Field {
  /** The middle of each bucket, in the order they fill. */
  at: [number, number][];
  /** A bucket's width and height. */
  w: number;
  h: number;
}

/** A field of buckets: `cols` by `rows`, filled row by row from the top left; or column by column from the bottom left. */
export function field(x0: number, y0: number, cols: number, rows: number, cell: [number, number], by: 'rows' | 'columns', count = cols * rows): Field {
  const at: [number, number][] = [];
  if (by === 'rows') {
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) at.push([x0 + (k + 0.5) * cell[0], y0 + (r + 0.5) * cell[1]]);
  } else {
    for (let k = 0; k < cols; k++) for (let r = rows - 1; r >= 0; r--) at.push([x0 + (k + 0.5) * cell[0], y0 + (r + 0.5) * cell[1]]);
  }
  return { at: at.slice(0, count), w: cell[0] * 0.66, h: cell[1] * 0.66 };
}

/**
 * Draw a field with its first `lit` buckets full (`lit` may be a fraction: the last one comes up
 * softly). `places` is how visible the empty ones are; `first` whether the first is the magma's.
 */
export function buckets(c: Ctx, F: Field, lit: number, o: { a?: number; places?: number; first?: number } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.003) return;
  const n = Math.min(F.at.length, Math.floor(lit));
  c.save();
  c.globalAlpha *= clamp(a);
  // the empty places
  if ((o.places ?? 0) > 0.003 && n < F.at.length) {
    c.fillStyle = rgba(hexMix(V.body, V.mid, 0.8), 0.85 * (o.places ?? 0));
    c.beginPath();
    for (let i = Math.max(n, 0); i < F.at.length; i++) pail(c, F.at[i][0], F.at[i][1], F.w, F.h);
    c.fill();
  }
  // the full ones: steam, cold and pale
  if (n > 1) {
    c.fillStyle = rgba(COLD.pale, 0.92);
    c.beginPath();
    for (let i = 1; i < n; i++) pail(c, F.at[i][0], F.at[i][1], F.w, F.h);
    c.fill();
    // the light each catches along its mouth
    c.fillStyle = rgba('#FFFFFF', 0.75);
    const lip = Math.max(1, F.h * 0.12);
    for (let i = 1; i < n; i++) c.fillRect(F.at[i][0] - F.w / 2, F.at[i][1] - F.h / 2, F.w, lip);
  }
  // the one arriving
  const part = lit - Math.floor(lit);
  if (n >= 1 && n < F.at.length && part > 0.003) {
    c.fillStyle = rgba(COLD.pale, 0.92 * part);
    c.beginPath();
    pail(c, F.at[n][0], F.at[n][1], F.w, F.h);
    c.fill();
  }
  // the first: the bucket of magma
  const first = o.first ?? 1;
  if (lit > 0 && first > 0.003) {
    const [x, y] = F.at[0];
    glow(c, x, y, F.h * 3.2, V.halo, 0.7 * first);
    const g = c.createLinearGradient(0, y - F.h / 2, 0, y + F.h / 2);
    g.addColorStop(0, rgba(V.hot, first));
    g.addColorStop(0.5, rgba(V.pale, first));
    g.addColorStop(1, rgba(V.halo, first));
    c.fillStyle = g;
    c.beginPath();
    pail(c, x, y, F.w, F.h);
    c.fill();
  }
  c.restore();
}

/** The soft light a field of full buckets stands in: from its first bucket to its `lit`th. */
export function fieldLight(c: Ctx, F: Field, lit: number, a = 1) {
  const n = Math.min(F.at.length, Math.floor(lit));
  if (n < 2 || a <= 0.003) return;
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    x0 = Math.min(x0, F.at[i][0]);
    x1 = Math.max(x1, F.at[i][0]);
    y0 = Math.min(y0, F.at[i][1]);
    y1 = Math.max(y1, F.at[i][1]);
  }
  haze(c, lerp(x0, x1, 0.5), lerp(y0, y1, 0.5), (x1 - x0) / 2 + 130, (y1 - y0) / 2 + 110, COLD.deep, 0.34 * a);
  haze(c, lerp(x0, x1, 0.5), lerp(y0, y1, 0.5), (x1 - x0) / 2 + 60, (y1 - y0) / 2 + 50, COLD.pale, 0.1 * a);
}
