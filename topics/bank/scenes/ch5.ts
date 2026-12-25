import { rr } from '../../../src/engine/draw';
import type { Scene } from '../../../src/engine/types';
import { about, account, bank, bar, bend, C, clamp, env, fade, floor, FLOOR, glow, haze, label, lerp, lit, litWith, mirror, mote, motes, net, noise, note, numberOn, phone, ring, rise, slab, soft, stream, text, thread, type Ctx } from '../light';

/** The name of a safety net, as the script labels it. */
const named = (c: Ctx, str: string, a: number) => text(c, str, 140, 78, 30, { a, col: C.pale, track: 0.2, weight: 600, align: 'left' });

// ---------------------------------------------------------------- 5.2: up to a limit

const BASE = 500;
const LIMIT = 390;
const HERE = { x: 216, w: 176 };
const yours = [40, 66, 28, 56, 84, 72, 34, 60].map((h, i) => ({ h, x: 356 + i * 50, w: 34 }));
const YOU = 3;
const theirs = [412, 356, 420, 388, 348, 410, 372].map((h, i) => ({ h, x: 972 + i * 60, w: 38 }));

// ---------------------------------------------------------------- 5.3: the cushion

const SAVED = { x: 470, y: 446, w: 660, h: 96 };
const owners = [0, 1, 2].map((i) => ({ x: 1290 + i * 72, y: 292 }));
const KEPT = bend(SAVED.x, SAVED.y + SAVED.h / 2, 330, 540, 250, 424);

// ---------------------------------------------------------------- 5.4: the bank for banks

const CENTRAL = { x: 356, w: 420 };
const ONE = { x: 912, w: 190 };
const ONE_ROOF = FLOOR - ONE.w * 0.8 - 4;
const LEND = bend(CENTRAL.x + CENTRAL.w * 0.44, FLOOR - CENTRAL.w * 0.8 - 4, 700, 110, ONE.x, ONE_ROOF);
const askers = [0, 1, 2, 3, 4, 5].map((i) => {
  const [x, y] = [1200 + (i % 2) * 150 + Math.floor(i / 2) * 36, 196 + Math.floor(i / 2) * 136 + (i % 2) * 40];
  return { x, y, path: bend(ONE.x + ONE.w / 2 + 8, 440, lerp(ONE.x, x, 0.5), y - 60, x - 30, y) };
});

// ---------------------------------------------------------------- 5.6: the web

const HUB: [number, number] = [800, 300];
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

/** Chapter 5: What holds it up */
export const ch5: Record<string, Scene> = {
  // Your number again, and under it a net, and another, and another.
  '5.1': lit((c, t, P) => {
    const [X, Y, HH] = [800, 208, 330];
    const bob = Math.sin(t * 1.1) * 5;
    for (let i = 0; i < 3; i++) {
      const a = rise(t, P.at(0, 0.38) + i * 0.5, 1);
      net(c, X, 414 + i * 54 + 46 * (1 - a), 340 + i * 92, t + i * 2.3, { a: a * (1 - i * 0.14), sag: 30, depth: 24 + i * 4, n: 14 + i * 4 });
    }
    about(c, X, Y, { dy: bob }, () => phone(c, X, Y, HH, { a: rise(t, 0.1, 0.9), shine: 0.55 + 0.35 * Math.sin(t * 1.7) }));
  }),

  // Deposit insurance. Your bank's light goes out; what is in its accounts is caught, and stays
  // lit, up to a limit. At Silicon Valley Bank nearly all of it stood above that line.
  '5.2': litWith((ctx) => {
    const name = (ctx.shot.label ?? '').split(' · ')[0];
    return (c, t, P) => {
      const a = rise(t, 0.1, 0.9);
      const held = rise(t, P.at(0, 0.3), 1.1);
      const fail = rise(t, P.at(1, 0.06), 1.4);
      const drop = soft(clamp((t - P.at(1, 0.1)) / 0.9));
      const limit = rise(t, P.at(1, 0.45), 1);
      const calm = rise(t, P.at(2, 0.1), 1);
      const svb = rise(t, P.at(3, 0.02), 1.1);
      const run = P.at(3, 0.6);
      named(c, name, rise(t, P.at(0, 0.35), 0.9));
      // (it all stands in the middle until Silicon Valley Bank needs the room)
      c.save();
      c.translate(310 * (1 - rise(t, P.at(3, 0) - 0.9, 1.6)), 0);
      // your bank, and what is in its accounts
      about(c, HERE.x - HERE.w / 2, BASE, { turn: -0.1 * fail, dy: 10 * fail }, () => bank(c, HERE.x, BASE, HERE.w, { a, on: lerp(1, 0.12, fail) }));
      label(c, 'your bank', HERE.x, BASE + 40, a, { size: 24, col: C.pale });
      fade(c, a * (1 - drop) * 0.4, () => {
        c.fillStyle = C.mint;
        c.fillRect(336, BASE, 424, 1.4);
      });
      net(c, 548, BASE + 12, 470, t, { a: held, sag: 30 + 8 * drop, depth: 24, n: 18 });
      label(c, 'guaranteed', 548, BASE + 96, rise(t, P.at(1, 0.3), 0.9), { size: 24, col: C.pale });
      yours.forEach((b, i) => {
        const h = b.h * rise(t, 0.2 + i * 0.07, 0.9);
        const y = BASE + drop * (9 + 9 * Math.sin((i / 7) * Math.PI)) + Math.sin(t * 1.1 + i) * 1.2 * drop;
        bar(c, b.x, y - h, b.w, h, { hot: i === YOU ? 0.95 : 0.4 + 0.16 * calm * Math.sin(t * 1.2 + i) });
      });
      label(c, 'your money', yours[YOU].x + 17, BASE - yours[YOU].h - 22, a * rise(t, 0.8, 0.8), { size: 20, col: C.pale });
      // the limit
      fade(c, limit, () => {
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.setLineDash([14, 12]);
        c.lineDashOffset = -t * 10;
        c.strokeStyle = C.mint;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(336, LIMIT);
        c.lineTo(lerp(760, 1440, svb), LIMIT);
        c.stroke();
        c.restore();
        label(c, 'the limit', 338, LIMIT - 24, 1, { size: 24, col: C.pale, align: 'left' });
        label(c, 'in the EU: 100,000 euros', 760, LIMIT - 24, 1, { size: 22, align: 'right' });
      });
      c.restore();
      // Silicon Valley Bank: nearly all of it above the line
      fade(c, svb, () => {
        net(c, 1171, BASE + 12, 480, t + 3, { sag: 30, depth: 24, n: 18 });
        theirs.forEach((b, i) => {
          const h = b.h * rise(t, P.at(3, 0.05) + i * 0.08, 1.1);
          const low = Math.min(h, BASE - LIMIT - 2);
          bar(c, b.x, BASE + 9 - low, b.w, low, { hot: 0.45 });
          if (h > low + 4) bar(c, b.x, BASE - h, b.w, h - low - 9, { hot: 0.1, a: 0.6 + 0.16 * Math.sin(t * 3.1 + i * 1.7) * rise(t, run, 1) });
        });
        label(c, 'Silicon Valley Bank', 1171, BASE + 96, 1, { size: 24, col: C.pale });
        label(c, 'above the limit', 948, 196, rise(t, P.at(3, 0.35), 0.9), { size: 24, col: C.pale, align: 'right' });
      });
      // every reason to run
      motes(c);
      stream(t, run, 0.07, 1.7, (u, k) => {
        const b = theirs[k % theirs.length];
        const y0 = LIMIT - 12 - noise(k * 3) * (b.h - (BASE - LIMIT) - 20);
        mote(c, b.x + b.w / 2 + soft(u) * (150 + noise(k + 50) * 180), y0 - u * 46 * (noise(k + 9) - 0.2), 9, env(u, 0.15));
      });
      c.restore();
    };
  }),

  // Capital. The savers' money, and on top of it the owners' own. A loan goes bad: it lands on
  // the owners' money, which gives, and the savers' money under it is not touched.
  '5.3': litWith((ctx) => {
    const name = (ctx.shot.label ?? '').split(' · ')[0];
    return (c, t, P) => {
      const a = rise(t, 0.15, 0.9);
      const put = rise(t, P.at(1, 0.1), 1.6);
      const hits = P.at(2, 0.04);
      const every = 2.3;
      let squash = 0;
      stream(t, hits, every, every, (u) => (squash = Math.max(squash, Math.sin(clamp((u - 0.42) / 0.5) * Math.PI) * 15)));
      const worn = 34 * rise(t, hits + 0.9, 7);
      const h = Math.max(0, (122 - worn) * put - squash);
      const top = SAVED.y - 8 - h;
      const you = rise(t, P.at(2, 0.6), 1);
      named(c, name, rise(t, P.at(0, 0.5), 0.9));
      // the savers' money, and the promise it stands behind
      thread(c, KEPT, t, { a: you, to: rise(t, P.at(2, 0.6), 1.3), beads: 2, flow: 0.2 });
      account(c, 250, 380, 2.6, you);
      label(c, 'you', 250, 304, you, { size: 22, col: C.pale });
      fade(c, a, () => {
        slab(c, SAVED.x, SAVED.y, SAVED.w, SAVED.h, { r: 10, on: 0.7, air: 0.7 });
        text(c, "savers' money", SAVED.x + SAVED.w / 2, SAVED.y + SAVED.h / 2 + 1, 30, { col: '#063A29', weight: 620 });
      });
      // the owners' money: soft, and it gives
      fade(c, put, () => {
        if (h < 6) return;
        const r = Math.min(34, h / 2);
        haze(c, 800, top + h / 2, SAVED.w * 0.56, h * 0.9 + 20, C.jade, 0.24);
        rr(c, SAVED.x, top, SAVED.w, h, r);
        const g = c.createLinearGradient(0, top, 0, top + h);
        g.addColorStop(0, 'rgba(125,242,191,0.3)');
        g.addColorStop(0.5, 'rgba(46,158,118,0.2)');
        g.addColorStop(1, 'rgba(23,104,76,0.26)');
        c.fillStyle = g;
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = 'rgba(190,255,225,0.75)';
        c.stroke();
        // its quilting
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = C.mint;
        c.globalAlpha *= 0.22;
        c.lineWidth = 1.4;
        c.beginPath();
        for (let i = 1; i < 11; i++) {
          const x = SAVED.x + i * (SAVED.w / 11);
          c.moveTo(x, top + 6);
          c.quadraticCurveTo(x + 16, top + h / 2, x, top + h - 6);
        }
        c.stroke();
        c.restore();
        label(c, "owners' money", 800, top + h / 2 + 1, clamp((h - 40) / 30), { size: 27, col: C.pale });
      });
      // the owners put it in
      owners.forEach((o, i) => account(c, o.x, o.y, 1.9, rise(t, P.at(1, 0) + i * 0.12, 0.8)));
      label(c, 'owners', owners[1].x, owners[1].y + 62, rise(t, P.at(1, 0.05), 0.8), { size: 22, col: C.pale });
      motes(c);
      stream(t, P.at(1, 0.1), 0.1, 1.2, (u, k) => {
        if (k * 0.1 + P.at(1, 0.1) > hits - 1.2) return;
        const o = owners[k % 3];
        const [x, y] = bend(o.x - 24, o.y, 1160, 300 + noise(k) * 40, 1080 - noise(k + 5) * 200, top + h / 2)(soft(u));
        mote(c, x, y, 10, env(u, 0.15));
      });
      c.restore();
      // a loan goes bad
      stream(t, hits, every, every, (u, k) => {
        const x = 610 + ((k * 170) % 390);
        const fell = Math.min(1, (u / 0.42) ** 2);
        const y = lerp(-50, top - 27, fell) + 10 * clamp((u - 0.42) / 0.4);
        fade(c, 1 - clamp((u - 0.5) / 0.36), () => {
          slab(c, x - 66, y - 27, 132, 54, { r: 8, on: 0.07, air: 0 });
          label(c, 'bad loan', x, y + 1, 1, { size: 22 });
        });
      });
    };
  }),

  // The central bank: a larger bank behind the bank. People ask for their money faster than a
  // sound bank can pay; the central bank lends it what it needs, and it pays.
  '5.4': litWith((ctx) => {
    const name = (ctx.shot.label ?? '').split(' · ')[0];
    return (c, t, P, f) => {
      const big = rise(t, P.at(0, 0.15), 1.1);
      const asks = P.at(1, 0.05);
      const lend = P.at(1, 0.52);
      const lent = rise(t, lend, 1.4);
      const pays = lend + 1.6;
      const things = (g: Ctx) => {
        bank(g, CENTRAL.x, FLOOR, CENTRAL.w, { a: big, on: 0.62 });
        bank(g, ONE.x, FLOOR, ONE.w, { a: rise(t, 0.1, 0.9) });
      };
      floor(c, FLOOR);
      mirror(c, f, FLOOR, things, 0.2);
      // what it lends
      thread(c, LEND, t, { a: lent, to: lent, fine: 1.5, beads: 3, flow: 0.24, bead: 1.6 });
      // the bank's promises, and the people calling them in
      askers.forEach((p, i) => {
        const here = rise(t, asks - 0.3 + i * 0.1, 0.8);
        const eased = rise(t, pays + 1 + i * 0.3, 1.2);
        thread(c, p.path, t, { a: here * 0.6, to: here, beads: 0, fine: 0.6, root: 0.3 });
        account(c, p.x, p.y, 1.8, here);
        stream(t, asks + noise(i) * 0.8, lerp(1.2, 2.6, eased) + noise(i + 7) * 0.4, 1.1, (u) => ring(c, p.x, p.y, 20 + 30 * u, (1 - u) * lerp(0.7, 0.3, eased), 1.8));
      });
      things(c);
      // and it pays
      stream(t, pays, 0.5, 1.5, (u, k) => {
        const p = askers[(k * 5) % askers.length];
        const [x, y] = p.path(soft(u));
        note(c, f, x, y, lerp(62, 44, u), { a: env(u, 0.14), turn: (noise(k) - 0.5) * 0.3 });
      });
      named(c, name, rise(t, P.at(0, 0.4), 0.9));
      label(c, 'the bank for banks', CENTRAL.x, FLOOR + 36, rise(t, P.at(0, 0.62), 0.9), { size: 24, col: C.pale });
      label(c, 'a healthy bank', ONE.x, FLOOR + 36, rise(t, P.at(1, 0.05), 0.9), { size: 24, col: C.pale });
      label(c, 'lends', 690, 172, rise(t, lend + 0.5, 0.9), { size: 26, col: C.pale });
    };
  }),

  // The years go by. Bank after bank; now and then one goes dark. Under them all, the insured
  // money, held, and not once broken.
  '5.5': lit((c, t, P) => {
    const a = rise(t, 0.1, 0.9);
    const steady = rise(t, P.at(1, 0.08), 1.8);
    const [speed, step, row] = [54, 214, 304];
    const run = t * speed + 400;
    // the years
    fade(c, a * 0.5, () => {
      c.fillStyle = C.jade;
      c.fillRect(100, row + 6, 1400, 1.4);
      c.fillStyle = C.mint;
      for (let i = Math.floor(run / 71); i < run / 71 + 21; i++) {
        const x = 100 + i * 71 - run;
        if (x > 104 && x < 1496) c.fillRect(x, row + 6, 1.4, 9);
      }
    });
    // the banks
    const first = Math.floor((run - 200) / step);
    for (let i = first; i < first + 9; i++) {
      const x = i * step - run + 260;
      const edge = clamp((x - 90) / 170) * clamp((1510 - x) / 170);
      if (edge <= 0) continue;
      const fails = noise(i * 3 + 300) < 0.42;
      const k = fails ? soft(clamp((930 - x) / 190)) : 0;
      about(c, x - 62, row, { turn: -0.16 * k, dy: 7 * k }, () => bank(c, x, row, 124, { a: a * edge, on: lerp(1, 0.1, k) }));
      // ...and under it, nothing gives
      if (fails) glow(c, x, 444, 90, C.mint, 0.3 * steady * Math.sin(Math.PI * clamp((930 - x) / 300)) * edge);
    }
    // the insured money
    net(c, 800, 494, 1400, t, { a: steady, sag: 34, depth: 30, n: 40 });
    fade(c, steady, () => {
      slab(c, 120, 410, 1360 * soft(steady), 68, { r: 10, on: 0.66, air: 0.6 });
      text(c, 'insured money', 800, 445, 30, { col: '#063A29', weight: 620, a: rise(t, P.at(1, 0.08) + 1.2, 0.8) });
    });
    label(c, 'since the 1930s', 140, 96, rise(t, P.at(1, 0.48), 0.9), { size: 30, col: C.pale, align: 'left' });
  }),

  // The paycheck from 1.1 lands again, and now the number is known for what it is. Then out, a
  // long way: every light is money, every thread a promise, made, kept, and gone again.
  '5.6': lit((c, t, P, f) => {
    const [X, Y, HH] = [800, 296, 452];
    const ny = numberOn(Y, HH);
    const land = P.at(0, 0.3);
    const is = rise(t, P.at(0, 0.72), 0.9);
    const out = P.at(1, 0) - 0.3;
    const pull = soft(clamp((t - out) / 5));
    const wide = rise(t, P.at(2, 0) - 0.4, 4);
    const zoom = lerp(3.4, 1, 0.62 * pull + 0.38 * wide);
    const at = (i: number): [number, number] => [HUB[0] + (web.nodes[i][0] - HUB[0]) * zoom, HUB[1] + (web.nodes[i][1] - HUB[1]) * zoom];
    const small = lerp(1, 0.16, soft(clamp((t - out) / 3.2)));
    const here = (g: Ctx) =>
      about(g, HUB[0], HUB[1], { s: small }, () => phone(g, X, Y, HH, { a: rise(t, 0.1, 0.9) * (1 - rise(t, out + 2.2, 0.9)), wake: lerp(0.1, 1, rise(t, land - 0.15, 0.7)), shine: 0.55 + 0.35 * Math.sin(t * 1.7) }));
    fade(c, 1 - rise(t, out, 1.4), () => {
      floor(c, FLOOR);
      mirror(c, f, FLOOR, here, 0.34);
    });
    // the web: every promise made, kept, and gone again
    const open = (i: number) => rise(t, out + 0.2 + (Math.hypot(web.nodes[i][0] - HUB[0], web.nodes[i][1] - HUB[1]) / 800) * (P.at(2, 0.3) - out), 1.6);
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
    here(c);
    account(c, HUB[0], HUB[1], 2.2, rise(t, out + 2.1, 1));
    // the paycheck, on its way down
    const fall = rise(t, 0.35, land - 0.3);
    const py = lerp(-50, ny, fall);
    const gone = rise(t, land - 0.12, 0.4);
    fade(c, rise(t, 0.3, 0.3) * (1 - gone), () => {
      haze(c, X, py - 70, 34, 150, C.jade, 0.3 * (1 - fall));
      about(c, X, py, { s: 1 - 0.3 * gone }, () => {
        slab(c, X - 84, py - 26, 168, 52, { r: 26 });
        text(c, 'paycheck', X, py + 1, 24, { col: '#063A29', weight: 620 });
      });
    });
    const ringed = clamp((t - land + 0.05) / 1.6);
    if (ringed > 0 && ringed < 1) ring(c, X, ny, 40 + 330 * (1 - (1 - ringed) ** 3), (1 - ringed) ** 2 * 0.5, 2 + 10 * (1 - ringed));
    label(c, 'a promise', X, ny + 66, is * (1 - rise(t, out, 0.8)), { size: 26, col: C.pale });
  }),
};
