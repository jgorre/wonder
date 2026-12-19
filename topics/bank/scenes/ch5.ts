import type { Scene } from '../../../src/engine/types';
import { about, bank, BG, box, clamp, curve, env, fade, GREY, hatch, labels, lerp, line, net, noise, note, person, phone, plate, rise, seg, shot, shotWith, stream, tile, txt, WHITE } from '../parts';

const soft = (v: number) => v * v * (3 - 2 * v);

/** Chapter 5: What holds it up */
export const ch5: Record<string, Scene> = {
  // Your balance, and something appearing underneath it.
  '5.1': shot((c, t, P) => {
    about(c, 800, 210, { dy: Math.sin(t * 1.2) * 6 }, () => phone(c, 800, 210, 320, { glow: 0.4 + 0.25 * Math.sin(t * 2) }));
    for (let i = 0; i < 3; i++) {
      const a = rise(t, P.at(0, 0.35) + i * 0.45, 0.9);
      net(c, 800, 405 + i * 66 + 40 * (1 - a), 330 + i * 70, t, { a: a * (1 - i * 0.18), sag: 34 });
    }
  }),

  // Deposit insurance: guaranteed up to a limit. Most are under it; Silicon Valley Bank's money was almost all above it.
  '5.2': shotWith((ctx) => {
      const [name] = labels(ctx.shot);
      return (c, t, P) => {
        const fail = rise(t, P.at(1, 0.1), 1.2);
        const drop = seg(t, P.at(1, 0.12), P.at(1, 0.12) + 1, (v) => v * v);
        const limit = rise(t, P.at(1, 0.45), 1);
        const svb = rise(t, P.at(3, 0.02), 1);
        const L = 415;
        txt(c, name, 430, 60, 34, { a: rise(t, P.at(0, 0.4)), weight: 700 });
        about(c, 430, 250, { turn: fail * 0.5, dy: fail * 90, dx: -fail * 130 }, () => bank(c, 430, 250, 230, { a: rise(t, 0.1) * (1 - fail) }));
        const mid = net(c, 430, 500, 230, t, { a: rise(t, P.at(0, 0.15), 0.9), sag: 30 });
        const y = lerp(252, mid - 92, drop) + Math.sin(t * 1.3 + 500) * 1;
        box(c, 340, y, 180, 90, { fill: WHITE, a: rise(t, 0.2) });
        txt(c, 'your money', 430, y + 45, 26, { col: BG, weight: 650, a: rise(t, 0.2) });
        // people at rest
        for (let i = 0; i < 4; i++) person(c, [120, 178, 682, 740][i], 525 + Math.sin(t * 1.1 + i) * 2, 76, { a: rise(t, P.at(2, 0.1) + i * 0.12) });
        fade(c, limit, () => {
          line(c, 100, L, lerp(760, 1400, svb), L, { dash: [14, 12], off: t * 16, lw: 3 });
          txt(c, 'the limit', 110, L - 24, 24, { align: 'left' });
          txt(c, 'in the EU: 100,000 euros', 760, L - 24, 22, { align: 'right', col: GREY });
        });
        fade(c, svb, () => {
          const m = net(c, 1100, 500, 200, t, { sag: 30 });
          box(c, 1000, L + 4, 200, m - 4 - L, { fill: WHITE });
          hatch(c, 1000, 110, 200, L - 114, t, 1);
          plate(c, 'above the limit', 1100, 260, 23);
          txt(c, 'Silicon Valley Bank', 1100, 68, 26, { weight: 650 });
        });
        // ...and that part runs
        stream(t, P.at(3, 0.6), 0.28, 1.8, (u, k) => tile(c, lerp(1210, 1430, u), 140 + noise(k) * 240 - 60 * u, 18, env(u)));
      };
    }),

  // The owners' money stands between the losses and the savers.
  '5.3': shotWith((ctx) => {
      const [name] = labels(ctx.shot);
      return (c, t, P) => {
        const put = rise(t, P.at(1, 0.15), 1.2);
        const hits = P.at(2, 0.05);
        let squash = 0;
        stream(t, hits, 1.7, 1.7, (u) => (squash = Math.max(0, Math.sin(clamp((u - 0.5) / 0.5) * Math.PI)) * 16));
        const worn = 46 * seg(t, hits + 0.8, hits + 6, soft);
        const h = (130 - worn) * put - squash * put;
        const top = 450 - h;
        fade(c, rise(t, 0.2), () => {
          box(c, 480, 456, 640, 120, { fill: WHITE });
          txt(c, "savers' money", 800, 516, 32, { col: BG, weight: 650 });
        });
        fade(c, put, () => {
          box(c, 480, top, 640, h, { r: 34, lw: 3.5, fill: BG });
          for (let i = 0; i < 9; i++) curve(c, 530 + i * 60, top + 12, 560 + i * 60, top + h / 2, 530 + i * 60, 450 - 12, { col: GREY, lw: 2 });
          plate(c, "owners' money", 800, top + h / 2, 28);
        });
        txt(c, name, 440, 385, 40, { align: 'right', weight: 700, a: rise(t, P.at(0, 0.5)) });
        stream(t, hits, 1.7, 1.7, (u, k) => {
          const x = 600 + ((k * 170) % 420);
          const y = lerp(-40, top - 30, Math.min(1, (u / 0.5) ** 2));
          fade(c, 1 - clamp((u - 0.5) / 0.35), () => {
            box(c, x - 62, y - 30, 124, 60, { fill: BG, lw: 3 });
            txt(c, 'bad loan', x, y, 23);
          });
        });
        // the owners, putting it in
        for (let i = 0; i < 3; i++) person(c, 1230 + i * 80, 450, 90, { a: rise(t, P.at(1, 0) + i * 0.1) });
        txt(c, 'owners', 1310, 480, 23, { a: rise(t, P.at(1, 0)), col: GREY });
        stream(t, P.at(1, 0.1), 0.4, 1, (u, k) => {
          if (t - u < hits) tile(c, lerp(1210, 1120, u), 400 - noise(k) * 40, 20, env(u) * (1 - rise(t, hits - 0.2)));
        });
      };
    }),

  // The central bank, standing behind the banks.
  '5.4': shotWith((ctx) => {
      const [name] = labels(ctx.shot);
      return (c, t, P) => {
        const ask1 = P.at(1, 0.15);
        const lend = P.at(1, 0.55);
        bank(c, 800, 330, 460, { a: rise(t, P.at(0, 0.2), 1) });
        txt(c, name, 1060, 110, 40, { align: 'left', weight: 700, a: rise(t, P.at(0, 0.35)) });
        for (let i = 0; i < 8; i++) {
          const s = i % 2 ? 1 : -1;
          const k = Math.floor(i / 2);
          person(c, 800 + s * (200 + k * 82 + 30), 590 - Math.abs(Math.sin(t * (2 + noise(i)) + i)) * 4, 84, { a: rise(t, ask1 + i * 0.07) });
        }
        stream(t, lend, 0.45, 1.3, (u) => tile(c, 800, lerp(340, 455, u), 28, env(u)));
        stream(t, lend + 0.9, 0.36, 1.6, (u, k) => {
          const s = k % 2 ? 1 : -1;
          note(c, 800 + s * lerp(120, 250 + (k % 3) * 80, u), lerp(540, 500, u) - Math.sin(u * Math.PI) * 30, 46, { a: env(u) });
        });
        bank(c, 800, 595, 220, { a: rise(t, 0.2) });
      };
    }),

  // Decades of failures, and the insured money untouched through all of them.
  '5.5': shot((c, t, P) => {
    const steady = rise(t, P.at(1, 0.1), 1.4);
    const speed = 85;
    const step = 210;
    const run = t * speed;
    c.save();
    c.beginPath();
    c.rect(130, 0, 1290, 640);
    c.clip();
    const first = Math.floor((run - 100) / step);
    for (let i = first; i < first + 10; i++) {
      const x = 130 + i * step - run + 60;
      const fails = noise(i + 300) < 0.5;
      const f = fails ? clamp((860 - x) / 150) : 0;
      about(c, x - 70, 370, { turn: soft(f) * -1.35 }, () => bank(c, x, 370, 140, { a: 1 - 0.62 * f, dark: f > 0.6 ? 1 : 0 }));
    }
    line(c, 130, 378, 1420, 378, { col: GREY });
    c.setLineDash([]);
    for (let i = Math.floor(run / 70); i < run / 70 + 20; i++) line(c, 130 + i * 70 - run, 378, 130 + i * 70 - run, 392, { col: GREY, lw: 2 });
    c.restore();
    fade(c, steady, () => {
      box(c, 130, 440, 1290 * steady, 90, { fill: WHITE, lw: 0 });
      txt(c, 'insured money', 775, 486, 34, { col: BG, weight: 700 });
      txt(c, 'since the 1930s', 130, 200, 30, { align: 'left', weight: 600 });
    });
  }),

  // Back to the paycheck, now understood: a promise, the nets beneath it, and the trust around it.
  '5.6': shot((c, t, P) => {
    const nets = rise(t, P.at(1, 0.15), 1);
    const trust = rise(t, P.at(1, 0.75), 1.4);
    const all = rise(t, P.at(2, 0.1), 1.2);
    for (let i = 0; i < 16; i++) {
      const s = i % 2 ? 1 : -1;
      const k = Math.floor(i / 2);
      const x = 800 + s * (300 + (k % 4) * 95);
      const y = 250 + Math.floor(k / 4) * 190 + (k % 2) * 26;
      const a = trust * rise(t, P.at(1, 0.75) + k * 0.12);
      curve(c, 800 + s * 100, 230, (x + 800) / 2, y - 70, x - s * 30, y - 40, { a: a * 0.5, dash: [6, 12], off: -t * 16, col: GREY, lw: 2 });
      person(c, x, y + Math.sin(t * 1.1 + i) * 2.5, 84, { a, lit: 0.25 + 0.55 * all * (0.5 + 0.5 * Math.sin(t * 1.2 - k * 0.5)) });
    }
    txt(c, 'trust', 800, 600, 38, { a: trust, weight: 700 });
    for (let i = 0; i < 3; i++) net(c, 800, 415 + i * 44 + 30 * (1 - nets), 215 + i * 18, t, { a: nets * (1 - 0.15 * i) * (0.7 + 0.3 * all), sag: 26, depth: 16 });
    about(c, 800, 220, { dy: Math.sin(t * 1.2) * 5 }, () => {
      phone(c, 800, 220, 330, { glow: 0.45 + 0.3 * Math.sin(t * 2) });
      plate(c, 'a promise', 800, 258, 24, rise(t, P.at(0, 0.6)));
    });
  }),
};

