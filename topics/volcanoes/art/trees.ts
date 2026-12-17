/** Conifers against the light: a near ridge of them, drawn once and kept. */
import { cached, offscreen, prng, type Ctx } from '../../../src/engine/draw';

function fir(g: Ctx, x: number, base: number, h: number, r: () => number) {
  const w = h * (0.15 + r() * 0.05);
  g.beginPath();
  g.moveTo(x, base - h);
  const n = 9 + Math.floor(h / 14);
  const side = (s: number) => {
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      const y = base - h + h * u;
      const out = w * Math.pow(u, 0.9) * (0.72 + r() * 0.5);
      g.lineTo(x + s * out, y + h * 0.018);
      g.lineTo(x + s * out * 0.42, y - h * 0.012);
    }
  };
  side(1);
  g.lineTo(x, base);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(x, base - h);
  side(-1);
  g.lineTo(x, base);
  g.closePath();
  g.fill();
}

export interface Ridge {
  key: string;
  /** The ridge line, in stage units. */
  line: (x: number) => number;
  size: number;
  gap: number;
  color: string;
  seed: number;
  /** How far the picture may slide sideways: the ridge is drawn this much wider on each side. */
  over?: number;
}

/** A ridge of firs, filled solid below. `dx`, `dy` slide it (a camera move). */
export function ridge(c: Ctx, o: Ridge, dx = 0, dy = 0) {
  const over = o.over ?? 80;
  const k = 1.5;
  const cv = cached(`vol-ridge-${o.key}`, () => {
    const [made, g] = offscreen((1600 + over * 2) * k, 900 * k);
    g.scale(k, k);
    g.translate(over, 0);
    g.fillStyle = o.color;
    g.beginPath();
    g.moveTo(-over, 900);
    for (let x = -over; x <= 1600 + over; x += 8) g.lineTo(x, o.line(x));
    g.lineTo(1600 + over, 900);
    g.fill();
    const r = prng(o.seed);
    for (let x = -over; x < 1600 + over; x += o.gap * (0.5 + r())) fir(g, x, o.line(x) + o.size * 0.2, o.size * (0.5 + r() * r() * 0.9), r);
    return made;
  });
  c.drawImage(cv, -over + dx, dy, 1600 + over * 2, 900);
}
