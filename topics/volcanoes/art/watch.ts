/**
 * volcanoes: someone has to be watching. A mountain at dusk, a little steam at its top, and in
 * front of it, small, one person beside an instrument, looking up.
 */
import { cached, offscreen, prng, rgba, type Ctx } from '../../../src/engine/draw';
import { light, sky } from '../look';
import { column } from './column';
import type { AshTone } from './puffs';

const DUSK = ['#050b1c', '#0e2046', '#2b4b80', '#8ba0c0'];
const WISP: AshTone = { name: 'dusk-wisp', lit: '#93a6c8', mid: '#6d82a8', dark: '#465a80', sun: [-0.7, -0.4] };
const BASE = 474;
const massif = (x: number) =>
  BASE - (200 * Math.exp(-(((x - 690) / 300) ** 2)) * (1 + 0.05 * Math.sin(x * 0.021)) + 82 * Math.exp(-(((x - 990) / 160) ** 2)) + 56 * Math.exp(-(((x - 450) / 150) ** 2)) + 7 * Math.sin(x * 0.017 + 1) + 3 * Math.sin(x * 0.041) + 1.5 * Math.sin(x * 0.097));
const crest = (x: number) => 566 - 30 * Math.exp(-(((x - 1080) / 420) ** 2)) + 7 * Math.sin(x * 0.006 + 2) + 2.5 * Math.sin(x * 0.03);
/** Where the watcher stands. */
export const POST: [number, number] = [1040, crest(1040)];

const still = () =>
  cached('vol-watch', () => {
    const [cv, g] = offscreen(1700, 1100);
    g.translate(50, 30);
    sky(g, DUSK, BASE + 30);
    const r = prng(77);
    for (let i = 0; i < 90; i++) {
      const x = r() * 1700 - 50, y = r() * r() * 330 - 20, a = 0.15 + 0.55 * r();
      g.fillStyle = rgba('#dfe8ff', a * (1 - Math.max(0, y) / 360));
      g.fillRect(x, y, 1.7, 1.7);
    }
    // the mountain: broad, rough, not much to look at
    g.beginPath();
    g.moveTo(-50, 1100);
    for (let x = -50; x <= 1650; x += 6) g.lineTo(x, massif(x));
    g.lineTo(1650, 1100);
    g.closePath();
    const mg = g.createLinearGradient(0, 250, 0, BASE + 40);
    mg.addColorStop(0, '#15274a');
    mg.addColorStop(1, '#2a4370');
    g.fillStyle = mg;
    g.fill();
    // a nearer shoulder of it, darker, and a few gullies: enough to give it some depth
    g.save();
    g.clip();
    g.beginPath();
    g.moveTo(-50, 1100);
    for (let x = -50; x <= 1650; x += 6) g.lineTo(x, BASE - (118 * Math.exp(-(((x - 560) / 250) ** 2)) + 64 * Math.exp(-(((x - 905) / 210) ** 2)) + 6 * Math.sin(x * 0.023 + 2) + 2.5 * Math.sin(x * 0.07)) + 8);
    g.lineTo(1650, 1100);
    g.closePath();
    g.fillStyle = rgba('#0d1c3a', 0.34);
    g.fill();
    g.strokeStyle = rgba('#0c1a36', 0.2);
    g.lineCap = 'round';
    for (const [x0, lean, len, w] of [[612, -70, 120, 5], [668, -18, 90, 3], [742, 44, 150, 6], [806, 96, 110, 4], [548, -120, 80, 3]] as const) {
      const y0 = massif(x0) + 14;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(x0 + lean * 0.25, y0 + len * 0.5, x0 + lean, y0 + len);
      g.stroke();
    }
    g.restore();
    // forest between it and us, darker and darker
    for (const [y0, amp, col, seed] of [[BASE + 16, 9, '#172a4a', 1.7], [BASE + 46, 12, '#0f1d36', 4.2]] as const) {
      g.beginPath();
      g.moveTo(-50, 1100);
      for (let x = -50; x <= 1650; x += 5) g.lineTo(x, y0 + amp * Math.sin(x * 0.004 + seed) + 3.5 * Math.sin(x * 0.045 + seed * 3) + 2.5 * Math.sin(x * 0.11 + seed));
      g.lineTo(1650, 1100);
      g.closePath();
      g.fillStyle = col;
      g.fill();
    }
    // the rise we stand on
    g.beginPath();
    g.moveTo(-50, 1100);
    for (let x = -50; x <= 1650; x += 5) g.lineTo(x, crest(x));
    g.lineTo(1650, 1100);
    g.closePath();
    g.fillStyle = '#060b17';
    g.fill();
    // grass along its edge
    g.strokeStyle = '#060b17';
    g.lineWidth = 1.4;
    for (let x = -50; x <= 1650; x += 3 + r() * 5) {
      g.beginPath();
      g.moveTo(x, crest(x) + 2);
      g.lineTo(x + (r() - 0.4) * 5, crest(x) - 3 - r() * 7);
      g.stroke();
    }
    g.save();
    g.translate(POST[0], POST[1]);
    g.scale(1.3, 1.3);
    g.translate(-POST[0], -POST[1]);
    // the instrument: a tube on three legs, pointed at the mountain
    const [px, py] = POST;
    const ix = px - 58, iy = py - 46;
    g.strokeStyle = '#060b17';
    g.fillStyle = '#060b17';
    g.lineCap = 'round';
    g.lineWidth = 2.6;
    for (const dx of [-17, 2, 15]) {
      g.beginPath();
      g.moveTo(ix, iy);
      g.lineTo(ix + dx, crest(ix + dx) + 3);
      g.stroke();
    }
    g.save();
    g.translate(ix, iy - 6);
    g.rotate(-0.42);
    g.fillRect(-17, -5, 30, 10);
    g.fillRect(-23, -3.2, 8, 6.4);
    g.restore();
    g.fillRect(ix - 5, iy - 3, 10, 5);
    // the watcher: standing, head back
    g.lineWidth = 6.5;
    g.beginPath();
    g.moveTo(px - 4, py + 3);
    g.lineTo(px - 2, py - 26);
    g.moveTo(px + 6, py + 3);
    g.lineTo(px + 2, py - 26);
    g.stroke();
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(px, py - 27);
    g.lineTo(px + 2.5, py - 50);
    g.stroke();
    // an arm, to the instrument
    g.lineWidth = 4.6;
    g.beginPath();
    g.moveTo(px, py - 47);
    g.lineTo(px - 14, py - 38);
    g.lineTo(px - 28, py - 42);
    g.stroke();
    g.beginPath();
    g.arc(px + 3.5, py - 62, 7.2, 0, Math.PI * 2);
    g.fill();
    g.restore();
    return cv;
  });

/** The mountain at dusk and the one who watches it. `t` is the film's clock. */
export function watch(c: Ctx, t: number, steam = 1) {
  c.drawImage(still(), -50, -30);
  column(c, { vent: [704, massif(704) + 3], since: 60 + t, height: 84, climb: 18, width: 2, spread: 0.06, rate: 4, small: 3, large: 15, wind: 44, tone: WISP, seed: 4, alpha: 0.3 * steam });
  // the instrument is on
  const [px, py] = POST;
  light(c, px - 58 * 1.3, py - 48 * 1.3, 10, '#bfe0ff', 0.5 + 0.2 * Math.sin(t * 2.1));
}
