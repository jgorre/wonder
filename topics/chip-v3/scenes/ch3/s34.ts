/**
 * 3.4: the crystal and the wafer. A single crystal of silicon is drawn out, a gleaming rod.
 * Thin discs come off its end, one after another, and stand in a row. The first of them
 * comes forward and turns to face us: a mirror. Then the grid of chips shows on its face.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, streak } from '../../../../src/engine/house';
import { CHIP, CX, spark } from '../../look';
import { during, hairline, plan, pulse, stage, stroke } from '../kit';
import { wafer, type Die } from '../symbols';

export const T34 = plan('3.4', { lead: 0.4, tail: 1.7 });
const S2 = T34.cues[1];

/** The crystal: its axis, its radius, how far round its end face is turned to us. */
const AXIS = 310;
const R = 112;
const TURN = 0.3;
const SEED = 250;
const CONE = 96;
const LENGTH = 890;
const GROW: [number, number] = [0.5, 3.0];
/** Then the camera moves along it, to its end. */
const PAN: [number, number] = [2.9, 3.8];
const PAN_BY = 470;
/** The discs: how many come off, when the first does, how often, and how far apart they stand. */
const DISCS = 7;
const CUT0 = 3.75;
const EVERY = 0.27;
const SLOT = 54;
const THICK = 5;
/** The first one comes forward and turns to face us. */
const FLIP: [number, number] = [5.7, 7.5];
/** Where the wafer rests, facing us (3.5 opens on it here). */
export const WAFER_AT = { x: CX, y: 318, r: 208 };

const radiusAt = (d: number) => R * clamp(d / CONE) ** 0.75;

/** The crystal from its seed at `x0`, `grown` long. */
function crystal(c: Ctx, x0: number, grown: number, a: number) {
  if (grown <= 0 || a <= 0.003) return;
  const tip = x0 + grown;
  const rTip = radiusAt(grown);
  c.save();
  c.globalAlpha *= a;
  haze(c, x0 + grown / 2, AXIS, grown * 0.6 + 40, R * 1.7, CHIP.blue, 0.14);
  // the seed it is drawn from
  hairline(c, 0.7, 2.4, CHIP.pale);
  stroke(c, x0 - 400, AXIS, x0 + 2, AXIS);
  const steps = 14;
  const cone = Math.min(grown, CONE);
  c.beginPath();
  c.moveTo(x0, AXIS);
  for (let i = 1; i <= steps; i++) c.lineTo(x0 + (cone * i) / steps, AXIS - radiusAt((cone * i) / steps));
  c.lineTo(tip, AXIS - rTip);
  c.ellipse(tip, AXIS, rTip * TURN, rTip, 0, -Math.PI / 2, Math.PI / 2);
  for (let i = steps; i >= 1; i--) c.lineTo(x0 + (cone * i) / steps, AXIS + radiusAt((cone * i) / steps));
  c.closePath();
  // a polished rod: one hard line of light along it, a softer one low down
  const body = c.createLinearGradient(0, AXIS - R, 0, AXIS + R);
  body.addColorStop(0, '#15154F');
  body.addColorStop(0.16, '#4444B8');
  body.addColorStop(0.25, '#C9D6FF');
  body.addColorStop(0.33, '#4A49C0');
  body.addColorStop(0.62, '#1C1C62');
  body.addColorStop(0.86, '#2B2B86');
  body.addColorStop(1, '#0B0B33');
  c.fillStyle = body;
  c.fill();
  hairline(c, 0.5, 1.2, CHIP.pale);
  c.stroke();
  c.translate(tip, AXIS);
  wafer(c, { r: rTip, face: TURN, lit: 0.7, gleam: 0.36 });
  c.restore();
}

/** One disc, standing: a thin slice of the crystal. */
function disc(c: Ctx, x: number, y: number, r: number, face: number, thick: number, o: Parameters<typeof wafer>[1], a = 1) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= a;
  c.translate(x, y);
  if (thick > 0.4) {
    c.beginPath();
    c.ellipse(-thick, 0, r * face, r, 0, 0, TAU);
    c.fillStyle = '#2A2A80';
    c.fill();
    hairline(c, 0.55, 1, CHIP.pale);
    c.stroke();
  }
  wafer(c, { ...o, r, face });
  c.restore();
}

export function paint34(c: Ctx, f: Frame) {
  const { t } = f;
  const grow = seg(t, GROW[0], GROW[1], ease.io);
  const pan = seg(t, PAN[0], PAN[1], ease.io);
  const growing = during(t, GROW[0] - 0.1, GROW[1] + 0.2, 0.4, 0.6);
  const flip = seg(t, FLIP[0], FLIP[1], ease.io);
  const rest = 1 - seg(t, FLIP[0], FLIP[0] + 1.1, ease.io);
  const x0 = SEED - PAN_BY * pan;
  const end = x0 + LENGTH * grow;
  const faced = seg(t, FLIP[1] - 0.5, FLIP[1] + 0.4);
  const gleam = lerp(-0.3, 0.3, seg(t, FLIP[0] + 0.9, FLIP[1] + 1.0, ease.out)) + 0.025 * Math.sin(f.film * 0.5);

  stage(c, f, { glow: 0.65 + 0.2 * faced }, () => {
    crystal(c, x0, LENGTH * grow, rest);
    if (growing > 0) {
      // where it grows: the melt it is drawn out of
      glow(c, end + 4, AXIS, 150, CHIP.violet, 0.5 * growing);
      glow(c, end + 4, AXIS, 60, CHIP.hot, 0.75 * growing);
      spark(c, end + 4, AXIS, 1.2, growing);
    }
    // the discs, the last one off nearest the crystal
    for (let i = DISCS - 1; i >= 0; i--) {
      const cut = CUT0 + EVERY * i;
      const off = seg(t, cut, cut + 0.85, ease.out);
      if (off <= 0) continue;
      const slot = end + 96 + (DISCS - 1 - i) * SLOT;
      const x = lerp(end, slot, off);
      const y = AXIS - 16 * Math.sin(Math.PI * off);
      if (i > 0) disc(c, x, y, R, TURN, THICK, { lit: 0.65, gleam: 0.36 }, rest);
      else {
        const dies = (d: Die) => seg(t, S2 + 0.45 + d.d * 1.3, S2 + 0.95 + d.d * 1.3, ease.out) * (1 + 0.9 * Math.max(0, Math.sin(f.film * 1.25 + d.n * 2.4)) ** 10);
        disc(c, lerp(x, WAFER_AT.x, flip), lerp(y, WAFER_AT.y, flip), lerp(R, WAFER_AT.r, flip), lerp(TURN, 1, flip), THICK * (1 - flip), {
          lit: 0.65 + 0.3 * faced,
          gleam: flip > 0 ? gleam : 0.36,
          dies: t > S2 ? dies : 0,
        });
      }
    }
    // each cut: a line of light at the crystal's end
    for (let i = 0; i < DISCS; i++) {
      const a = pulse(t, CUT0 + EVERY * i - 0.1, CUT0 + EVERY * i + 0.32) * rest;
      if (a > 0.003) {
        streak(c, end + 6, AXIS, 5, R * 1.25, CHIP.hot, 0.9 * a, 0);
        glow(c, end + 6, AXIS, 70, CHIP.pale, 0.3 * a);
      }
    }
    // a mirror: as it comes to face us, the light it throws back
    const flash = pulse(t, FLIP[1] - 0.5, FLIP[1] + 0.9);
    if (flash > 0.003) {
      glow(c, WAFER_AT.x - 70, WAFER_AT.y - 80, 220, CHIP.pale, 0.22 * flash);
      spark(c, WAFER_AT.x - 86, WAFER_AT.y - 96, 1.5 * flash, flash);
    }
  });
}
