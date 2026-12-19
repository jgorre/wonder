import { clamp } from '../../../src/engine/draw';
import { scrubber } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { about, ask, bank, box, curve, env, fade, GREY, hatch, labels, ledger, lerp, line, LOAN, noise, person, plate, rise, seg, shop, shot, shotWith, stream, tile, txt, type Ctx } from '../parts';

/** The ledger as Chapter 2 finds it: everything already on it, the same height on both sides. */
const BASE = [90, 70, 80];
const base = () => BASE.map((h) => ({ h }));
/** How tall the new loan stands on each side. */
const NEW = 110;

/** Small arrows rising beside the ledger (or sinking): both sides, at once. */
function drift(c: Ctx, t: number, from: number, dir: 1 | -1, a = 1) {
  stream(t, from, 0.9, 2, (u) => {
    for (const x of [415, 1185]) {
      const y = dir > 0 ? lerp(480, 230, u) : lerp(230, 480, u);
      fade(c, env(u, 0.3) * a, () => {
        line(c, x - 16, y + dir * 12, x, y - dir * 6, { lw: 4 });
        line(c, x, y - dir * 6, x + 16, y + dir * 12, { lw: 4 });
      });
    }
  });
}

/** Chapter 2: The loan that creates money */
export const ch2: Record<string, Scene> = {
  // The bank itself makes it, every time it lends.
  '2.1': shot((c, t, P) => {
    const spots = [250, 1350, 470, 1130];
    spots.forEach((x, i) => person(c, x, 540, 90, { a: rise(t, P.at(1, 0) + i * 0.12) }));
    const one = (u: number, k: number) => {
      const x = spots[k % 4];
      const born = clamp(u / 0.22);
      const go = seg(u, 0.26, 0.6, (v) => v * v * (3 - 2 * v));
      const w = 110 * born;
      const px = lerp(800, x, go);
      const py = lerp(150, 400, go) - Math.sin(go * Math.PI) * 60;
      hatch(c, px - w / 2, py - 32 * born, w, 64 * born, t, clamp((1 - u) / 0.15));
    };
    stream(t, P.at(1, 0), 1.35, 4.6, (u, k) => one(u, k + 1));
    const first = rise(t, P.at(0, 0.35), 1);
    const go = rise(t, P.at(1, 0), 1.4);
    hatch(c, lerp(800, 250, go) - 55 * first, lerp(150, 400, go) - 32 * first, 110 * first, 64 * first, t, 1 - rise(t, P.at(1, 0) + 2.6, 0.6));
    bank(c, 800, 540, 400, { a: rise(t, 0.2) });
  }),

  // The common picture, savings handed on to a borrower, is set aside.
  '2.2': shot((c, t, P) => {
    const off = rise(t, P.at(1, 0.15), 1);
    fade(c, rise(t, 0.2) * lerp(1, 0.4, off), () =>
      about(c, 800, 320, { s: lerp(1, 0.86, off) }, () => {
        for (const [i, y] of [250, 390, 530].entries()) person(c, 270, y, 100, { a: rise(t, 0.3 + i * 0.15) });
        txt(c, 'savings', 270, 570, 24, { col: GREY });
        txt(c, 'a borrower', 1330, 570, 24, { col: GREY });
        person(c, 1330, 460, 140);
        stream(t, P.at(0, 0.3), 0.62, 4.2, (u, k) => {
          const y = [215, 355, 495][k % 3];
          const a = clamp(u / 0.45);
          const b = clamp((u - 0.55) / 0.45);
          if (u < 0.5) tile(c, lerp(330, 720, a), lerp(y, 400, a), 24, env(a, 0.12));
          else tile(c, lerp(880, 1255, b), 400, 24, env(b, 0.12));
        });
        bank(c, 800, 520, 320);
      }),
    );
    const cut = rise(t, P.at(1, 0.3), 0.8);
    if (cut > 0) line(c, 300, 520, lerp(300, 1300, cut), lerp(520, 120, cut), { lw: 7 });
  }),

  // The amount is typed into your account, your promise is written on the other side, and both sides grow at once.
  '2.3': shot((c, t, P) => {
    const typing = P.at(0, 0.62);
    const n = Math.floor(clamp((t - typing) / 1.3) * (LOAN.length + 1));
    const promise = rise(t, P.at(1, 0.35), 0.9);
    const grow = rise(t, P.at(2, 0.05), 1.5);
    const at = ledger(c, t, {
      a: rise(t, 0.2),
      own: [...base(), { h: NEW * grow, kind: 'new' }],
      owe: [...base(), { h: NEW * grow, kind: 'new' }],
    });
    const y = at.owe[2].y - NEW;
    const [xl, xr] = [at.own[0].x, at.owe[0].x];
    fade(c, 1 - grow, () => {
      if (promise > 0) box(c, xl, y + 3, 320, NEW - 6, { dash: [10, 10], off: t * 16, col: GREY, a: promise });
      box(c, xr, y + 3, 320, NEW - 6, { dash: [10, 10], off: t * 16, col: GREY, a: rise(t, P.at(0, 0.4)) });
    });
    plate(c, 'your promise to pay it back', xl + 160, y + NEW / 2, 22, promise);
    fade(c, rise(t, P.at(0, 0.4)), () => {
      plate(c, 'your account', xr + 160, y + 32, 20);
      const str = n > 0 ? '+ ' + LOAN.slice(0, n - 1) : '+';
      plate(c, str, xr + 160, y + 70, 30);
      box(c, xr + 248, y + 56, 3, 28, { fill: '#f2f2f2', lw: 0, a: 0.5 + 0.5 * Math.sin(t * 5) });
    });
    txt(c, 'new money', xr + 400, y + NEW / 2, 30, { align: 'left', a: rise(t, P.at(2, 0.45)), weight: 650 });
    drift(c, t, P.at(2, 0.1), 1);
  }),

  // Touch moment: one loan's life. Granted, spent (the money moves to the shop's bank), repaid (it is gone).
  '2.4': shotWith((ctx) => {
      const names = labels(ctx.shot);
      const stops = [0.22, 0.6, 1];
      let p = 0;
      ctx.touch(
        scrubber(ctx, {
          x: 300,
          y: 520,
          w: 1000,
          ticks: names.map((label, i) => ({ at: stops[i], label })),
          strings: { aria: "Drag through a loan's life" },
          onChange: (v) => {
            p = v;
            ctx.repaint();
          },
        }),
      );
      const soft = (v: number) => v * v * (3 - 2 * v);
      return (c, t) => {
        const H = 76;
        const W = 200;
        const granted = seg(p, 0.02, 0.2, soft);
        const spent = seg(p, 0.3, 0.56, soft);
        const back = seg(p, 0.66, 0.84, soft);
        const repaid = seg(p, 0.87, 0.99, soft);
        const there = spent - back;
        const live = granted * (1 - repaid);
        const floor = 450;
        const o = { col: W, gap: 30, base: floor, top: 130, size: 20, names: ['owns', 'owes'] as [string, string] };
        txt(c, 'your bank', 470, 78, 28, { weight: 650 });
        txt(c, "the shop's bank", 1130, 78, 28, { weight: 650 });
        const A = ledger(c, t, { ...o, cx: 470, own: [{ h: 70 }], owe: [{ h: 70 + H }] });
        const B = ledger(c, t, { ...o, cx: 1130, own: [{ h: 80 }], owe: [{ h: 80 }] });
        // your promise stands on the bank's own money; when that is paid over, it comes down
        const ownTop = A.own[0].y;
        const px = A.own[0].x;
        const py = ownTop - H * (1 - there) - H * live;
        // the bank pays the shop's bank with money of its own, as the new money moves across
        const arc = Math.sin(Math.PI * (spent < 1 ? spent : 1 - back)) * 46;
        const move = (x0: number, y0: number, x1: number, y1: number) => [lerp(x0, x1, there), lerp(y0, y1, there) - arc] as const;
        const [rx, ry] = move(px, ownTop - H, B.own[0].x, B.own[0].y - H);
        box(c, rx, ry + 3, W, H - 6, { col: GREY, fill: '#26272a' });
        txt(c, "bank's own money", rx + W / 2, ry + H / 2, 20, { col: GREY });
        hatch(c, px, py + 3, W, H * live - 6, t);
        plate(c, 'your promise', px + W / 2, py + (H * live) / 2, 20, clamp(live * 2 - 1));
        const [mx, my] = move(A.owe[0].x, A.owe[0].y - H, B.owe[0].x, B.owe[0].y - H);
        hatch(c, mx, my + H * (1 - live) + 3, W, H * live - 6, t);
        plate(c, 'new money', mx + W / 2, my + H * (1 - live) + (H * live) / 2, 20, clamp(live * 2 - 1));
        // before the loan, and after it: only the outlines, where the two blocks are not
        fade(c, 1 - clamp(live * 3), () => {
          for (const x of [px, A.owe[0].x]) box(c, x, A.owe[0].y - H + 3, W, H - 6, { dash: [10, 10], off: t * 16, col: GREY });
        });
        txt(c, 'gone', A.owe[0].x + W / 2, A.owe[0].y - H / 2, 22, { col: GREY, a: seg(repaid, 0.7, 1) });
      };
    }),

  // Paid back: both sides shrink, and that much money is gone.
  '2.5': shot((c, t, P) => {
    const v = 1 - rise(t, P.at(1, 0.02), P.at(1, 0.8) - P.at(1, 0.02));
    const at = ledger(c, t, {
      a: rise(t, 0.1, 0.4),
      own: [...base(), { h: NEW * v, kind: 'new', label: 'your promise to pay it back' }],
      owe: [...base(), { h: NEW * v, kind: 'new', label: 'new money' }],
    });
    const y = at.owe[2].y - NEW;
    drift(c, t, P.at(0, 0.5), -1, 1 - rise(t, P.at(1, 0.9), 1.2));
    fade(c, rise(t, P.at(1, 0.1)), () => {
      for (const r of [at.own[0], at.owe[0]]) box(c, r.x, y + 3, r.w, NEW - 6, { dash: [10, 10], off: t * 16, col: GREY });
    });
    txt(c, 'gone', at.owe[0].x + 160, y + NEW / 2, 30, { col: GREY, a: 1 - clamp(v * 4) });
    stream(t, P.at(1, 0.3), 0.3, 3.2, (u, k) => {
      const r = k % 2 ? at.own[0] : at.owe[0];
      tile(c, r.x + noise(k) * r.w, y + NEW * 0.8 - 130 * u, 10 * (1 - u) + 3, env(u, 0.3) * 0.5);
    });
  }),

  // What limits it: the bank must pay other banks with its own money at the central bank, and that it cannot make.
  '2.6': shot((c, t, P) => {
    const swap = rise(t, P.at(2, 0) - 0.5, 0.9);
    // as much as it likes? the ledger climbs, until it is stopped
    fade(c, 1 - swap, () => {
      const stop = P.at(1, 0);
      const up = 330 * seg(Math.min(t, stop), 0.5, stop, (v) => v * v);
      const pile = (): { h: number; kind: 'new' }[] => Array.from({ length: 7 }, (_, i) => ({ h: clamp((up - i * 46) / 46) * 46, kind: 'new' }));
      ledger(c, t, { a: rise(t, 0.1, 0.4), top: 90, own: [{ h: 110 }, ...pile()], owe: [{ h: 110 }, ...pile()] });
      const no = rise(t, stop - 0.1, 0.35);
      line(c, 800 - 480 * no, 122, 800 + 480 * no, 122, { lw: 9, a: no });
    });
    fade(c, swap, () => {
      const start = P.at(2, 0.3);
      const low = P.at(4, 0.1);
      const run = rise(t, low, P.at(4, 1) - low + 0.4);
      bank(c, 800, 236, 300);
      txt(c, 'central bank: the bank for banks', 800, 32, 24, { weight: 650 });
      bank(c, 290, 560, 240, { name: 'your bank' });
      shop(c, 1400, 560, 120);
      bank(c, 1180, 560, 240, { name: "the shop's bank" });
      // the loan is spent: the new money goes across, below
      const spend = rise(t, P.at(2, 0.15), 2.2);
      hatch(c, lerp(430, 1000, spend), 470, 110, 60, t, rise(t, P.at(2, 0.05)) * (1 - rise(t, P.at(2, 0.15) + 2.4)));
      stream(t, low, 1.3, 2.6, (u) => hatch(c, lerp(430, 1000, u), 478, 80, 44, t, env(u)));
      // ...and the bank pays with its own money, above
      const paid = rise(t, start + 0.4, 1.2);
      const level = lerp(0.85 - 0.18 * paid, 0.1, run) + 0.025 * Math.sin(t * 2.2) * run;
      const jar = (x: number, v: number, name: string) => {
        box(c, x, 372 - 112 * v, 210, 112 * v, { fill: '#f2f2f2', lw: 0, a: 0.85 });
        box(c, x, 254, 210, 120, { lw: 3 });
        txt(c, name, x + 105, 398, 21, { col: GREY });
      };
      jar(540, level, "your bank's own money");
      jar(850, 0.3 + 0.18 * paid + 0.35 * run + 0.025 * Math.sin(t * 2.2) * run, "the shop's bank's");
      const hop = (u: number) => tile(c, lerp(645, 955, u), 330 - Math.sin(u * Math.PI) * 60, 26, env(u));
      const u1 = seg(t, start, start + 1.6);
      if (u1 > 0 && u1 < 1) hop(u1);
      stream(t, low, 1.3, 1.6, hop);
      // it cannot make more of that
      fade(c, rise(t, P.at(3, 0.1)), () => {
        txt(c, '+', 480, 310, 74, { weight: 600 });
        line(c, 446, 348, 514, 280, { lw: 4 });
      });
      txt(c, 'runs short', 645, 322, 26, { a: run * (0.75 + 0.25 * Math.sin(t * 2.2)), weight: 650 });
    });
  }),

  // The new money is the borrower's. So where does the bank's profit come from?
  '2.7': shot((c, t, P) => {
    const go = rise(t, P.at(0, 0.25), 1.6);
    bank(c, 470, 540, 380, { a: rise(t, 0.1) });
    person(c, 1150, 540, 170, { a: rise(t, 0.2) });
    const [x, y] = [lerp(470, 1150, go), lerp(250, 290, go) - Math.sin(go * Math.PI) * 90 + Math.sin(t * 1.1) * 5];
    hatch(c, x - 110, y - 45, 220, 90, t, rise(t, 0.3));
    plate(c, 'new money', x, y, 24, rise(t, 0.3));
    const q = rise(t, P.at(1, 0.1), 0.8);
    fade(c, q, () => {
      box(c, 360, 130, 220, 130, { dash: [12, 12], off: t * 18, col: GREY });
      ask(c, 470, 198, 100, t);
    });
    curve(c, 600, 480, 790, 520, 1040, 480, { dash: [8, 12], off: -t * 18, col: GREY, a: q });
  }),
};
