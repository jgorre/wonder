import type { Scene } from '../../../src/engine/types';
import { about, account, ask, bank, bend, C, clamp, env, fade, figure, floor, FLOOR, glow, haze, house, label, lerp, lit, litWith, mirror, mote, motes, noise, numberOn, phone, plate, ring, rise, soft, stream, text, thread, type Ctx, type Path } from '../light';

/** Many faint lines of light at once: a crowd's promises, too many to draw one by one. */
function strands(c: Ctx, paths: Path[], a: (i: number) => number, lw = 1.2) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = C.mint;
  c.lineWidth = lw;
  paths.forEach((p, i) => {
    const k = a(i);
    if (k <= 0.004) return;
    c.globalAlpha = clamp(k);
    c.beginPath();
    for (let n = 0; n <= 18; n++) {
      const [x, y] = p(n / 18);
      if (n) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
  });
  c.restore();
}

// ---------------------------------------------------------------- 5.1: everyone on the same day

const TILL = { x: 890, w: 230 };
/** What the bank has at the central bank: a strip of glass over its roof, in `n` pieces of light. */
const READY = { x: 890, y: 300, w: 240, h: 36, n: 10 };
const crowd = Array.from({ length: 30 }, (_, i) => {
  const [row, k] = [Math.floor(i / 6), i % 6];
  const [x, y] = [84 + k * 92 + (row % 2) * 46, 138 + row * 86];
  return { x, y, row, k, path: bend(TILL.x - TILL.w / 2 - 8, 404 + row * 14, lerp(TILL.x, x, 0.5), y - 60 + row * 10, x + 15, y) };
});
const lent = [
  { x: 1236, y: 196, w: 58 },
  { x: 1452, y: 262, w: 64 },
  { x: 1292, y: 372, w: 60 },
  { x: 1478, y: 470, w: 58 },
].map((h, i) => ({ ...h, path: bend(h.x - h.w * 0.5, h.y - h.w * 0.3, lerp(TILL.x, h.x, 0.5), h.y - 110, TILL.x + TILL.w / 2 + 8, 404 + i * 26) }));

// ---------------------------------------------------------------- 5.2: a run

const SOUND = { x: 1296, w: 270 };
const START = { x: 228, y: 292 };
const field = Array.from({ length: 54 }, (_, i) => {
  const [row, k] = [Math.floor(i / 9), i % 9];
  const [x, y] = [90 + k * 92 + (row % 2) * 46, 124 + row * 84];
  return { x, y, far: Math.hypot(x - START.x, y - START.y), path: bend(SOUND.x - SOUND.w / 2 - 6, 400 + row * 16, lerp(SOUND.x, x, 0.5), y - 70 + row * 12, x + 14, y) };
});

// ---------------------------------------------------------------- 5.3: in a day

const SVB = { x: 800, w: 280 };
const SVB_TOP = FLOOR - SVB.w * 0.8;
const taps = [0, 1, 2, 3, 4, 5].flatMap((i) =>
  [-1, 1].map((s) => {
    const [x, y] = [800 + s * (320 + (i % 3) * 150), 286 + Math.floor(i / 3) * 176 + ((i % 3) - 1) * 16];
    return { x, y, s, path: bend(800 + s * SVB.w * 0.42, FLOOR - 40 - (i % 3) * 30, lerp(800, x, 0.55), y - 90, x - s * 34, y) };
  }),
);

/** Chapter 5: Everyone at once */
export const ch5: Record<string, Scene> = {
  // Everyone asks for their money on the same day, and goes on asking. What the bank has at the
  // central bank, a small strip of light over its roof, goes out piece by piece. Its loans are still
  // far off: homes at the ends of slow threads, and their light comes back over years.
  '5.1': lit((c, t, P, f) => {
    const a = rise(t, 0.1, 0.9);
    const call = P.at(0, 0);
    const has = rise(t, 0.2, 0.9);
    const drain = P.at(0, 0.3);
    const left = READY.n * (1 - clamp((t - drain) / (P.at(0, 1) + 0.3 - drain)));
    const loans = rise(t, P.at(1, 0.45), 1.1);
    const things = (g: Ctx) => bank(g, TILL.x, FLOOR, TILL.w, { a });
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.2);
    // the bank's promises, one to each of them
    const pulls = crowd.map((_, i) => rise(t, call + noise(i) * 0.5, 0.5));
    crowd.forEach((p, i) => thread(c, p.path, t, { a: a * (0.34 + 0.5 * pulls[i]), to: rise(t, 0.2 + p.row * 0.08, 1.1), beads: 0, fine: 0.5, root: 0.4 }));
    crowd.forEach((p, i) => {
      const pull = pulls[i];
      account(c, p.x, p.y, 1.25, rise(t, 0.2 + noise(i + 40) * 0.5, 0.7), lerp(0.75, 1, pull));
      // the call
      if (pull > 0) stream(t, call + noise(i) * 0.9, 1.2 + noise(i + 7) * 0.5, 1.1, (u) => ring(c, p.x, p.y, 16 + 26 * u, (1 - u) * 0.7 * pull, 1.8));
    });
    things(c);
    // its balance at the central bank: it drains, and nothing fills it again
    fade(c, has, () => {
      const [w, h] = [READY.w / READY.n, READY.h];
      plate(c, READY.x, READY.y, READY.w + 14, h + 14, { r: 10, edge: 0.34 });
      const x = READY.x - READY.w / 2;
      glow(c, x + (w * left) / 2, READY.y, 54 + 6 * left, C.jade, 0.5 * clamp(left));
      for (let i = 0; i < READY.n; i++)
        fade(c, clamp(left - i) * (0.8 + 0.12 * Math.sin(t * 1.4 + i)), () => {
          c.fillStyle = C.mint;
          c.fillRect(x + i * w + 3, READY.y - h / 2 + 3, w - 6, h - 6);
        });
      label(c, 'at the central bank', READY.x, READY.y - 46, 1, { size: 24, col: C.pale });
    });
    // what it has lent
    lent.forEach((h, i) => {
      const on = rise(t, P.at(1, 0.45) + i * 0.2, 1);
      thread(c, h.path, t * 0.16 + i * 9, { a: on, to: on, tone: 0.75, fine: 0.9, beads: 1, flow: 0.16, bead: 1.4 });
      house(c, h.x, h.y, h.w, { a: on });
    });
    label(c, 'loans', 1372, FLOOR + 36, loans, { size: 24, col: C.pale });
    label(c, 'not paid back for years', 1372, FLOOR + 68, rise(t, P.at(1, 0.8), 0.9), { size: 21 });
  }),

  // The bank is sound. But one person is afraid, and the fear crosses the crowd faster than
  // anything else moves. They all reach for their money, and that alone brings the bank down.
  '5.2': litWith((ctx) => {
    const name = (ctx.shot.label ?? '').split(' · ')[0];
    return (c, t, P, f) => {
      const a = rise(t, 0.1, 0.9);
      const from = P.at(0, 0.18);
      const reach = Math.max(0, t - from) * 460;
      const rush = P.at(0, 0.55);
      const fall = rise(t, P.at(1, 0.12), 2.8);
      const sway = fall * (0.07 + 0.008 * Math.sin(t * 1.3));
      const things = (g: Ctx) => about(g, SOUND.x + SOUND.w / 2, FLOOR, { turn: sway, dy: fall * 22 }, () => bank(g, SOUND.x, FLOOR, SOUND.w, { a, on: lerp(1, 0.2, fall) }));
      const fear = (far: number) => clamp((reach - far) / 70);
      floor(c, FLOOR);
      mirror(c, f, FLOOR, things, 0.2);
      // the fear itself
      for (let k = 0; k < 3; k++) ring(c, START.x, START.y, reach - k * 46, 0.34 * (1 - k * 0.3) * clamp(reach / 80) * clamp(1 - reach / 1500), 2.4 - k * 0.5);
      // their promises, pulled tight
      strands(
        c,
        field.map((p) => p.path),
        (i) => 0.3 * fear(field[i].far) * rise(t, rush + noise(i) * 0.8, 0.6),
      );
      field.forEach((p, i) => {
        const afraid = fear(p.far);
        const dx = afraid * Math.sin(t * 9 + i * 2.1) * 2.2;
        account(c, p.x + dx, p.y, 1.25, rise(t, 0.15 + noise(i + 40) * 0.5, 0.7), lerp(0.62, 1, afraid));
        if (afraid > 0) stream(t, from + p.far / 460 + noise(i) * 0.3, 1 + noise(i + 7) * 0.5, 0.95, (u) => ring(c, p.x + dx, p.y, 16 + 24 * u, (1 - u) * 0.6, 1.6));
      });
      // out it goes
      motes(c);
      stream(t, rush + 0.4, 0.045, 1.25, (u, k) => {
        const p = field[Math.floor(noise(k * 3 + 1) * field.length)];
        if (fear(p.far) < 1) return;
        const thin = 1 - 0.8 * rise(k * 0.045 + rush + 0.4, P.at(1, 0.12) + 1.2, 2.4);
        if (noise(k + 900) > thin) return;
        const [x, y] = p.path(soft(u));
        mote(c, x, y, 9, env(u, 0.14));
      });
      c.restore();
      things(c);
      figure(c, name, SOUND.x - 30, 196, 64, { a: rise(t, P.at(2, 0.25), 0.9), glow: 0.5 });
    };
  }),

  // Silicon Valley Bank, 2023. The news goes round its customers; a few taps on each phone; and
  // its light drains away, from the top down, in a day.
  '5.3': litWith((ctx) => {
    const [name = '', year = '', sum = ''] = (ctx.shot.label ?? '').split(' · ');
    const [amount, span] = sum.includes(' IN ') ? [sum.slice(0, sum.indexOf(' IN ')), sum.slice(sum.indexOf(' IN ') + 1)] : [sum, ''];
    return (c, t, P, f) => {
      const a = rise(t, 0.1, 0.9);
      const news = P.at(1, 0.12);
      const drain = P.at(2, 0.08);
      const gone = rise(t, drain, P.at(2, 0.95) - drain);
      const level = 1 - 0.88 * gone + 0.012 * Math.sin(t * 1.7) * gone;
      const line = lerp(FLOOR, SVB_TOP, level);
      const things = (g: Ctx) => {
        bank(g, SVB.x, FLOOR, SVB.w, { a, on: 0.16 });
        g.save();
        g.beginPath();
        g.rect(SVB.x - SVB.w, line, SVB.w * 2, FLOOR - line + 6);
        g.clip();
        bank(g, SVB.x, FLOOR, SVB.w, { a });
        g.restore();
      };
      floor(c, FLOOR);
      mirror(c, f, FLOOR, things, 0.2);
      // the news goes round
      stream(t, news, 1.4, 2.8, (u) => ring(c, SVB.x, FLOOR - 110, 130 + 640 * u, env(u, 0.3) * 0.3 * (1 - 0.6 * gone), 2));
      strands(
        c,
        taps.map((p) => p.path),
        (i) => 0.4 * rise(t, drain + noise(i) * 0.9, 0.6),
        1.4,
      );
      things(c);
      // where its light stands now
      fade(c, gone * (1 - gone) * 4, () => glow(c, SVB.x, line, SVB.w * 0.5, C.mint, 0.25));
      taps.forEach((p, i) => {
        const heard = rise(t, news + 0.3 + Math.abs(p.x - 800) / 460, 0.5);
        account(c, p.x, p.y, 2.5, rise(t, 0.3 + i * 0.05, 0.8), lerp(0.25, 1, heard));
        // a few taps
        stream(t, drain + noise(i) * 1.1, 1.3 + noise(i + 9) * 0.8, 1.1, (u) => ring(c, p.x, p.y, 20 + 44 * u, (1 - u) * 0.75, 2));
      });
      // and it goes
      motes(c);
      stream(t, drain + 0.3, 0.05, 1.3, (u, k) => {
        if (noise(k + 300) > 1 - 0.75 * rise(k * 0.05 + drain + 0.3, P.at(2, 0.8), 2.5)) return;
        const [x, y] = taps[Math.floor(noise(k * 5 + 2) * taps.length)].path(soft(u));
        mote(c, x, y, 10, env(u, 0.14));
      });
      c.restore();
      text(c, `${name} · ${year}`, 800, 74, 24, { a: rise(t, P.at(0, 0.2), 0.9), col: C.soft, track: 0.22, weight: 600 });
      figure(c, amount, 800, 150, 72, { a: rise(t, P.at(2, 0.42), 1), glow: 0.5 });
      text(c, span, 800, 214, 24, { a: rise(t, P.at(2, 0.6), 0.9), col: C.soft, track: 0.22, weight: 600 });
    };
  }),

  // The next morning. Its light is out. Nothing moves but the dust, and the day coming up.
  '5.4': lit(
    (c, t, P, f) => {
      const up = 1 - Math.exp(-t / 9);
      const things = (g: Ctx) => bank(g, 800, FLOOR, 400, { on: 0.1 });
      // morning, low and slow
      haze(c, 800, FLOOR + 6, 900, 120 + 70 * up, C.jade, 0.14 + 0.2 * up + 0.02 * Math.sin(t * 0.5));
      haze(c, 800, FLOOR + 4, 620, 34 + 16 * up, C.mint, 0.1 + 0.14 * up);
      floor(c, FLOOR, 800, 0.7);
      mirror(c, f, FLOOR, things, 0.14);
      things(c);
      const told = rise(t, P.at(0, 0.5), 1);
      plate(c, 800, FLOOR - 170, 220, 62, { a: told, edge: 0.4 });
      label(c, 'shut down', 800, FLOOR - 170, told, { size: 30, col: C.soft });
      // dust
      motes(c);
      for (let i = 0; i < 46; i++) {
        const n = (k: number) => noise(i * 23 + k);
        const u = (t / (26 + n(1) * 22) + n(2)) % 1;
        mote(c, lerp(-40, 1640, u), 130 + n(3) * 400 + Math.sin(t * 0.3 + i) * 14, 3 + n(4) * 5, env(u, 0.1) * (0.35 + 0.3 * Math.sin(t * 0.7 + i * 2)));
      }
      c.restore();
    },
    { light: [800, 520] },
  ),

  // Back to your own number, from Chapter 1. The promise behind it leads to a bank like that one.
  '5.5': lit((c, t, P, f) => {
    const [X, Y, HH] = [640, 296, 452];
    const ny = numberOn(Y, HH);
    const q = rise(t, P.at(0, 0.45), 1.2);
    const bob = Math.sin(t * 1.1) * 5;
    const waver = 0.5 + 0.3 * Math.sin(t * 1.9) + 0.2 * Math.sin(t * 3.1 + 1);
    const things = (g: Ctx) => {
      about(g, X, Y, { dy: bob }, () => phone(g, X, Y, HH, { a: rise(t, 0.1, 0.9), shine: waver }));
      bank(g, 1296, FLOOR, 200, { a: rise(t, P.at(0, 0.1), 1.2), on: 0.34, weak: 0.5 + 0.3 * Math.sin(t * 2.3) });
    };
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.3);
    thread(c, bend(X + HH * 0.25 + 4, ny + bob, 1010, 70, 1296, FLOOR - 166), t, { a: 0.9 * rise(t, P.at(0, 0.15), 1), to: rise(t, P.at(0, 0.15), 1.6), beads: 2, flow: 0.2, lost: true });
    things(c);
    label(c, 'your bank', 1296, FLOOR + 36, rise(t, P.at(0, 0.2), 1), { size: 24 });
    ask(c, 1010, 318, 150, t, q);
  }),
};
