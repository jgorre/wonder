/**
 * Chapter 4's own symbols: a layer's pattern, the mask that holds it, a wave of light and
 * what it prints, and the drop of tin. (The machine itself is in ch4/machine.ts.)
 */
import { clamp, lerp, rgba, rr, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, streak } from '../../../../src/engine/house';
import { CHIP } from '../../look';
import { WARM } from '../kit';

// ---------------------------------------------------------------- the pattern

/** One layer's pattern, in a box one unit square about its middle: lines, some with a jog. */
export const MOTIF: [number, number, number, number][] = [
  [-0.42, -0.4, -0.42, 0.4],
  [-0.28, -0.4, -0.28, 0.0],
  [-0.28, 0.0, -0.14, 0.0],
  [-0.14, 0.0, -0.14, 0.4],
  [-0.28, 0.22, -0.28, 0.4],
  [-0.14, -0.4, -0.14, -0.2],
  [0.0, -0.4, 0.0, 0.4],
  [0.14, -0.4, 0.14, 0.12],
  [0.14, 0.12, 0.28, 0.12],
  [0.28, 0.12, 0.28, 0.4],
  [0.14, 0.3, 0.14, 0.4],
  [0.28, -0.4, 0.28, -0.1],
  [0.42, -0.4, 0.42, 0.4],
];
/** Where its lines stand along x: the tracks. */
export const TRACKS = [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42];

/** Stroke the pattern in a box `w` by `h` about the origin. */
export function motif(c: Ctx, w: number, h: number, lw: number, color: string, a = 1) {
  if (a <= 0.003) return;
  c.save();
  c.strokeStyle = rgba(color, clamp(a));
  c.lineWidth = lw;
  c.lineCap = 'square';
  c.lineJoin = 'miter';
  c.beginPath();
  for (const [x0, y0, x1, y1] of MOTIF) {
    c.moveTo(x0 * w, y0 * h);
    c.lineTo(x1 * w, y1 * h);
  }
  c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- the mask

/** The mask: a master plate holding one layer's pattern. Origin: its middle. */
export const PLATE = { w: 320, h: 200 };

export function plate(c: Ctx, o: { lit?: number; hard?: number; gleam?: number; a?: number; px?: number } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.003) return;
  const { w, h } = PLATE;
  const lit = o.lit ?? 0.7;
  const hard = clamp(o.hard ?? 1);
  const px = o.px ?? 1;
  c.save();
  c.globalAlpha *= a;
  haze(c, 0, 0, w * 0.8, h * 0.9, CHIP.violet, 0.16 * lit);
  rr(c, -w / 2, -h / 2, w, h, 8);
  const body = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  body.addColorStop(0, rgba('#3B3BAE', lerp(0.45, 1, hard)));
  body.addColorStop(0.5, rgba('#1A1A60', lerp(0.4, 1, hard)));
  body.addColorStop(1, rgba('#0E0E40', lerp(0.4, 1, hard)));
  c.fillStyle = body;
  c.fill();
  // a plate of glass: a band of light lies across it
  c.save();
  c.clip();
  if (o.gleam !== undefined) {
    const at = lerp(-0.9, 0.9, o.gleam) * w;
    const band = c.createLinearGradient(at - 70, 0, at + 70, 0);
    band.addColorStop(0, rgba(CHIP.hot, 0));
    band.addColorStop(0.5, rgba(CHIP.hot, 0.34 * hard));
    band.addColorStop(1, rgba(CHIP.hot, 0));
    c.fillStyle = band;
    c.transform(1, 0, -0.5, 1, 0, 0);
    c.fillRect(-w * 1.5, -h, w * 3, h * 2);
  }
  c.restore();
  motif(c, w * 0.82, h * 0.86, Math.max(3.4, 1.2 / px), CHIP.hot, 0.55 + 0.45 * lit);
  // its frame
  c.strokeStyle = rgba(CHIP.hot, 0.5 + 0.4 * hard);
  c.lineWidth = Math.max(lerp(1.2, 2.4, hard), 1 / px);
  rr(c, -w / 2, -h / 2, w, h, 8);
  c.stroke();
  c.strokeStyle = rgba(CHIP.line, 0.5 * hard);
  c.lineWidth = Math.max(1, 1 / px);
  rr(c, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 4);
  c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- light, as a wave

/** The light's colour at a wavelength: blue, then violet, then nothing the eye can see. */
export const LONG = 436;
export const SHORT = 13.5;
export const VISIBLE_BELOW = 400;
export function lightColour(nm: number): [string, number] {
  if (nm >= VISIBLE_BELOW) {
    const t = (LONG - nm) / (LONG - VISIBLE_BELOW);
    return [t < 0.5 ? '#4F74FF' : '#8A5BFF', 1];
  }
  // (invisible: drawn pale and thin, so the eye can still follow what the wave is doing)
  return ['#B9B4E8', lerp(1, 0.5, clamp((VISIBLE_BELOW - nm) / 90))];
}

/** A wave from x0 to x1 along y. */
export function wave(c: Ctx, x0: number, x1: number, y: number, amp: number, length: number, phase: number, color: string, a = 1, lw = 3) {
  if (a <= 0.003 || x1 <= x0) return;
  c.save();
  c.strokeStyle = rgba(color, clamp(a));
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  const step = Math.max(0.8, Math.min(3, length / 14));
  for (let x = x0; x <= x1; x += step) {
    // (it swells in from nothing at each end)
    const ends = Math.min(1, (x - x0) / 40, (x1 - x) / 40);
    const yy = y + amp * ends * Math.sin(((x - x0) / length) * TAU - phase);
    if (x === x0) c.moveTo(x, yy);
    else c.lineTo(x, yy);
  }
  c.stroke();
  c.restore();
}

/**
 * What light of a wavelength prints inside a disc of radius `r`: upright lines as fine as the
 * wave is short. Long waves give fat, lumpy, soft ones; short waves give them thin and crisp.
 */
export function printed(c: Ctx, r: number, nm: number, a = 1, upTo = 1) {
  if (a <= 0.003) return;
  const pitch = nm * 0.22;
  const soft = Math.sqrt(clamp((nm - SHORT) / (LONG - SHORT)));
  c.save();
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.clip();
  const n = Math.ceil(r / pitch) + 1;
  const reach = lerp(-r, r, upTo);
  if (pitch < 7) {
    c.fillStyle = rgba(CHIP.pale, 0.78 * a);
    for (let i = -n; i <= n; i++) if (i * pitch < reach) c.fillRect(i * pitch - pitch * 0.25, -r, pitch * 0.5, r * 2);
  } else {
    // (soft: laid down in several washes, each a little narrower, so the edge fades instead of ending)
    const half = pitch * lerp(0.25, 0.3, soft);
    const lump = 0.2 * soft;
    const washes = 5;
    for (let k = 0; k < washes; k++) {
      const wide = 1 + soft * lerp(0.5, -0.45, k / (washes - 1));
      c.fillStyle = rgba(CHIP.pale, 0.155 * a);
      for (let i = -n; i <= n; i++) {
        const x = i * pitch;
        if (x > reach) continue;
        const edge = (y: number, side: number) => x + side * half * wide * (1 + lump * Math.sin(y / (pitch * 0.6) + i * 1.9 + side) + 0.5 * lump * Math.sin(y / (pitch * 0.28) + i));
        c.beginPath();
        for (let y = -r; y <= r; y += 6) c.lineTo(edge(y, -1), y);
        for (let y = r; y >= -r; y -= 6) c.lineTo(edge(y, 1), y);
        c.closePath();
        c.fill();
      }
    }
  }
  c.restore();
}

// ---------------------------------------------------------------- tin

/** A drop of molten tin: a dark mirror ball, warm where the nozzle's glow reaches it. `flat` makes it a pancake. */
export function tinDrop(c: Ctx, x: number, y: number, r: number, flat = 0, lit = 0, a = 1) {
  if (a <= 0.003) return;
  const rx = r * (1 - 0.72 * flat);
  const ry = r * (1 + 1.7 * flat);
  c.save();
  c.globalAlpha *= clamp(a);
  glow(c, x, y, r * 3.2, WARM.amber, 0.2 + 0.3 * lit);
  c.translate(x, y);
  c.scale(rx / r, ry / r);
  const body = c.createRadialGradient(-r * 0.3, -r * 0.42, r * 0.04, 0, 0, r);
  body.addColorStop(0, '#FFFFFF');
  body.addColorStop(0.16, '#C4D2FA');
  body.addColorStop(0.5, '#4A4C9C');
  body.addColorStop(0.86, '#191642');
  body.addColorStop(1, '#0E0C2C');
  c.fillStyle = body;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  const warm = c.createRadialGradient(-r * 0.42, r * 0.1, r * 0.3, -r * 0.34, r * 0.08, r * 1.3);
  warm.addColorStop(0.72, rgba(WARM.amber, 0));
  warm.addColorStop(1, rgba(WARM.amber, 0.8));
  c.fillStyle = warm;
  c.fill();
  const rim = c.createRadialGradient(r * 0.4, r * 0.2, r * 0.3, r * 0.34, r * 0.17, r * 1.3);
  rim.addColorStop(0.74, rgba(CHIP.pale, 0));
  rim.addColorStop(1, rgba(CHIP.pale, 0.25 + 0.75 * lit));
  c.fillStyle = rim;
  c.fill();
  c.restore();
}

/** The plasma: what is left of the drop, burning. `power` 0 to 1. */
export function plasma(c: Ctx, x: number, y: number, power: number, film: number) {
  if (power <= 0.003) return;
  const p = clamp(power);
  const breathe = 1 + 0.05 * Math.sin(film * 5.3);
  glow(c, x, y, 420 * p * breathe, CHIP.violet, 0.4 * p);
  glow(c, x, y, 230 * p * breathe, CHIP.pale, 0.6 * p);
  glow(c, x, y, 110 * p, CHIP.hot, 0.95 * p);
  glow(c, x, y, 46 * p + 8, '#FFFFFF', p);
  streak(c, x, y, 520 * p, 5, CHIP.hot, 0.6 * p);
  streak(c, x, y, 5, 260 * p, CHIP.hot, 0.35 * p);
}

/** Where the tin comes from. Origin: its mouth. */
export function nozzle(c: Ctx, a = 1) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  glow(c, 0, 0, 90, WARM.amber, 0.4);
  const body = c.createLinearGradient(0, -34, 0, 34);
  body.addColorStop(0, '#34349C');
  body.addColorStop(0.5, '#1B1B5E');
  body.addColorStop(1, '#0C0C38');
  c.fillStyle = body;
  c.beginPath();
  c.moveTo(-170, -34);
  c.lineTo(-44, -34);
  c.lineTo(0, -8);
  c.lineTo(0, 8);
  c.lineTo(-44, 34);
  c.lineTo(-170, 34);
  c.closePath();
  c.fill();
  c.strokeStyle = rgba(CHIP.pale, 0.6);
  c.lineWidth = 1.3;
  c.stroke();
  glow(c, 0, 0, 16, WARM.hot, 0.9);
  c.restore();
}
