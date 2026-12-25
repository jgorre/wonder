/**
 * bank: the symbols the chapters share, the few simple shapes that stand for a thing. Each is
 * drawn around its own origin at its own natural size; a shot places it with a transform.
 *
 * Made of the same light as the chip film's: a dark body, a pale rim where the light catches
 * it, and a light inside. Green is the bank's; gold is cash, the only money anyone printed.
 */
import { circle, clamp, hexMix, lerp, rgba, rr, TAU, type Ctx } from '../../../src/engine/draw';
import { glow, haze, SANS, SERIF, shade, streak, tag } from '../../../src/engine/house';
import { G, WARM } from '../look';

/** Made-up example amounts, the same all through (checks/onscreen-facts.md). */
export const BALANCE = 2000;
export const LOAN = '10,000';

const money = (n: number) => Math.round(n).toLocaleString('en-US');

// ---------------------------------------------------------------- the phone

/**
 * Your phone, with the number in the app. Origin: its middle; it is half as wide as it is tall.
 * `lit` is how brightly the number burns; `fs` the least size its small label may be drawn at.
 */
export function phone(c: Ctx, h: number, o: { amount?: number | string; lit?: number; a?: number; blank?: boolean; label?: string; fs?: number; dark?: number } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.003) return;
  const w = h * 0.5;
  const lit = o.lit ?? 1;
  const off = clamp(o.dark ?? 0);
  c.save();
  c.globalAlpha *= a;
  haze(c, 0, 0, w * 1.5, h * 0.82, G.jade, 0.13 * lit * (1 - off));
  shade(c, 0, h * 0.03, w * 0.9, h * 0.66, G.bg0, 0.7);
  // the body
  const body = c.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, hexMix('#1C7C5B', '#0A2A20', off));
  body.addColorStop(0.5, hexMix('#11523D', '#071F18', off));
  body.addColorStop(1, hexMix('#0B3829', '#051610', off));
  c.fillStyle = body;
  rr(c, -w / 2, -h / 2, w, h, h * 0.075);
  c.fill();
  const rim = c.createLinearGradient(0, -h / 2, 0, h / 2);
  rim.addColorStop(0, rgba(G.pale, 0.85 - 0.4 * off));
  rim.addColorStop(0.5, rgba(G.line, 0.35));
  rim.addColorStop(1, rgba(G.line, 0.15));
  c.strokeStyle = rim;
  c.lineWidth = Math.max(1.2, h * 0.004);
  c.stroke();
  // the glass
  const m = h * 0.028;
  rr(c, -w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m, h * 0.055);
  const glass = c.createLinearGradient(0, -h / 2, 0, h / 2);
  glass.addColorStop(0, '#05211A');
  glass.addColorStop(1, '#03130E');
  c.fillStyle = glass;
  c.fill();
  c.strokeStyle = rgba(G.pale, 0.12);
  c.lineWidth = 1;
  c.stroke();
  // the speaker
  c.fillStyle = rgba(G.pale, 0.28);
  rr(c, -w * 0.1, -h * 0.445, w * 0.2, h * 0.012, h * 0.006);
  c.fill();
  if (!o.blank) {
    const v = clamp(lit) * (1 - off);
    // the light of the number on the glass
    c.save();
    rr(c, -w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m, h * 0.055);
    c.clip();
    haze(c, 0, -h * 0.08, w * 0.62, h * 0.22, G.jade, 0.34 * v);
    c.restore();
    tag(c, o.label ?? 'your account', 0, -h * 0.17, G.pale, 0.7 * (1 - 0.5 * off), 'center', Math.max(o.fs ?? 0, h * 0.027));
    const str = typeof o.amount === 'string' ? o.amount : money(o.amount ?? BALANCE);
    c.font = `500 ${h * 0.125}px ${SANS}`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillStyle = hexMix(G.dim, G.hot, v);
    c.fillText(str, 0, -h * 0.03);
    // the rest of the app: a few quiet rows
    for (let i = 0; i < 3; i++) {
      c.fillStyle = rgba(G.pale, 0.1);
      rr(c, -w * 0.34, h * (0.1 + i * 0.085), w * (i === 1 ? 0.46 : 0.68), h * 0.014, h * 0.007);
      c.fill();
      c.fillStyle = rgba(G.pale, 0.06);
      rr(c, -w * 0.34, h * (0.1 + i * 0.085) + h * 0.026, w * (i === 2 ? 0.3 : 0.4), h * 0.01, h * 0.005);
      c.fill();
    }
  }
  c.restore();
}

// ---------------------------------------------------------------- the bank

/**
 * A bank: steps, a row of columns, a roof. Origin: the middle of its base; it stands 0.6 w tall.
 * `lit` is the light inside, seen between the columns; at 0 the bank is shut and dark.
 */
export const BANK_RATIO = 0.6;
export function bank(c: Ctx, w: number, o: { lit?: number; a?: number; cols?: number; warm?: number } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.003) return;
  const h = w * BANK_RATIO;
  const v = clamp(o.lit ?? 1);
  const cols = o.cols ?? 6;
  const light = hexMix(G.jade, WARM.amber, clamp(o.warm ?? 0), 12);
  c.save();
  c.globalAlpha *= a;
  // the light it spills on the ground, and the dark it stands on
  haze(c, 0, 8, w * 0.62, h * 0.12, light, 0.3 * v);
  haze(c, 0, -h * 0.4, w * 0.7, h * 0.75, light, 0.1 * v);
  shade(c, 0, -h * 0.4, w * 0.6, h * 0.7, G.bg0, 0.6);
  const hair = Math.max(1.1, w * 0.0035);
  const slab = (x: number, y: number, sw: number, sh: number, top: string, bottom: string, r = 2) => {
    const g = c.createLinearGradient(0, y, 0, y + sh);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    c.fillStyle = g;
    rr(c, x, y, sw, sh, r);
    c.fill();
  };
  // the hall behind the columns: where the light is
  const top = -h * 0.66;
  const floor = -h * 0.1;
  const hall = c.createLinearGradient(0, top, 0, floor);
  hall.addColorStop(0, hexMix('#04150F', hexMix('#7CF0C0', WARM.gold, clamp(o.warm ?? 0)), v * 0.85));
  hall.addColorStop(1, hexMix('#04150F', hexMix('#1FA579', WARM.amber, clamp(o.warm ?? 0)), v * 0.9));
  c.fillStyle = hall;
  c.fillRect(-w * 0.43, top, w * 0.86, floor - top);
  // the columns, dark against it, each catching a little light down one side
  const span = w * 0.86;
  const cw = w * 0.062;
  for (let i = 0; i < cols; i++) {
    const x = -span / 2 + (span - cw) * (i / (cols - 1));
    const g = c.createLinearGradient(x, 0, x + cw, 0);
    g.addColorStop(0, '#1B7656');
    g.addColorStop(0.35, '#11523D');
    g.addColorStop(1, '#0A3327');
    c.fillStyle = g;
    c.fillRect(x, top, cw, floor - top);
    c.fillStyle = rgba(G.pale, 0.3 + 0.25 * v);
    c.fillRect(x, top, Math.max(1, hair * 0.8), floor - top);
    // capital and foot
    c.fillStyle = '#1A6F52';
    c.fillRect(x - cw * 0.14, top, cw * 1.28, h * 0.022);
    c.fillRect(x - cw * 0.14, floor - h * 0.022, cw * 1.28, h * 0.022);
  }
  if (v > 0.01) for (let i = 0; i < cols - 1; i++) glow(c, -span / 2 + cw + (span - cw) * ((i + 0.5) / (cols - 1)) - cw / 2, (top + floor) / 2, w * 0.1, light, 0.24 * v);
  // the steps
  slab(-w * 0.47, floor, w * 0.94, h * 0.05, '#17654B', '#0E4533');
  slab(-w / 2, floor + h * 0.05, w, h * 0.05, '#125640', '#0A3528');
  // the beam the roof sits on
  slab(-w * 0.47, top - h * 0.075, w * 0.94, h * 0.075, '#1C7C5B', '#11523D');
  c.strokeStyle = rgba(G.pale, 0.22 + 0.2 * v);
  c.lineWidth = hair * 0.8;
  c.beginPath();
  c.moveTo(-w * 0.47, top - h * 0.03);
  c.lineTo(w * 0.47, top - h * 0.03);
  c.stroke();
  // the roof
  const eave = top - h * 0.075;
  c.beginPath();
  c.moveTo(-w / 2, eave);
  c.lineTo(0, -h);
  c.lineTo(w / 2, eave);
  c.closePath();
  const roof = c.createLinearGradient(0, -h, 0, eave);
  roof.addColorStop(0, '#22906A');
  roof.addColorStop(1, '#0F4A37');
  c.fillStyle = roof;
  c.fill();
  // (the light catches its two slopes)
  const edge = c.createLinearGradient(-w / 2, 0, w / 2, 0);
  edge.addColorStop(0, rgba(G.pale, 0.15));
  edge.addColorStop(0.5, rgba(G.hot, 0.5 + 0.45 * v));
  edge.addColorStop(1, rgba(G.pale, 0.15));
  c.strokeStyle = edge;
  c.lineWidth = hair * 1.2;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-w / 2, eave);
  c.lineTo(0, -h);
  c.lineTo(w / 2, eave);
  c.stroke();
  // a small round window in it
  c.fillStyle = rgba(hexMix('#062019', '#9AF5D0', v * 0.8), 1);
  circle(c, 0, eave - (eave + h) * 0.36, w * 0.028);
  c.fill();
  c.strokeStyle = rgba(G.pale, 0.5);
  c.lineWidth = hair * 0.7;
  c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- cash

/**
 * A banknote: the only money here that was ever printed, and the one warm thing in the film.
 * Origin: its middle; it is half as tall as it is wide.
 */
export function note(c: Ctx, w: number, o: { a?: number; lit?: number } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.003) return;
  const h = w / 2;
  const v = o.lit ?? 1;
  c.save();
  c.globalAlpha *= a;
  if (v > 0.01) glow(c, 0, 0, w * 0.95, WARM.amber, 0.16 * v);
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, '#FFE2A0');
  g.addColorStop(0.5, '#F0B95A');
  g.addColorStop(1, '#C98A2A');
  c.fillStyle = g;
  rr(c, -w / 2, -h / 2, w, h, w * 0.05);
  c.fill();
  c.strokeStyle = rgba(WARM.hot, 0.85);
  c.lineWidth = Math.max(0.8, w * 0.012);
  c.stroke();
  c.strokeStyle = rgba(WARM.deep, 0.5);
  c.lineWidth = Math.max(0.7, w * 0.014);
  rr(c, -w / 2 + w * 0.07, -h / 2 + w * 0.07, w - w * 0.14, h - w * 0.14, w * 0.02);
  c.stroke();
  circle(c, 0, 0, h * 0.24);
  c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- a person

/**
 * A person: a head and shoulders, no more. Origin: where they stand; `s` is how tall.
 * `lit` fills them with light (they have something, or they are the one we follow);
 * `warm` turns that light to amber (they are afraid).
 */
export function person(c: Ctx, s: number, o: { a?: number; lit?: number; warm?: number } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.003) return;
  const lit = clamp(o.lit ?? 0);
  const warm = clamp(o.warm ?? 0);
  const light = hexMix(G.jade, WARM.amber, warm, 10);
  const pale = hexMix(G.pale, WARM.gold, warm, 10);
  c.save();
  c.globalAlpha *= a;
  if (lit > 0.01) glow(c, 0, -s * 0.5, s * 0.9, light, 0.3 * lit);
  const path = () => {
    c.beginPath();
    c.arc(0, -s * 0.78, s * 0.2, 0, TAU);
    c.moveTo(-s * 0.36, 0);
    c.bezierCurveTo(-s * 0.36, -s * 0.62, s * 0.36, -s * 0.62, s * 0.36, 0);
    c.closePath();
  };
  path();
  const g = c.createLinearGradient(0, -s, 0, 0);
  g.addColorStop(0, hexMix(hexMix('#1E8E66', '#B05E10', warm), pale, lit * 0.8));
  g.addColorStop(1, hexMix(hexMix('#0A3327', '#3A1F06', warm), light, lit * 0.5));
  c.fillStyle = g;
  c.fill();
  const rim = c.createLinearGradient(0, -s, 0, 0);
  rim.addColorStop(0, rgba(pale, 0.85));
  rim.addColorStop(0.6, rgba(hexMix(G.line, WARM.amber, warm), 0.3));
  rim.addColorStop(1, rgba(hexMix(G.line, WARM.amber, warm), 0.08));
  c.strokeStyle = rim;
  c.lineWidth = Math.max(1, s * 0.016);
  c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- the vault

/** A vault door, seen straight on. Origin: its middle; `r` its radius. `turn` spins its wheel. */
export function vault(c: Ctx, r: number, turn: number, o: { a?: number; lit?: number } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.003) return;
  const v = o.lit ?? 1;
  c.save();
  c.globalAlpha *= a;
  haze(c, 0, 0, r * 1.7, r * 1.7, G.jade, 0.14 * v);
  shade(c, 0, r * 0.05, r * 1.3, r * 1.3, G.bg0, 0.7);
  // the wall it is set in
  const wall = c.createLinearGradient(0, -r * 1.25, 0, r * 1.25);
  wall.addColorStop(0, '#11523D');
  wall.addColorStop(1, '#082B20');
  c.fillStyle = wall;
  rr(c, -r * 1.25, -r * 1.25, r * 2.5, r * 2.5, r * 0.1);
  c.fill();
  const rim = c.createLinearGradient(0, -r * 1.25, 0, r * 1.25);
  rim.addColorStop(0, rgba(G.pale, 0.7 * v + 0.1));
  rim.addColorStop(1, rgba(G.line, 0.12));
  c.strokeStyle = rim;
  c.lineWidth = Math.max(1.2, r * 0.01);
  c.stroke();
  // the door
  const door = c.createLinearGradient(-r * 0.6, -r, r * 0.6, r);
  door.addColorStop(0, '#249670');
  door.addColorStop(0.45, '#14614A');
  door.addColorStop(1, '#0A3327');
  c.fillStyle = door;
  circle(c, 0, 0, r);
  c.fill();
  c.strokeStyle = rgba(G.hot, 0.35 + 0.5 * v);
  c.lineWidth = Math.max(1.3, r * 0.012);
  c.stroke();
  // its rings, and the bolts round the edge
  c.strokeStyle = rgba(G.pale, 0.3);
  c.lineWidth = Math.max(1, r * 0.008);
  for (const q of [0.86, 0.6]) {
    circle(c, 0, 0, r * q);
    c.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const an = (i / 16) * TAU;
    c.fillStyle = rgba(G.pale, 0.5);
    circle(c, Math.cos(an) * r * 0.93, Math.sin(an) * r * 0.93, r * 0.022);
    c.fill();
  }
  // the wheel
  c.save();
  c.rotate(turn);
  c.strokeStyle = rgba(G.pale, 0.85);
  c.lineCap = 'round';
  c.lineWidth = r * 0.05;
  for (let i = 0; i < 3; i++) {
    const an = (i / 3) * Math.PI;
    c.beginPath();
    c.moveTo(-Math.cos(an) * r * 0.46, -Math.sin(an) * r * 0.46);
    c.lineTo(Math.cos(an) * r * 0.46, Math.sin(an) * r * 0.46);
    c.stroke();
  }
  c.lineWidth = r * 0.035;
  circle(c, 0, 0, r * 0.36);
  c.stroke();
  c.restore();
  const hub = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.15);
  hub.addColorStop(0, '#D8FFEF');
  hub.addColorStop(1, '#2AA57B');
  c.fillStyle = hub;
  circle(c, 0, 0, r * 0.13);
  c.fill();
  glow(c, 0, 0, r * 0.5, G.jade, 0.35 * v);
  c.restore();
}

// ---------------------------------------------------------------- the press

/** A printing press: a small machine with two rollers turning. Origin: its middle. */
export const PRESS = { w: 190, h: 120 };
export function press(c: Ctx, t: number, o: { a?: number; lit?: number } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.003) return;
  const { w, h } = PRESS;
  const v = o.lit ?? 1;
  c.save();
  c.globalAlpha *= a;
  haze(c, 0, 0, w * 0.9, h * 0.9, WARM.amber, 0.1 * v);
  shade(c, 0, 6, w * 0.7, h * 0.8, G.bg0, 0.6);
  const body = c.createLinearGradient(0, -h / 2, 0, h / 2);
  body.addColorStop(0, '#1C7C5B');
  body.addColorStop(0.5, '#11523D');
  body.addColorStop(1, '#0B3829');
  c.fillStyle = body;
  rr(c, -w / 2, -h / 2, w, h, 10);
  c.fill();
  const rim = c.createLinearGradient(0, -h / 2, 0, h / 2);
  rim.addColorStop(0, rgba(G.pale, 0.8));
  rim.addColorStop(1, rgba(G.line, 0.15));
  c.strokeStyle = rim;
  c.lineWidth = 1.3;
  c.stroke();
  // the window on its rollers
  c.fillStyle = '#04150F';
  rr(c, -w * 0.4, -h * 0.3, w * 0.8, h * 0.52, 7);
  c.fill();
  c.strokeStyle = rgba(G.pale, 0.18);
  c.lineWidth = 1;
  c.stroke();
  // the drum, turning: its bands of light run down it for ever
  const dx = -w * 0.33;
  const dy = -h * 0.22;
  const dw = w * 0.66;
  const dh = h * 0.36;
  c.save();
  rr(c, dx, dy, dw, dh, dh * 0.22);
  c.clip();
  const drum = c.createLinearGradient(0, dy, 0, dy + dh);
  drum.addColorStop(0, '#0E4533');
  drum.addColorStop(0.35, '#2FB486');
  drum.addColorStop(0.55, '#1C7C5B');
  drum.addColorStop(1, '#082B20');
  c.fillStyle = drum;
  c.fillRect(dx, dy, dw, dh);
  for (let i = 0; i < 4; i++) {
    const u = (((t * 0.55 + i / 4) % 1) + 1) % 1;
    const y = dy + dh * (0.5 - 0.5 * Math.cos(Math.PI * u));
    c.fillStyle = rgba(G.hot, 0.5 * Math.sin(Math.PI * u));
    c.fillRect(dx, y, dw, 1.6);
  }
  c.restore();
  c.strokeStyle = rgba(G.pale, 0.6);
  c.lineWidth = 1.1;
  rr(c, dx, dy, dw, dh, dh * 0.22);
  c.stroke();
  // the slot the notes come out of, and its lamp
  c.fillStyle = '#04150F';
  rr(c, -w * 0.28, h * 0.32, w * 0.56, h * 0.07, 3);
  c.fill();
  streak(c, 0, h * 0.355, w * 0.3, 5, WARM.gold, 0.55 * v);
  c.fillStyle = rgba(WARM.gold, 0.9 * v);
  circle(c, w * 0.4, -h * 0.38, 3);
  c.fill();
  glow(c, w * 0.4, -h * 0.38, 16, WARM.amber, 0.6 * v);
  c.restore();
}

// ---------------------------------------------------------------- a promise

/**
 * A promise: a card with nothing in it but its outline, whose dashes never stop moving. It is
 * owed, not held. Origin: its middle. `lit` fills it with light: then it is money.
 */
export function promise(c: Ctx, w: number, h: number, t: number, o: { a?: number; lit?: number; dim?: number; word?: string; sub?: string; size?: number; figures?: boolean } = {}) {
  const a = clamp(o.a ?? 1);
  if (a <= 0.003) return;
  const lit = clamp(o.lit ?? 0);
  const dim = clamp(o.dim ?? 0);
  const r = Math.min(h * 0.24, 14);
  c.save();
  c.globalAlpha *= a;
  haze(c, 0, 0, w * 0.8, h * 1.1, G.jade, (0.12 + 0.3 * lit) * (1 - 0.7 * dim));
  shade(c, 0, 0, w * 0.62, h * 0.8, G.bg0, 0.55 * (1 - lit));
  rr(c, -w / 2, -h / 2, w, h, r);
  c.fillStyle = rgba(G.bg0, 0.55 * (1 - lit));
  c.fill();
  if (lit > 0.01) {
    const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, rgba('#E9FFF6', lit));
    g.addColorStop(1, rgba('#7DEFC2', lit));
    c.fillStyle = g;
    c.fill();
    glow(c, 0, 0, Math.max(w, h) * 0.9, G.jade, 0.34 * lit);
  }
  c.fillStyle = rgba(G.jade, 0.07 * (1 - lit) * (1 - dim));
  c.fill();
  c.strokeStyle = rgba(hexMix(G.pale, G.dim, dim), (0.85 - 0.35 * dim) * (1 - 0.6 * lit));
  c.lineWidth = Math.max(1.2, h * 0.022);
  c.lineCap = 'butt';
  c.setLineDash([h * 0.16, h * 0.13]);
  c.lineDashOffset = -t * h * 0.22;
  c.stroke();
  c.setLineDash([]);
  if (o.word) {
    const fs = o.size ?? h * 0.42;
    c.font = o.figures ? `${lit > 0.5 ? 600 : 500} ${fs}px ${SANS}` : `420 ${fs}px ${SERIF}`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillStyle = hexMix(hexMix(G.ink, G.dim, dim), '#04251B', lit);
    c.fillText(o.word, 0, (o.sub ? -h * 0.04 : fs * 0.32) + (o.figures ? fs * 0.03 : 0));
    if (o.sub) tag(c, o.sub, 0, h * 0.3, hexMix(hexMix(G.pale, G.dim, dim), '#0B4A36', lit), 0.8, 'center', Math.max(10, h * 0.13));
  }
  c.restore();
}

/**
 * A line of light from one place to another, through a control point, with small lights
 * running along it the way it points: something owed, or something on its way.
 */
export function thread(
  c: Ctx,
  p: [x0: number, y0: number, qx: number, qy: number, x1: number, y1: number],
  t: number,
  o: { a?: number; color?: string; grown?: number; beads?: number; speed?: number; dashed?: boolean; head?: boolean; w?: number } = {},
) {
  const a = clamp(o.a ?? 1);
  const grown = clamp(o.grown ?? 1);
  if (a <= 0.003 || grown <= 0.003) return;
  const [x0, y0, qx, qy, x1, y1] = p;
  const color = o.color ?? G.pale;
  const pt = (u: number): [number, number] => {
    const v = 1 - u;
    return [v * v * x0 + 2 * v * u * qx + u * u * x1, v * v * y0 + 2 * v * u * qy + u * u * y1];
  };
  c.save();
  c.globalAlpha *= a;
  c.strokeStyle = rgba(color, 0.55);
  c.lineWidth = o.w ?? 1.6;
  c.lineCap = 'round';
  if (o.dashed) {
    c.setLineDash([9, 10]);
    c.lineDashOffset = -t * 22;
  }
  c.beginPath();
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const [x, y] = pt((i / N) * grown);
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  c.stroke();
  c.setLineDash([]);
  const [ex, ey] = pt(grown);
  if (o.head ?? true) {
    const [bx, by] = pt(Math.max(0, grown - 0.04));
    const an = Math.atan2(ey - by, ex - bx);
    c.strokeStyle = rgba(color, 0.9);
    c.lineWidth = (o.w ?? 1.6) * 1.2;
    c.beginPath();
    c.moveTo(ex - Math.cos(an - 0.5) * 15, ey - Math.sin(an - 0.5) * 15);
    c.lineTo(ex, ey);
    c.lineTo(ex - Math.cos(an + 0.5) * 15, ey - Math.sin(an + 0.5) * 15);
    c.stroke();
  }
  const n = o.beads ?? 3;
  const speed = o.speed ?? 0.22;
  for (let i = 0; i < n; i++) {
    const u = (((t * speed + i / n) % 1) + 1) % 1;
    if (u > grown) continue;
    const [x, y] = pt(u);
    const e = Math.sin(Math.PI * u) ** 0.6;
    glow(c, x, y, 26, color, 0.6 * e);
    glow(c, x, y, 9, G.hot, 0.9 * e);
  }
  c.restore();
}

// ---------------------------------------------------------------- words

/** A question mark of light, floating a little. Origin: its middle. */
export function ask(c: Ctx, size: number, t: number, a = 1, color = G.ink) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  const y = Math.sin(t * 1.3) * size * 0.05;
  glow(c, 0, y, size * 1.1, G.jade, 0.22);
  c.font = `420 ${size}px ${SERIF}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  c.fillText('?', 0, y + size * 0.34);
  c.restore();
}

// ---------------------------------------------------------------- all the money there is

/**
 * All the money in a country, as a field of small lights: 100 columns, so each column is one
 * percent of it. `light(col, row)` is how bright each is (0..1); `gold(col)` says which
 * columns are cash.
 */
export const FIELD = { x: 200, w: 1200, cols: 100, rows: 20, pitch: 12, h: 240, dot: 7.4 };
const STEPS = 16;
const GREENS = Array.from({ length: STEPS + 1 }, (_, k) => hexMix('#1B7D5A', G.hot, (k / STEPS) ** 1.4));
const GOLDS = Array.from({ length: STEPS + 1 }, (_, k) => hexMix('#9A6416', WARM.hot, (k / STEPS) ** 1.6));
export function field(c: Ctx, y: number, light: (col: number, row: number) => number, gold: (col: number) => boolean = () => false) {
  const { pitch, dot } = FIELD;
  const pad = (pitch - dot) / 2;
  c.save();
  const base = c.globalAlpha;
  for (let i = 0; i < FIELD.cols; i++) {
    const pal = gold(i) ? GOLDS : GREENS;
    for (let j = 0; j < FIELD.rows; j++) {
      const v = clamp(light(i, j));
      if (v <= 0.01) continue;
      c.globalAlpha = base * clamp(0.22 + v * 1.1);
      c.fillStyle = pal[Math.round(v * STEPS)];
      c.fillRect(FIELD.x + i * pitch + pad, y + j * pitch + pad, dot, dot);
    }
  }
  c.restore();
}
/** The x of the left edge of a column of the field. */
export const column = (col: number) => FIELD.x + col * FIELD.pitch;

export { lerp };
