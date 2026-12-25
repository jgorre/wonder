import { put, sprite } from '../../../src/engine/house';
import type { Scene } from '../../../src/engine/types';
import { about, account, ask, bank, bar, bend, C, clamp, curtain, env, fade, floor, FLOOR, glow, haze, label, lerp, lit, litWith, mirror, mote, motes, noise, numberOn, phone, pillar, ring, rise, slab, soft, stream, text, thread, type Ctx, type Path } from '../light';

/**
 * Chapter 5 is one picture, built up from the front to the back:
 *   in front      you, your bank, and its promise to you (the picture 4.6 left)
 *   behind that   deposit insurance: a curtain of threads of light, as high as its limit
 *   behind all    the central bank: a hall wider than the picture, behind every bank at once
 */

/** The name of a layer, as the script labels it. */
const named = (c: Ctx, str: string, a: number) => text(c, str, 96, 66, 30, { a, col: C.pale, track: 0.2, weight: 600, align: 'left' });

// ---------------------------------------------------------------- in front: you and your bank (as 4.6 left them)

const [X, Y, HH] = [640, 296, 452];
const NY = numberOn(Y, HH);
const EDGE = X + HH * 0.25 + 4;
const BANK = { x: 1296, w: 200 };
const ROOF = FLOOR - 166;
/** Your bank's promise to you. */
const mine = (bob: number): Path => bend(BANK.x, ROOF, 1010, 70, EDGE, NY + bob);
const SAID = [1010, 238] as const;

// ---------------------------------------------------------------- behind it: deposit insurance

/** The curtain's rim: the limit. */
const LIMIT = FLOOR - 150;
const veil = (c: Ctx, t: number, o: { a?: number; lit?: number; dash?: number }) => curtain(c, 40, 1560, LIMIT, FLOOR, t, o);
/** Its promise to you: a thread of its own, from the curtain, on the other side of you from your bank's. */
const second = (bob: number): Path => bend(176, LIMIT, 318, 96, 2 * X - EDGE, NY - 24 + bob);

// ---------------------------------------------------------------- behind everything: the central bank

const HALL = { x: 800, w: 1840, top: 122, base: FLOOR - 4, xs: [-120, 110, 340, 570, 800, 1030, 1260, 1490, 1720], pw: 58 };
/**
 * The bank for banks: a hall of pillars of light, far back, and wider than the picture. Its
 * pillars are lost towards the floor, as something a long way off is. `on`: how brightly it is lit.
 */
function hall(c: Ctx, f: { k: number }, a: number, on: number) {
  if (a <= 0.004) return;
  const { x, w, top, base, xs, pw } = HALL;
  const [y, h] = [top + 60, base - top - 60];
  // (one pillar, painted once: its light, and the dark it is lost in)
  const one = sprite('bank-hall-pillar', Math.max(0.6, Math.min(2, f.k)), [-pw * 1.5, 0, pw * 3, h], (g) => {
    pillar(g, -pw / 2, 0, pw, h, { on: 0.62 });
    g.globalCompositeOperation = 'destination-in';
    const lost = g.createLinearGradient(0, 0, 0, h);
    lost.addColorStop(0, 'rgba(0,0,0,1)');
    lost.addColorStop(0.45, 'rgba(0,0,0,0.6)');
    lost.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lost;
    g.fillRect(-pw * 1.5, 0, pw * 3, h);
  });
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, x, lerp(top, base, 0.3), w * 0.46, (base - top) * 0.6, C.deep, 0.8 * on);
  fade(c, on / 0.46, () => {
    for (const px of xs) {
      c.save();
      c.translate(px, y);
      put(c, one);
      c.restore();
    }
  });
  slab(c, x - w * 0.48, top + 30, w * 0.96, 30, { r: 3, on, air: 0.4 });
  slab(c, x - w / 2, top, w, 30, { r: 3, on, air: 0.3 });
  c.restore();
}
const UNDER = HALL.top + 58;

// ---------------------------------------------------------------- 5.2: up to a limit

const most = [52, 88, 36, 70, 112, 96, 44, 80, 124, 60, 102, 48].map((h, i) => ({ h, x: 236 + i * 48, w: 32 }));
const theirs = [412, 356, 426, 388, 348, 410, 372].map((h, i) => ({ h, x: 1056 + i * 60, w: 38 }));

// ---------------------------------------------------------------- 5.3: behind every bank at once

const ROW = { xs: [200, 480, 800, 1120, 1400], w: 150 };
const ROOFS = FLOOR - ROW.w * 0.8 - 4;
/** What the central bank stands ready with: a thread to every bank, all from one place. */
const ready = ROW.xs.map((x) => bend(HALL.x, UNDER, lerp(HALL.x, x, 0.72), UNDER + 4, x, ROOFS));
const ONE = 2;
const askers = ([[664, 300], [640, 452], [936, 300], [960, 452]] as const).map(([x, y]) => {
  const side = x < 800 ? -1 : 1;
  return { x, y, path: bend(800 + side * 52, ROOFS, 800 + side * 96, y - 78, x - side * 26, y) };
});

// ---------------------------------------------------------------- 5.5: the web

const HUB: [number, number] = [X, 300];
const web = (() => {
  const nodes: [number, number][] = [HUB];
  for (let row = 0; row < 7; row++)
    for (let k = 0; k < 12; k++) {
      const i = row * 12 + k;
      const [x, y] = [68 + (k + 0.5 + (noise(i * 7 + 1) - 0.5) * 0.74) * 122, 28 + (row + 0.5 + (noise(i * 7 + 2) - 0.5) * 0.74) * 84];
      if (Math.hypot(x - HUB[0], y - HUB[1]) > 70) nodes.push([x, y]);
    }
  const edges: { a: number; b: number; every: number; off: number; bow: number }[] = [];
  const have = new Set<string>();
  nodes.forEach(([x, y], i) => {
    const near = nodes.map(([x1, y1], j) => [Math.hypot(x1 - x, y1 - y), j]).sort((p, q) => p[0] - q[0]);
    for (const [, j] of near.slice(1, i === 0 ? 6 : 4)) {
      const key = `${Math.min(i, j)}-${Math.max(i, j)}`;
      if (have.has(key)) continue;
      have.add(key);
      const n = (k: number) => noise(edges.length * 11 + k);
      edges.push({ a: n(1) < 0.5 ? i : j, b: n(1) < 0.5 ? j : i, every: 7 + n(2) * 8, off: n(3), bow: (n(4) - 0.5) * 0.3 });
    }
  });
  return { nodes, edges };
})();

/** Chapter 5: Promises behind promises */
export const ch5: Record<string, Scene> = {
  // 4.6's picture, answered. Your bank's light steadies and its promise to you is whole again:
  // one thread, alone. Then, behind it, something else comes up out of the dark, and waits.
  '5.1': lit((c, t, P, f) => {
    const bob = Math.sin(t * 1.1) * 5;
    const yes = rise(t, P.at(0, 0.1), 1.6);
    const whole = rise(t, P.at(0, 0.6), 1.5);
    const more = P.at(2, 0);
    const shine = lerp(0.5 + 0.3 * Math.sin(t * 1.9) + 0.2 * Math.sin(t * 3.1 + 1), 0.55 + 0.35 * Math.sin(t * 1.7), yes);
    const things = (g: Ctx) => {
      about(g, X, Y, { dy: bob }, () => phone(g, X, Y, HH, { shine }));
      bank(g, BANK.x, FLOOR, BANK.w, { on: lerp(0.34, 1, yes), weak: (0.5 + 0.3 * Math.sin(t * 2.3)) * (1 - yes) });
    };
    hall(c, f, 0.7 * rise(t, more + 1, 2.4), 0.24);
    veil(c, t, { a: 0.62 * rise(t, more + 0.1, 2), lit: 0.3 });
    floor(c, FLOOR);
    mirror(c, f, FLOOR, things, 0.3);
    thread(c, second(bob), t, { a: 0.5 * rise(t, more + 0.5, 1.4), to: rise(t, more + 0.5, 2.2), fine: 0.8, beads: 2, flow: 0.1, root: 0.3 });
    // (as 4.6 left it: trailing off towards a bank it could not be sure of)
    thread(c, bend(EDGE, NY + bob, 1010, 70, BANK.x, ROOF), t, { a: 0.9 * (1 - whole), beads: 2, flow: 0.2, lost: true });
    thread(c, mine(bob), t, { a: whole, to: lerp(0.4, 1, whole), beads: 3, flow: 0.18 });
    things(c);
    label(c, 'your bank', BANK.x, FLOOR + 36, 1, { size: 24, col: C.pale });
    label(c, "your bank's promise", SAID[0], SAID[1], rise(t, P.at(1, 0.2), 0.9), { size: 24, col: C.pale });
    ask(c, 1010, 318, 150, t, 1 - rise(t, P.at(0, 0) - 0.2, 0.9));
  }),

  // Deposit insurance. The curtain behind your bank is a promise too, with a thread of its own
  // to you. Your bank's light goes out and its promise with it; the one behind still pays. It
  // stands only so high: most people's money is under its rim, and nearly all of Silicon Valley
  // Bank's stood above it.
  '5.2': litWith((ctx) => {
    const name = (ctx.shot.label ?? '').split(' · ')[0];
    return (c, t, P, f) => {
      const bob = Math.sin(t * 1.1) * 5;
      const first = rise(t, P.at(0, 0.02), 1.5);
      const fail = rise(t, P.at(0, 0.3), 1.4);
      const pays = P.at(0, 0.47);
      const back = rise(t, pays, 1.2);
      const limit = rise(t, P.at(0, 0.7), 1);
      const turn = P.at(1, 0) - 0.9;
      const here = 1 - rise(t, turn, 1);
      const svb = P.at(2, 0.02);
      const run = P.at(2, 0.6);
      const things = (g: Ctx) => {
        fade(g, here, () => {
          about(g, X, Y, { dy: bob }, () => phone(g, X, Y, HH, { wake: lerp(1, 0.45, fail * (1 - back)), shine: 0.55 + 0.35 * Math.sin(t * 1.7) }));
          about(g, BANK.x - BANK.w / 2, FLOOR, { turn: -0.1 * fail, dy: 10 * fail }, () => bank(g, BANK.x, FLOOR, BANK.w, { on: lerp(1, 0.1, fail) }));
        });
        // most people's money: all of it under the rim
        most.forEach((b, i) => {
          const h = b.h * rise(t, turn + 0.7 + i * 0.07, 1);
          bar(g, b.x, FLOOR - h, b.w, h, { hot: 0.5 + 0.1 * Math.sin(t * 1.2 + i) });
        });
        // Silicon Valley Bank's: nearly all of it above
        theirs.forEach((b, i) => {
          const h = b.h * rise(t, svb + i * 0.09, 1.2);
          const low = Math.min(h, FLOOR - LIMIT - 3);
          bar(g, b.x, FLOOR - low, b.w, low, { hot: 0.5 });
          if (h > low + 8) bar(g, b.x, FLOOR - h, b.w, h - low - 6, { hot: 0.08, a: 0.62 + 0.14 * Math.sin(t * 3.1 + i * 1.7) * rise(t, run, 1) });
        });
      };
      hall(c, f, 0.7 * (1 - rise(t, 0.1, 1.3)), 0.24);
      veil(c, t, { a: lerp(0.62, 1, first), lit: lerp(lerp(0.3, 0.55, first), 1, back), dash: limit });
      floor(c, FLOOR);
      mirror(c, f, FLOOR, things, 0.3);
      // (a thread sets its own opacity, so it is told when to go)
      fade(c, here, () => {
        thread(c, second(bob), t, { a: here * lerp(lerp(0.5, 0.75, first), 1, back), fine: lerp(0.8, 1.25, back), beads: 2, flow: lerp(0.1, 0.24, back), bead: lerp(1, 1.5, back), root: 0.3 });
        thread(c, mine(bob), t, { a: here * (1 - fail), beads: 3, flow: 0.18 });
      });
      things(c);
      fade(c, here, () => {
        label(c, 'your bank', BANK.x, FLOOR + 36, 1, { size: 24, col: C.pale });
        label(c, "your bank's promise", SAID[0], SAID[1], 1 - rise(t, P.at(0, 0.3) - 0.5, 0.7), { size: 24, col: C.pale });
        // it pays: the number in your app is still there
        const got = clamp((t - pays - 0.9) / 1.7);
        if (got > 0 && got < 1) ring(c, X, NY + bob, 40 + 300 * (1 - (1 - got) ** 3), (1 - got) ** 2 * 0.45, 2 + 8 * (1 - got));
      });
      named(c, name, rise(t, P.at(0, 0.04), 0.9));
      label(c, 'the limit', 1030, LIMIT - 54, limit, { size: 24, col: C.pale, align: 'right' });
      label(c, 'in the EU: 100,000 euros', 1030, LIMIT - 25, rise(t, P.at(0, 0.84), 0.9), { size: 21, align: 'right' });
      label(c, 'most people', (most[0].x + most[11].x + most[11].w) / 2, FLOOR + 36, rise(t, P.at(1, 0.1), 0.9), { size: 24, col: C.pale });
      label(c, 'Silicon Valley Bank', (theirs[0].x + theirs[6].x + theirs[6].w) / 2, FLOOR + 36, rise(t, svb + 0.3, 0.9), { size: 24, col: C.pale });
      label(c, 'above the limit', theirs[0].x - 26, 204, rise(t, P.at(2, 0.3), 0.9), { size: 24, col: C.pale, align: 'right' });
      // every reason to run
      motes(c);
      stream(t, run, 0.07, 1.7, (u, k) => {
        const b = theirs[k % theirs.length];
        const y0 = LIMIT - 14 - noise(k * 3) * (b.h - (FLOOR - LIMIT) - 24);
        mote(c, b.x + b.w / 2 + soft(u) * (150 + noise(k + 50) * 180), y0 - u * 46 * (noise(k + 9) - 0.2), 9, env(u, 0.15));
      });
      c.restore();
    };
  }),

  // The central bank: the hall that was waiting at the back of 5.1, now lit. It stands behind
  // every bank in the row, with a thread ready for each. One sound bank is asked for more than it
  // can pay at once: its thread thickens, light comes down it, and the bank pays.
  '5.3': litWith((ctx) => {
    const name = (ctx.shot.label ?? '').split(' · ')[0];
    return (c, t, P, f) => {
      const a = rise(t, 0.1, 0.9);
      const big = rise(t, P.at(0, 0.1), 2.2);
      const stands = P.at(0, 0.55);
      const asks = P.at(1, 0.02);
      const short = rise(t, asks + 0.5, 1.8);
      const lend = P.at(1, 0.5);
      const lent = rise(t, lend, 1.5);
      const full = rise(t, lend + 0.8, 1.8);
      const things = (g: Ctx) => ROW.xs.forEach((x, i) => bank(g, x, FLOOR, ROW.w, { a: a * rise(t, 0.1 + Math.abs(i - ONE) * 0.12, 0.9), on: i === ONE ? lerp(lerp(1, 0.5, short), 1, full) : 0.86 }));
      hall(c, f, lerp(0.25, 1, big), lerp(0.2, 0.46, big));
      veil(c, t, { a: 0.5, lit: 0.3 });
      floor(c, FLOOR);
      mirror(c, f, FLOOR, things, 0.24);
      // ready, for every bank at once
      ready.forEach((p, i) => {
        const here = rise(t, stands + Math.abs(i - ONE) * 0.25, 1.8);
        const now = i === ONE ? lent : 0;
        thread(c, p, t + i * 1.3, { a: lerp(0.5, 1, now) * here, to: here, fine: lerp(0.7, 1.6, now), beads: 2, flow: lerp(0.07, 0.26, now), bead: lerp(1, 1.6, now), root: 0.24 });
      });
      // the people asking, and what the bank pays them
      askers.forEach((p, i) => {
        const here = rise(t, asks - 0.2 + i * 0.12, 0.8);
        const eased = rise(t, lend + 2 + i * 0.3, 1.4);
        thread(c, p.path, t + i * 0.9, { a: here * 0.8, to: here, beads: 2, flow: 0.42, fine: 0.7, root: 0.3 });
        account(c, p.x, p.y, 1.6, here);
        stream(t, asks + 0.2 + noise(i) * 0.8, lerp(1.2, 2.8, eased) + noise(i + 7) * 0.4, 1.1, (u) => ring(c, p.x, p.y, 18 + 28 * u, (1 - u) * lerp(0.7, 0.28, eased), 1.8));
      });
      things(c);
      named(c, name, rise(t, P.at(0, 0.3), 0.9));
      label(c, 'the bank for banks', 436, 67, rise(t, P.at(0, 0.72), 0.9), { size: 24, align: 'left' });
      label(c, 'a healthy bank', ROW.xs[ONE], FLOOR + 36, rise(t, asks, 0.9), { size: 24, col: C.pale });
      label(c, 'lends', 822, 250, rise(t, lend + 0.5, 0.9), { size: 24, col: C.pale, align: 'left' });
    };
  }),

  // The years go by in front; the layers behind stand still. Bank after bank; now and then one
  // goes dark. The money under the curtain's rim stays lit through all of it.
  '5.4': lit((c, t, P, f) => {
    const a = rise(t, 0.1, 0.9);
    const holds = rise(t, P.at(1, 0.08), 1.8);
    const [speed, step] = [46, 300];
    const run = t * speed + 470;
    /** Now and then, one fails. */
    const fails = (i: number) => [4, 0, 2].includes(((i % 5) + 5) % 5);
    const first = Math.floor((run - 260) / step);
    /** They come out of the dark at one side of the picture and are lost in it at the other. */
    const edge = (x: number) => clamp((x - 250) / 170) * clamp((1560 - x) / 170);
    const things = (g: Ctx) => {
      for (let i = first; i < first + 8; i++) {
        const x = i * step - run + 260;
        const k = fails(i) ? soft(clamp((960 - x) / 190)) : 0;
        about(g, x - 60, FLOOR, { turn: -0.16 * k, dy: 7 * k }, () => bank(g, x, FLOOR, 120, { a: a * edge(x), on: lerp(1, 0.1, k) }));
        // what was in its accounts: not once touched
        for (let j = 0; j < 4; j++) {
          const h = 38 + noise(i * 9 + j) * 84;
          bar(g, x + 88 + j * 36, FLOOR - h, 26, h, { a: a * edge(x + 101 + j * 36), hot: 0.5 + 0.08 * Math.sin(t * 1.2 + i + j) });
        }
      }
    };
    hall(c, f, 0.7 * a, 0.26);
    veil(c, t, { a, lit: lerp(0.4, 0.9, holds) });
    // behind a bank that has gone dark, the curtain holds
    for (let i = first; i < first + 8; i++) {
      const x = i * step - run + 260;
      if (fails(i)) glow(c, x + 150, FLOOR - 70, 150, C.mint, 0.26 * holds * Math.sin(Math.PI * clamp((960 - x) / 420)) * clamp((x - 250) / 170));
    }
    floor(c, FLOOR);
    // the years
    fade(c, a * 0.5, () => {
      c.fillStyle = C.mint;
      for (let i = Math.floor(run / 75); i < run / 75 + 22; i++) {
        const x = i * 75 - run;
        if (x > 104 && x < 1496) c.fillRect(x, FLOOR + 7, 1.4, 8);
      }
    });
    mirror(c, f, FLOOR, things, 0.22);
    things(c);
    label(c, 'since the 1930s', 96, 66, rise(t, P.at(1, 0.42), 0.9), { size: 30, col: C.pale, align: 'left' });
    label(c, 'insured money', 96, LIMIT + 28, rise(t, P.at(1, 0.78), 0.9), { size: 24, col: C.pale, align: 'left' });
  }),

  // The paycheck from 1.1 lands again, and now the number is known for what it is: your bank's
  // promise, and the promises that stand behind it. Then out, a long way: every light is money,
  // every thread a promise, made, kept, and gone again.
  '5.5': lit((c, t, P, f) => {
    const land = P.at(0, 0.3);
    const is = P.at(0, 0.56);
    const more = P.at(0, 0.74);
    const out = P.at(1, 0.22);
    const pull = soft(clamp((t - out) / 5));
    const wide = rise(t, P.at(2, 0) - 0.4, 4);
    const zoom = lerp(3.4, 1, 0.62 * pull + 0.38 * wide);
    const at = (i: number): [number, number] => [HUB[0] + (web.nodes[i][0] - HUB[0]) * zoom, HUB[1] + (web.nodes[i][1] - HUB[1]) * zoom];
    const small = lerp(1, 0.16, soft(clamp((t - out) / 3.2)));
    const mineIs = rise(t, is, 1.4);
    const you = (g: Ctx) => phone(g, X, Y, HH, { a: rise(t, 0.1, 0.9) * (1 - rise(t, out + 2.2, 0.9)), wake: lerp(0.1, 1, rise(t, land - 0.15, 0.7)), shine: 0.55 + 0.35 * Math.sin(t * 1.7) });
    const yours = (g: Ctx) => bank(g, BANK.x, FLOOR, BANK.w, { a: rise(t, is - 0.3, 1.2) });
    // the stack: your bank's promise, and the promises standing behind it
    const stack = 1 - rise(t, out, 1.5);
    fade(c, stack, () =>
      about(c, HUB[0], HUB[1], { s: small }, () => {
        hall(c, f, 0.75 * rise(t, more + 0.4, 1.5) * (1 - rise(t, out, 0.8)), 0.36);
        veil(c, t, { a: 0.9 * rise(t, more, 1.3), lit: 0.6 });
        floor(c, FLOOR);
        mirror(c, f, FLOOR, (g) => (you(g), yours(g)), 0.32);
        thread(c, bend(BANK.x + 44, UNDER, BANK.x + 44, 300, BANK.x + 44, ROOF), t + 2, { a: 0.85 * rise(t, more + 0.8, 1) * (1 - rise(t, out, 0.8)) * stack, to: rise(t, more + 0.8, 1.3), fine: 1.3, beads: 2, flow: 0.2, root: 0.3 });
        thread(c, second(0), t, { a: 0.8 * rise(t, more + 0.2, 1) * stack, to: rise(t, more + 0.2, 1.4), fine: 0.9, beads: 2, flow: 0.14, root: 0.3 });
        thread(c, mine(0), t, { a: mineIs * stack, to: mineIs, beads: 3, flow: 0.18 });
        yours(c);
        label(c, 'your bank', BANK.x, FLOOR + 36, rise(t, is, 1), { size: 24, col: C.pale });
        label(c, "your bank's promise", SAID[0], SAID[1], rise(t, is + 0.7, 0.9), { size: 24, col: C.pale });
      }),
    );
    // the web: every promise made, kept, and gone again
    const open = (i: number) => rise(t, out + 0.2 + (Math.hypot(web.nodes[i][0] - HUB[0], web.nodes[i][1] - HUB[1]) / 900) * (P.at(2, 0.3) - out), 1.6);
    // (it thins out before it reaches the words underneath)
    const clear = (y: number) => clamp((626 - y) / 70) * clamp((y + 30) / 60);
    const lightAt = web.nodes.map(() => 0.24);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    const beads: [number, number, number][] = [];
    for (const e of web.edges) {
      const [ax, ay] = at(e.a);
      const [bx, by] = at(e.b);
      const seen = Math.min(open(e.a), open(e.b)) * Math.min(clear(ay), clear(by));
      if (seen <= 0.004) continue;
      const u = (((t / e.every + e.off) % 1) + 1) % 1;
      const made = clamp(u / 0.14);
      const life = made * clamp((1 - u) / 0.16);
      lightAt[e.b] += 0.5 * life * clamp((u - 0.1) / 0.1);
      const [qx, qy] = [(ax + bx) / 2 - (by - ay) * e.bow, (ay + by) / 2 + (bx - ax) * e.bow];
      const pt = (v: number): [number, number] => [(1 - v) * (1 - v) * ax + 2 * v * (1 - v) * qx + v * v * bx, (1 - v) * (1 - v) * ay + 2 * v * (1 - v) * qy + v * v * by];
      c.beginPath();
      c.moveTo(ax, ay);
      for (let n = 1; n <= 8; n++) c.lineTo(...pt((n / 8) * made));
      for (const [lw, col, k] of [[5, C.jade, 0.16], [1.3, C.mint, 0.7]] as const) {
        c.lineWidth = lw;
        c.strokeStyle = col;
        c.globalAlpha = clamp(seen * life * k);
        c.stroke();
      }
      if (u > 0.14 && u < 0.84) beads.push([...pt(((u - 0.14) / 0.7) ** 0.9), seen * life]);
    }
    for (const [x, y, k] of beads) mote(c, x, y, 7, k);
    // every light is someone's money, for as long as the promise behind it stands
    web.nodes.forEach((_, i) => {
      if (i === 0) return;
      const [x, y] = at(i);
      const k = open(i) * clamp(lightAt[i]) * clear(y);
      mote(c, x, y, 7 + 9 * clamp(lightAt[i]), k);
    });
    c.restore();
    // you, in the middle of it
    about(c, HUB[0], HUB[1], { s: small }, () => you(c));
    account(c, HUB[0], HUB[1], 2.2, rise(t, out + 2.1, 1));
    // the paycheck, on its way down
    const fall = rise(t, 0.35, land - 0.3);
    const py = lerp(-50, NY, fall);
    const gone = rise(t, land - 0.12, 0.4);
    fade(c, rise(t, 0.3, 0.3) * (1 - gone), () => {
      haze(c, X, py - 70, 34, 150, C.jade, 0.3 * (1 - fall));
      about(c, X, py, { s: 1 - 0.3 * gone }, () => {
        slab(c, X - 84, py - 26, 168, 52, { r: 26 });
        text(c, 'paycheck', X, py + 1, 24, { col: '#063A29', weight: 620 });
      });
    });
    const ringed = clamp((t - land + 0.05) / 1.6);
    if (ringed > 0 && ringed < 1) ring(c, X, NY, 40 + 330 * (1 - (1 - ringed) ** 3), (1 - ringed) ** 2 * 0.5, 2 + 10 * (1 - ringed));
  }),
};
