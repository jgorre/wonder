/**
 * The machine: one long housing, the size of a bus, in three parts that come apart.
 * The lasers and the tin (left), the mirrors (the tall middle), and the body that holds the
 * mask and the wafer (right). Each has a window on to what 4.6 to 4.8 showed happening inside.
 */
import { lerp, rgba, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, rrect } from '../../../../src/engine/house';
import { CHIP } from '../../look';
import { hairline } from '../kit';
import { WAY } from './s48';

export const MACHINE = { w: 760, h: 250 };
export type Part = 'lasers' | 'mirrors' | 'body';
/** Where each part goes when the machine comes apart. */
export const APART: Record<Part, [number, number]> = { lasers: [-110, 0], mirrors: [0, -40], body: [110, 0] };
/** The middle of each part's top edge, for a name above it. */
export const TOP: Record<Part, [number, number]> = { lasers: [-260, -70], mirrors: [-10, -125], body: [250, -100] };

export function block(c: Ctx, x: number, y: number, w: number, h: number, lit: number, r = 7) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgba('#34339A', 1));
  g.addColorStop(0.12, rgba('#232266', 1));
  g.addColorStop(1, rgba('#0D0D3C', 1));
  rrect(c, x, y, w, h, r);
  c.fillStyle = g;
  c.fill();
  if (lit > 0) {
    c.fillStyle = rgba(CHIP.violet, 0.3 * lit);
    c.fill();
  }
  c.strokeStyle = rgba(lit > 0 ? CHIP.hot : CHIP.line, lerp(0.75, 1, lit));
  c.lineWidth = lerp(1.3, 2, lit);
  c.stroke();
}

export function pane(c: Ctx, x: number, y: number, w: number, h: number, r = 9) {
  rrect(c, x, y, w, h, r);
  c.fillStyle = '#05061E';
  c.fill();
  hairline(c, 0.55, 1.1, CHIP.line);
  c.stroke();
}

function seams(c: Ctx, xs: number[], y0: number, y1: number) {
  c.strokeStyle = rgba(CHIP.line, 0.28);
  c.lineWidth = 1;
  c.beginPath();
  for (const x of xs) {
    c.moveTo(x, y0);
    c.lineTo(x, y1);
  }
  c.stroke();
}

const PARTS: Record<Part, (c: Ctx, lit: number, film: number) => void> = {
  lasers(c, lit, film) {
    block(c, -350, -70, 130, 44, lit, 5);
    block(c, -380, -30, 240, 140, lit);
    block(c, -372, 110, 224, 15, lit, 3);
    seams(c, [-300], -24, 104);
    // vents
    c.strokeStyle = rgba(CHIP.line, 0.5);
    c.lineWidth = 1.2;
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      c.moveTo(-362, 58 + i * 9);
      c.lineTo(-318, 58 + i * 9);
    }
    c.stroke();
    // the window on the tin, and the fire
    c.beginPath();
    c.arc(-218, 38, 40, 0, TAU);
    c.fillStyle = '#05061E';
    c.fill();
    hairline(c, 0.55, 1.1, CHIP.line);
    c.stroke();
    glow(c, -218, 38, 34, CHIP.violet, 0.7);
    glow(c, -218, 38, 13 + 1.5 * Math.sin(film * 3), CHIP.hot, 1);
    c.fillStyle = rgba(CHIP.pale, 0.7);
    c.fillRect(-330, -52, 22, 4);
  },
  mirrors(c, lit) {
    block(c, -140, -125, 260, 235, lit);
    block(c, -132, 110, 244, 15, lit, 3);
    pane(c, -112, -100, 204, 168);
    // the beam's way, small: the same six bounces
    const at = (i: number): [number, number] => [lerp(-96, 76, (WAY[i][0] - 190) / 1100), lerp(-84, 52, (WAY[i][1] - 112) / 380)];
    c.save();
    c.lineJoin = 'round';
    for (const [w, col, al] of [[5, CHIP.violet, 0.4], [1.6, CHIP.hot, 0.95]] as [number, string, number][]) {
      c.strokeStyle = rgba(col, al);
      c.lineWidth = w;
      c.beginPath();
      WAY.forEach((_, i) => (i ? c.lineTo(...at(i)) : c.moveTo(...at(i))));
      c.stroke();
    }
    c.strokeStyle = rgba(CHIP.pale, 0.9);
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    for (const i of [1, 2, 3, 4, 5]) {
      const [x, y] = at(i);
      const up = WAY[i][1] < 300 ? -1 : 1;
      c.beginPath();
      c.moveTo(x - 13, y + up * 4);
      c.lineTo(x + 13, y + up * 4);
      c.stroke();
    }
    c.restore();
    c.fillStyle = rgba(CHIP.pale, 0.7);
    c.fillRect(-112, 84, 30, 4);
  },
  body(c, lit) {
    block(c, 290, -100, 90, 44, lit, 5);
    block(c, 120, -60, 260, 170, lit);
    block(c, 128, 110, 244, 15, lit, 3);
    seams(c, [290], -54, 104);
    // the slot where the wafer lies
    pane(c, 146, 6, 128, 62);
    c.beginPath();
    c.ellipse(210, 42, 48, 11, 0, 0, TAU);
    c.fillStyle = '#6A52E0';
    c.fill();
    hairline(c, 0.8, 1, CHIP.pale);
    c.stroke();
    glow(c, 210, 40, 22, CHIP.hot, 0.55);
    // doors, and a light
    c.strokeStyle = rgba(CHIP.line, 0.5);
    c.lineWidth = 1.2;
    c.strokeRect(304, -30, 62, 54);
    c.strokeRect(304, 34, 62, 54);
    c.fillStyle = rgba(CHIP.pale, 0.8);
    c.beginPath();
    c.arc(160, -36, 3.2, 0, TAU);
    c.fill();
  },
};

/** The machine, about (0, 0). `apart` 0 together, 1 separated; `lit` lights a part (or all of them). */
export function machine(c: Ctx, o: { a?: number; apart?: number; lit?: number | Partial<Record<Part, number>>; film?: number; only?: Part[] } = {}) {
  const a = o.a ?? 1;
  if (a <= 0.003) return;
  const apart = o.apart ?? 0;
  c.save();
  c.globalAlpha *= a;
  for (const part of (o.only ?? ['lasers', 'body', 'mirrors']) as Part[]) {
    const lit = typeof o.lit === 'number' ? o.lit : (o.lit?.[part] ?? 0);
    const [dx, dy] = APART[part];
    c.save();
    c.translate(dx * apart, dy * apart);
    if (lit > 0) glow(c, TOP[part][0], 0, 230, CHIP.violet, 0.5 * lit);
    PARTS[part](c, lit, o.film ?? 0);
    c.restore();
  }
  c.restore();
}

/** A bus, drawn as an outline round the machine: the same length. `p` draws it on. */
export function bus(c: Ctx, p: number, a = 1) {
  if (p <= 0 || a <= 0.003) return;
  c.save();
  c.setLineDash([2600 * p, 2600]);
  hairline(c, 0.8 * a, 1.6, CHIP.pale);
  rrect(c, -415, -150, 830, 276, [30, 54, 12, 12]);
  c.stroke();
  // windows, the door, the windscreen
  c.setLineDash([900 * p, 900]);
  hairline(c, 0.5 * a, 1.2, CHIP.pale);
  for (let i = 0; i < 6; i++) {
    rrect(c, -390 + i * 112, -128, 98, 62, 6);
    c.stroke();
  }
  rrect(c, 292, -128, 96, 86, [6, 30, 6, 6]);
  c.stroke();
  c.setLineDash([]);
  // wheels
  for (const x of [-262, 248]) {
    c.beginPath();
    c.arc(x, 132, 40, 0, TAU);
    c.fillStyle = rgba('#07082A', 0.9 * a * p);
    c.fill();
    hairline(c, 0.8 * a * p, 1.6, CHIP.pale);
    c.stroke();
    c.beginPath();
    c.arc(x, 132, 15, 0, TAU);
    hairline(c, 0.5 * a * p, 1.2, CHIP.pale);
    c.stroke();
  }
  c.restore();
}
