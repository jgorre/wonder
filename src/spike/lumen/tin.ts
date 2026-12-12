/** Lumen 4.5: tin drop, pancake, plasma. Slow motion, then speed it up. */
import { bump, circle, clamp, ease, lerp, prng, rgba, rr, seg, TAU, W, type Ctx } from '../canvas';
import { bloomAt, dropOffsets, flatAt, mainPulseAt, plasmaAt, prePulseAt, ringAges, streamAt, TIN, tinWide, TRAIN } from '../shots';
import type { Painter } from '../types';
import { backdrop, dust, glow, grain, L, label, streak } from './kit';

const FX = 800;
const FY = 318;
const CLOSE = 5.2;
/** The laser comes in from the upper right, so it only meets the stream at the focus. */
const BEAM = (27 * Math.PI) / 180;
const BX = Math.cos(BEAM);
const BY = -Math.sin(BEAM);

/** A drop of liquid tin: a dark mirror ball that shows the room's few lights. */
function drop(c: Ctx, x: number, y: number, r: number, flat: number, lit: number) {
  const rx = r * (1 - 0.7 * flat);
  const ry = r * (1 + 1.75 * flat);
  c.save();
  c.translate(x, y);
  c.rotate(-BEAM * flat); // a pancake turns its face to the laser
  c.scale(rx / r, ry / r);
  const body = c.createRadialGradient(-r * 0.3, -r * 0.42, r * 0.04, 0, 0, r);
  body.addColorStop(0, '#FFFFFF');
  body.addColorStop(0.16, '#C4D2FA');
  body.addColorStop(0.5, '#4A4C9C');
  body.addColorStop(0.86, '#191642');
  body.addColorStop(1, '#0E0C2C');
  c.fillStyle = body;
  circle(c, 0, 0, r);
  c.fill();
  // warm rim from the glowing nozzle (left) and a rose rim from the laser side (right)
  const warm = c.createRadialGradient(r * 0.42, r * 0.1, r * 0.3, r * 0.34, r * 0.08, r * 1.3);
  warm.addColorStop(0.72, rgba(L.amber, 0));
  warm.addColorStop(1, rgba(L.amber, 0.75));
  c.fillStyle = warm;
  circle(c, 0, 0, r);
  c.fill();
  const rim = c.createRadialGradient(-r * 0.4, r * 0.2, r * 0.3, -r * 0.34, r * 0.17, r * 1.3);
  rim.addColorStop(0.74, rgba(L.rose, 0));
  rim.addColorStop(1, rgba(L.rose, 0.3 + 0.7 * lit));
  c.fillStyle = rim;
  circle(c, 0, 0, r);
  c.fill();
  // the bright floor of the room, mirrored low in the ball
  const floor = c.createLinearGradient(0, r * 0.2, 0, r);
  floor.addColorStop(0, rgba('#8E86F0', 0));
  floor.addColorStop(1, rgba('#8E86F0', 0.45));
  c.fillStyle = floor;
  circle(c, 0, 0, r);
  c.fill();
  c.restore();
  glow(c, x - rx * 0.3, y - ry * 0.42, r * 0.8, '#E6EEFF', 0.6);
  glow(c, x, y, r * 2.8, L.blue, 0.1);
}

/** A laser beam from the right edge to (x, y): a white-hot core in a rose sheath. */
function beam(c: Ctx, x: number, y: number, width: number, a: number) {
  if (a <= 0.01) return;
  c.save();
  c.translate(x, y);
  c.rotate(-BEAM);
  c.globalCompositeOperation = 'lighter';
  for (const [w, color, alpha] of [[width * 6, L.rose, 0.14], [width * 2.2, L.rose, 0.5], [width, '#FFC9D6', 0.9], [width * 0.4, '#FFFFFF', 1]] as const) {
    const g = c.createLinearGradient(0, -w, 0, w);
    g.addColorStop(0, rgba(color, 0));
    g.addColorStop(0.5, rgba(color, alpha * a));
    g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g;
    c.fillRect(0, -w, 2400, w * 2);
  }
  c.restore();
  glow(c, x, y, width * 9, '#FFD0DC', 0.9 * a);
}

/** Out-of-focus specks between the camera and the drops: big, soft, slow. */
function bokeh(c: Ctx, t: number, a: number) {
  const rand = prng(88);
  for (let i = 0; i < 9; i++) {
    const x = (rand() * 1900 + t * (6 + rand() * 10)) % 1900 - 150;
    const y = 40 + rand() * 520;
    const r = 26 + rand() * 60;
    const color = i % 3 === 0 ? L.amber : i % 3 === 1 ? '#8E86F0' : L.cyan;
    c.save();
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, r * 0.72, x, y, r);
    g.addColorStop(0, rgba(color, 0.05 * a));
    g.addColorStop(0.8, rgba(color, 0.085 * a));
    g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g;
    circle(c, x, y, r);
    c.fill();
    c.restore();
  }
}

/** Vacuum-vessel ribs behind everything: they are there to catch the light. */
function vessel(c: Ctx, scale: number, light: number) {
  c.save();
  c.translate(FX, FY);
  for (const [r, w] of [[250, 2], [395, 3], [560, 2], [760, 3]]) {
    const R = r * scale;
    if (R > 2200) continue;
    c.lineWidth = w;
    c.strokeStyle = rgba(L.mid, 0.42);
    circle(c, 0, 0, R);
    c.stroke();
    if (light > 0.01) {
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = rgba(L.violet, 0.5 * light * (300 / (300 + r)));
      c.lineWidth = w + 1.5;
      circle(c, 0, 0, R);
      c.stroke();
      c.globalCompositeOperation = 'source-over';
    }
    // bolts around the flange
    const n = Math.round(r / 22);
    c.fillStyle = rgba(L.hi, 0.32 + 0.5 * light * (300 / (300 + r)));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r * 0.01;
      circle(c, Math.cos(a) * (R + 9 * scale), Math.sin(a) * (R + 9 * scale), 1.7 * Math.sqrt(scale));
      c.fill();
    }
  }
  c.restore();
}

/** The drop generator, far left in the wide view. Its tip glows: the tin inside is molten. */
function nozzle(c: Ctx, x: number, scale: number, light: number) {
  const s = scale;
  c.save();
  c.translate(x, FY);
  const body = c.createLinearGradient(0, -60 * s, 0, 60 * s);
  body.addColorStop(0, mix(L.hi, light));
  body.addColorStop(0.5, L.body);
  body.addColorStop(1, L.deep);
  c.fillStyle = body;
  c.beginPath();
  c.moveTo(-400 * s, -58 * s);
  c.lineTo(-74 * s, -58 * s);
  c.lineTo(-30 * s, -16 * s);
  c.lineTo(0, -7 * s);
  c.lineTo(0, 7 * s);
  c.lineTo(-30 * s, 16 * s);
  c.lineTo(-74 * s, 58 * s);
  c.lineTo(-400 * s, 58 * s);
  c.closePath();
  c.fill();
  c.strokeStyle = rgba(L.line, 0.5 + 0.4 * light);
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(-400 * s, -58 * s);
  c.lineTo(-74 * s, -58 * s);
  c.lineTo(-30 * s, -16 * s);
  c.lineTo(0, -7 * s);
  c.stroke();
  // collar rings
  c.fillStyle = rgba(L.mid, 0.9);
  for (const cx of [-130, -180]) {
    rr(c, cx * s, -66 * s, 22 * s, 132 * s, 5 * s);
    c.fill();
  }
  c.restore();
  glow(c, x - 4 * s, FY, 46 * s, L.amber, 0.85);
  glow(c, x - 2 * s, FY, 12 * s, L.hot, 1);
}
const mix = (hex: string, light: number) => rgba(hex, 0.75 + 0.25 * light);

/** The laser's exit port, far right in the wide view. */
function port(c: Ctx, x: number, y: number, scale: number, firing: number) {
  const s = scale;
  c.save();
  c.translate(x, y);
  c.rotate(-BEAM);
  const body = c.createLinearGradient(0, -50 * s, 0, 50 * s);
  body.addColorStop(0, L.mid);
  body.addColorStop(0.5, L.body);
  body.addColorStop(1, L.deep);
  c.fillStyle = body;
  rr(c, 0, -44 * s, 420 * s, 88 * s, 10 * s);
  c.fill();
  c.fillStyle = L.deep;
  rr(c, -14 * s, -58 * s, 30 * s, 116 * s, 8 * s);
  c.fill();
  c.strokeStyle = rgba(L.line, 0.55);
  c.lineWidth = 1.5;
  rr(c, -14 * s, -58 * s, 30 * s, 116 * s, 8 * s);
  c.stroke();
  c.restore();
  glow(c, x - 6 * s * BX, y - 6 * s * BY, 30 * s, L.rose, 0.25 + 0.75 * firing);
}

export const tin: Painter = (c, env) => {
  const t = env.t;
  const wide = tinWide(t);
  const S = lerp(CLOSE, 1, wide);
  const plasma = plasmaAt(t);
  const bloom = bloomAt(t);
  const pre = prePulseAt(t);
  const main = mainPulseAt(t);
  const inTrain = t >= TRAIN[0];
  const steady = inTrain ? seg(t, TRAIN[0], TRAIN[0] + 1.2) : 0;

  backdrop(c, env, '#1A1446');
  // the room lifts out of the dark when the plasma is alight
  glow(c, FX, FY, 1500, '#3A2A90', 0.5 * plasma);
  vessel(c, lerp(2.4, 1, wide), plasma);
  // the heated nozzle, out of frame to the left in the close-up, warms that side of the room
  glow(c, lerp(-260, 150, wide), FY, lerp(760, 300, wide), L.amber, lerp(0.2, 0.1, wide));
  bokeh(c, t, 0.5 + 0.5 * plasma);
  dust(c, t, 45, 26, '#B9B2FF', 0.35 + 0.4 * plasma);

  // ---- the drop stream
  const range = 880 / S;
  const speed = streamAt(t + 0.01) - streamAt(t - 0.01); // wide units per 0.02 s
  const r = 7.5 * S;
  const flat = flatAt(t);
  let heroX = FX;
  for (const d of dropOffsets(t, range)) {
    const consumed = d.index <= 0 && t >= TIN.ignite && d.x >= 0;
    if (consumed) continue;
    const x = FX + d.x * S;
    if (d.hero) heroX = x;
    // motion streak: long when the stream is fast, gone in slow motion
    const tail = Math.min(46, speed * 50 * 0.9) * S;
    if (tail > 3) streak(c, x - tail * 0.55, FY, tail, r * 0.9, '#C9D6FF', 0.5);
    // drops near the plasma are lit by it
    const near = clamp(1 - Math.abs(d.x * S) / 700) * plasma;
    drop(c, x, FY, r, d.hero ? flat : 0, d.hero ? Math.max(pre, main) : 0);
    if (near > 0.02) glow(c, x + r * 0.5, FY, r * 2.4, '#D8C8FF', 0.7 * near);
  }

  // ---- hardware, seen only when the camera is wide
  if (wide > 0.02) {
    const fade = seg(wide, 0.05, 0.6);
    c.save();
    c.globalAlpha = fade;
    nozzle(c, FX - 640 * S, S, plasma);
    port(c, FX + 600 * S * BX, FY + 600 * S * BY, S, Math.max(pre, main, steady));
    c.restore();
  }

  // ---- laser pulses (from the right)
  if (pre > 0.01) beam(c, heroX + r * 0.7 * BX, FY + r * 0.7 * BY, 2.6, pre);
  if (main > 0.01 && t < TIN.ignite + 2) beam(c, FX, FY, 10, main);
  if (steady > 0) beam(c, FX, FY, lerp(5, 2.6, wide), 0.5 * steady + 0.1 * plasma * steady);
  // impact sparkle on the drop
  if (pre > 0.05) glow(c, heroX + r * (1 - 0.7 * flat) * BX, FY + r * (1 - 0.7 * flat) * BY, 70 * pre, '#FFE1EA', pre);

  // ---- plasma
  if (plasma > 0) {
    const k = lerp(1, 0.62, wide); // smaller on screen when the camera is wide
    // rings of light leaving the plasma
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const age of ringAges(t)) {
      const u = age / 2.6;
      const R = (40 + 900 * ease.quadOut(u)) * k;
      c.strokeStyle = rgba('#C9B5FF', 0.55 * (1 - u) ** 2);
      c.lineWidth = lerp(7, 1.5, u);
      circle(c, FX, FY, R);
      c.stroke();
    }
    c.restore();
    glow(c, FX, FY, 760 * k * (0.55 + 0.45 * plasma), '#6B46F5', 0.55 * plasma);
    glow(c, FX, FY, 400 * k * (0.5 + 0.5 * plasma), L.violet, 0.8 * plasma);
    glow(c, FX, FY, 210 * k * (0.45 + 0.55 * plasma), '#D9CCFF', plasma);
    glow(c, FX, FY, 120 * k * (0.4 + 0.6 * plasma), '#FFFFFF', plasma);
    glow(c, FX, FY, 64 * k, '#FFFFFF', Math.min(1, plasma * 1.6));
    // the long horizontal flare of a very bright point seen through glass
    streak(c, FX, FY, 1050 * k * plasma, 9 + 10 * plasma, '#BFD3FF', 0.75 * plasma);
    streak(c, FX, FY, 520 * k * plasma, 5, '#FFFFFF', 0.9 * plasma);
    streak(c, FX, FY, 7, 330 * k * plasma, '#D9CCFF', 0.55 * plasma);
    // debris: droplets of tin thrown out at ignition
    const age = t - TIN.ignite;
    if (age < 2.2) {
      const rand = prng(451);
      for (let i = 0; i < 46; i++) {
        const a = rand() * TAU;
        const v = (120 + rand() * 520) * k;
        const u = clamp(age / (0.9 + rand() * 1.3));
        const d = v * ease.quadOut(u);
        const x = FX + Math.cos(a) * d;
        const y = FY + Math.sin(a) * d * 0.9;
        glow(c, x, y, 9 + rand() * 9, i % 3 ? L.gold : '#FFFFFF', (1 - u) ** 1.5);
      }
    }
  }

  // ---- whole-frame bloom: the one true flash, at ignition
  if (bloom > 0.003) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    const wash = c.createRadialGradient(FX, FY, 0, FX, FY, 1100);
    wash.addColorStop(0, rgba('#FFFFFF', bloom));
    wash.addColorStop(0.35, rgba('#E4DAFF', 0.8 * bloom));
    wash.addColorStop(1, rgba('#7C5CFF', 0.3 * bloom));
    c.fillStyle = wash;
    c.fillRect(0, 0, W, 900);
    c.restore();
  }

  // ---- labels (short, and only while the thing they name is new)
  const dropY = FY - r * (1 + 1.75 * flat) - 26;
  label(c, heroX, Math.min(dropY, FY - 70), 'tin drop', bump(t, 2.9, 3.4, 4.5) * (1 - wide), { to: [heroX, FY - r - 6] });
  label(c, heroX + 430 * BX + 20, FY + 430 * BY + 44, 'laser', bump(t, TIN.prePulse, TIN.prePulse + 0.3, 6.4), { align: 'left', color: '#FF9DB4' });
  label(c, FX + 430 * BX + 24, FY + 430 * BY + 48, 'second, stronger blast', bump(t, TIN.mainPulse, TIN.mainPulse + 0.25, 10), { align: 'left', color: '#FF9DB4' });
  label(c, FX, FY - 250, 'plasma', bump(t, TIN.ignite + 0.9, TIN.ignite + 1.4, TIN.swell + 1.6), { color: '#D9CCFF' });

  grain(c, env);
};
