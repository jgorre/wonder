import type { Scene } from '../../../src/engine/types';
import { about, account, bank, bar, bend, C, clamp, env, fade, figure, floor, FLOOR, glass, glow, haze, kept, label, lerp, lit, litWith, mirror, mote, motes, noise, numberOn, phone, plane, rise, seen, slab, soft, stream, TAU, text, thread, type Ctx, type Path, type View } from '../light';

/** Numbers in accounts, never still (as in 1.6). */
const alive = (i: number, j: number, t: number) => {
  const n = noise(i * 13 + j);
  return 0.3 + 0.12 * Math.sin(i * 0.19 + j * 0.6 - t * 1.4) + 0.6 * Math.max(0, Math.sin(n * TAU + t * (0.5 + n * 0.7))) ** 10;
};

// ---------------------------------------------------------------- 3.1: it pays, too

const YOURS = { x: 560, w: 280 };
const YOURS_ROOF = FLOOR - YOURS.w * 0.8 - 4;
const ME = { x: 1080, y: 300, h: 400 };
const ME_EDGE = ME.x - ME.h * 0.25 - 3;
const PROMISE = bend(YOURS.x + YOURS.w * 0.34, YOURS_ROOF, 830, 80, ME_EDGE, numberOn(ME.y, ME.h));
const OTHER = { x: 1440, w: 164 };
const owing = [
  { x: 122, y: 214, s: 1.9 },
  { x: 204, y: 416, s: 2.1 },
].map((b, i) => ({ ...b, path: bend(b.x + 13 * b.s, b.y, 300, b.y - 96 + i * 150, YOURS.x - YOURS.w / 2 - 8, 404 + i * 44) }));

// ---------------------------------------------------------------- 3.2 and 3.4: both flows

const HALL = { x: 800, w: 250 };
const side = (s: number, i: number): [number, number] => [HALL.x + s * (HALL.w / 2 + 8), 398 + i * 30];
/** The people with money in their accounts: the bank's promises go out to them. */
const savers = [
  { x: 150, y: 250, s: 1.7 },
  { x: 356, y: 322, s: 2 },
  { x: 136, y: 414, s: 1.9 },
  { x: 372, y: 486, s: 1.7 },
].map((p, i) => ({ ...p, path: bend(...side(-1, i), lerp(HALL.x, p.x, 0.5), Math.min(p.y, 398 + i * 30) - 56, p.x + 13 * p.s, p.y) }));
/** The people with loans: their promises come in. */
const debtors = savers.map((p, i) => {
  const x = 1600 - p.x;
  return { ...p, x, path: bend(x - 13 * p.s, p.y, lerp(HALL.x, x, 0.5), Math.min(p.y, 398 + i * 30) - 56, ...side(1, i)) };
});
function flows(c: Ctx, t: number, ins: (i: number) => number, outs: (i: number) => number) {
  savers.forEach((p, i) => {
    thread(c, p.path, t + i * 1.9, { a: 0.9 * ins(i), to: ins(i), fine: 0.8, beads: 2, flow: 0.2, bead: 0.7 });
    account(c, p.x, p.y, p.s, ins(i));
  });
  debtors.forEach((p, i) => {
    thread(c, p.path, t + i * 2.3, { a: 0.95 * outs(i), to: outs(i), fine: 0.95, beads: 3, flow: 0.2, tone: 0.75, bead: 1.8 });
    account(c, p.x, p.y, p.s, outs(i));
  });
}

/** What the bank pays, and what it charges, side by side. */
const PAIR = { floor: 284, w: 88, pays: 46, charges: 184 };
function pair(c: Ctx, t: number, o: { pays: number; charges: number; gap: number; name: string; fees?: number; a?: number }) {
  const { floor: y, w } = PAIR;
  const [x0, x1] = [lerp(652, 708, o.gap), lerp(860, 804, o.gap)];
  const [h0, h1] = [PAIR.pays * o.pays, PAIR.charges * o.charges];
  fade(c, o.a ?? 1, () => {
    const g = c.createLinearGradient(x0 - 60, 0, x1 + w + 60, 0);
    g.addColorStop(0, 'rgba(125,242,191,0)');
    g.addColorStop(0.5, 'rgba(125,242,191,0.3)');
    g.addColorStop(1, 'rgba(125,242,191,0)');
    c.fillStyle = g;
    c.fillRect(x0 - 60, y, x1 + w + 120 - x0, 1);
    bar(c, x0, y - h0, w, h0, { hot: lerp(0.5, 0.3, o.gap) });
    // of what it charges, the part it does not pay on: that is the bank's
    const low = Math.min(h1, PAIR.pays);
    bar(c, x1, y - low, w, low, { hot: lerp(0.5, 0.3, o.gap) });
    if (h1 > low) bar(c, x1, y - h1, w, h1 - low - 3 * o.gap, { hot: lerp(0.5, 0.9 + 0.1 * Math.sin(t * 1.9), o.gap) });
    label(c, 'pays', x0 + w / 2, y + 24, o.pays, { size: 21 });
    label(c, 'charges', x1 + w / 2, y + 24, o.charges, { size: 21 });
    fade(c, o.gap, () => {
      c.save();
      c.strokeStyle = C.pale;
      c.lineWidth = 1.4;
      c.globalAlpha *= 0.75;
      c.beginPath();
      for (const yy of [y - PAIR.pays - 1.5, y - PAIR.charges]) {
        c.moveTo(x1 + w + 12, yy);
        c.lineTo(x1 + w + 30, yy);
      }
      c.moveTo(x1 + w + 30, y - PAIR.pays - 1.5);
      c.lineTo(x1 + w + 30, y - PAIR.charges);
      c.stroke();
      c.restore();
      label(c, o.name, x1 + w + 46, y - (PAIR.pays + PAIR.charges) / 2, 1, { size: 28, col: C.pale, align: 'left' });
    });
    const fees = o.fees ?? 0;
    if (fees > 0) {
      bar(c, x1, y - PAIR.charges - 4 - 26 * fees, w, 26 * fees, { hot: 1 });
      label(c, 'fees', x1 + w + 46, y - PAIR.charges - 18, fees, { size: 24, col: C.pale, align: 'left' });
    }
  });
}

// ---------------------------------------------------------------- 3.3: a few percent of everything

const VAST: View = { near: 566, far: 336, pinch: 0.8 };
const SUM = { x: 800, y: 176 };
const skim = Array.from({ length: 420 }, (_, i) => {
  const n = (k: number) => noise(i * 19 + k);
  return { u: n(1), v: n(2), every: 2.6 + n(3) * 1.8, off: n(4), r: 3 + n(5) * 4.4, sway: (n(6) - 0.5) * 220 };
});

/** Chapter 3: How a bank earns its living */
export const ch3: Record<string, Scene> = {
  // The bank charges interest: it comes in on every borrower's promise. And it pays some, too: a
  // little goes along its own promise to you, so that you stay and do not go to the bank next door.
  '3.1': lit((c, t, P, f) => {
    const a = rise(t, 0.1, 0.9);
    const you = rise(t, P.at(1, 0) - 0.2, 0.9);
    const pays = P.at(1, 0.1);
    const next = rise(t, P.at(1, 0.6), 1);
    const lure = rise(t, P.at(1, 0.66), 0.9) * (1 - rise(t, P.at(1, 0.9), 1.3));
    const ny = numberOn(ME.y, ME.h);
    const got = Math.max(0, Math.floor((t - pays - 2.3) / 1.15) + 1);
    const mine = 9 * (1 - Math.exp(-got / 7));
    const things = (g: Ctx) => {
      bank(g, YOURS.x, FLOOR, YOURS.w, { a });
      bank(g, OTHER.x, FLOOR, OTHER.w, { a: next, on: 0.3 });
      phone(g, ME.x, ME.y, ME.h, { a: you, bare: true, shine: 0.5 + 0.4 * Math.sin(t * 1.7) });
    };
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.2);
    // what it charges: in, on every loan
    owing.forEach((b, i) => {
      thread(c, b.path, t + i * 2.3, { a: 0.95 * a, to: rise(t, 0.3 + i * 0.25, 1.2), fine: 0.95, beads: 3, flow: 0.2, tone: 0.75, bead: 1.8 });
      account(c, b.x, b.y, b.s, rise(t, 0.2 + i * 0.25, 0.8));
    });
    label(c, 'borrowers', 160, FLOOR + 36, rise(t, 0.5, 0.8), { size: 24, col: C.pale });
    things(c);
    kept(c, YOURS.x, YOURS_ROOF, 10 * a, t, 0.5);
    label(c, 'interest', YOURS.x, YOURS_ROOF - 92, rise(t, 0.6, 0.8), { size: 24, col: C.pale });
    label(c, 'your bank', YOURS.x, FLOOR + 36, rise(t, 0.5, 0.8), { size: 24, col: C.pale });
    // your account: the bank's promise to you, as it was
    thread(c, PROMISE, t, { a: you, to: rise(t, P.at(1, 0) - 0.1, 1.3), beads: 0, fine: 1.1 });
    fade(c, you, () => {
      label(c, 'your account', ME.x, ME.y - ME.h * 0.2, 0.95, { size: 20 });
      figure(c, '2,000', ME.x, ny, ME.h * 0.14, { glow: 0.8 });
      // the little it pays you
      for (let k = 0; k < Math.ceil(mine); k++) slab(c, ME.x - 30, ME.y + ME.h * 0.2 - k * 5.6, 60, 3.8, { r: 1.5, a: clamp(mine - k), air: 0 });
      haze(c, ME.x, ME.y + ME.h * 0.2 - mine * 2.8, 60, 22 + mine * 3, C.jade, 0.3 * clamp(mine));
      label(c, 'interest', ME.x, ME.y + ME.h * 0.2 + 26, clamp(mine), { size: 18 });
    });
    label(c, 'you', ME.x, FLOOR + 36, you, { size: 24, col: C.pale });
    stream(t, pays, 1.15, 2.3, (u) => {
      const E = soft(u);
      const [x, y] = u < 0.86 ? PROMISE(E / 0.86 > 1 ? 1 : soft(u / 0.86)) : [lerp(ME_EDGE, ME.x, soft((u - 0.86) / 0.14)), lerp(ny, ME.y + ME.h * 0.2 - mine * 5.6, soft((u - 0.86) / 0.14))];
      glow(c, x, y, 20, C.mint, 0.8 * env(u, 0.1));
      glow(c, x, y, 6.5, C.white, env(u, 0.1));
    });
    // the bank next door
    label(c, 'another bank', OTHER.x, FLOOR + 36, next, { size: 24 });
    thread(c, bend(ME.x + ME.h * 0.25 + 3, ny + 40, 1290, 250, OTHER.x, FLOOR - OTHER.w * 0.8 - 4), t, { a: 0.7 * lure, fine: 0.8, beads: 1, flow: 0.2, lost: true });
  }),

  // Both flows of interest, side by side: a little out to the accounts, more in from the loans.
  // The two are measured against each other; the difference is the bank's. Fees add a little on top.
  '3.2': lit((c, t, P, f) => {
    const out = P.at(0, 0.12);
    const inn = P.at(0, 0.55);
    const gap = rise(t, P.at(1, 0.05), 1.2);
    const fee = P.at(2, 0.05);
    const things = (g: Ctx) => bank(g, HALL.x, FLOOR, HALL.w, { a: rise(t, 0.1, 0.9) });
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.2);
    flows(
      c,
      t,
      (i) => rise(t, out - 0.5 + i * 0.22, 1.1),
      (i) => rise(t, inn - 0.5 + i * 0.22, 1.1),
    );
    things(c);
    label(c, 'accounts', 250, FLOOR + 36, rise(t, out, 0.8), { size: 24, col: C.pale });
    label(c, 'loans', 1350, FLOOR + 36, rise(t, inn, 0.8), { size: 24, col: C.pale });
    const fees = Math.max(0, Math.floor((t - fee - 2) / 0.8) + 1);
    pair(c, t, { pays: rise(t, out + 0.9, 1.2), charges: rise(t, inn + 0.9, 1.4), gap, name: 'the difference', fees: 1 - Math.exp(-fees / 2.5) });
    // fees: for cards, and for sending money
    const [fx, fy] = [1262, 62];
    fade(c, rise(t, fee, 0.8), () => {
      slab(c, fx - 44, fy - 28, 88, 56, { r: 9, on: 0.8, air: 0.5 });
      c.fillStyle = '#0A3A2B';
      c.fillRect(fx - 44, fy - 14, 88, 11);
      label(c, 'cards', fx + 64, fy, 1, { size: 22, align: 'left' });
      const way: Path = (u) => [fx - 36 + 72 * u, fy + 84 - Math.sin(u * Math.PI) * 16];
      account(c, fx - 36, fy + 84, 0.85);
      account(c, fx + 36, fy + 84, 0.85);
      thread(c, way, t, { fine: 0.5, beads: 1, flow: 0.5, a: 0.8 });
      label(c, 'transfers', fx + 64, fy + 84, 1, { size: 22, align: 'left' });
    });
    stream(t, fee + 0.5, 0.8, 1.5, (u, k) => {
      const E = soft(u);
      const y0 = fy + (k % 2) * 84;
      glow(c, lerp(fx - 60, 804 + PAIR.w / 2, E), lerp(y0, PAIR.floor - PAIR.charges - 12, E) - Math.sin(E * Math.PI) * 26, 16, C.mint, 0.8 * env(u, 0.15));
      glow(c, lerp(fx - 60, 804 + PAIR.w / 2, E), lerp(y0, PAIR.floor - PAIR.charges - 12, E) - Math.sin(E * Math.PI) * 26, 5, C.white, env(u, 0.15));
    });
  }),

  // The gap is small. Then all the money there is comes up under it: from every part of it a
  // speck rises, and together they are something enormous.
  '3.3': litWith(
    (ctx) => {
      const [amount = '', span = ''] = (ctx.shot.label ?? '').split(' · ');
      return (c, t, P) => {
        const vast = rise(t, P.at(1, 0) - 0.3, 1.4);
        const up = P.at(1, 0.12);
        const told = rise(t, P.at(2, 0.05), 0.9);
        const sum = rise(t, P.at(2, 0.5), 1.2);
        const grown = rise(t, up + 0.8, 7);
        // the gap, as it was left
        about(c, SUM.x, PAIR.floor - 60, { s: lerp(1, 0.5, vast), dy: -20 * vast }, () => pair(c, t, { pays: 1, charges: 1, gap: 1, name: 'the gap', a: (1 - vast) * rise(t, 0, 0.3) }));
        // all the money there is
        fade(c, vast, () => {
          glass(c, VAST);
          plane(c, VAST, (i, j) => alive(i, j, t) * vast);
        });
        // a few percent of every part of it, rising
        motes(c);
        for (const [i, m] of skim.entries()) {
          const d = t - up - m.off * m.every;
          if (d < 0) continue;
          const u = (d % m.every) / m.every;
          const E = u * u * (3 - 2 * u);
          const [x0, y0] = seen(VAST, m.u, m.v);
          const x = lerp(x0, SUM.x, E ** 1.5) + Math.sin(u * Math.PI) * m.sway * (1 - E);
          const y = lerp(y0, SUM.y, E) - Math.sin(u * Math.PI) * 26;
          mote(c, x, y, m.r * lerp(1, 0.6, E), clamp(u / 0.12) * clamp((1 - u) / 0.1) * (0.7 + 0.3 * Math.sin(t * 3 + i)));
        }
        c.restore();
        // what it comes to
        haze(c, SUM.x, SUM.y, 150 + 250 * grown, 70 + 60 * grown, C.jade, 0.5 * grown);
        glow(c, SUM.x, SUM.y, 60 + 40 * grown, C.mint, 0.5 * grown * (1 - 0.75 * sum) * (0.85 + 0.15 * Math.sin(t * 1.6)));
        text(c, span, SUM.x, SUM.y - 76, 24, { a: told, col: C.soft, track: 0.22, weight: 600 });
        figure(c, amount, SUM.x, SUM.y, 78, { a: sum, glow: 0.5 });
      };
    },
    { light: [800, 200] },
  ),

  // The same bank, the same two flows. But it does not stand quite true, and one of its lights
  // is not steady.
  '3.4': lit((c, t, P, f) => {
    const off = rise(t, P.at(0, 0.3), 2.4);
    const tip = off * (0.022 + 0.012 * Math.sin((t - P.at(0, 0.3)) * 0.9));
    const falter = off * (0.6 + 0.2 * Math.sin(t * 2.3) + 0.14 * Math.sin(t * 3.7 + 1));
    const things = (g: Ctx) =>
      about(g, HALL.x - HALL.w / 2, FLOOR, { turn: tip }, () => {
        bank(g, HALL.x, FLOOR, HALL.w, { weak: falter });
      });
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.2);
    flows(c, t, () => 1, () => 1);
    things(c);
    label(c, 'accounts', 250, FLOOR + 36, 1, { size: 24, col: C.pale });
    label(c, 'loans', 1350, FLOOR + 36, 1, { size: 24, col: C.pale });
  }),
};
