import type { Scene } from '../../../src/engine/types';
import { about, bank, box, env, fade, GREY, labels, ledger, lerp, line, noise, person, ring, rise, seg, shot, shotWith, stream, TAU, tile, txt, WHITE } from '../parts';

/** Chapter 3: How a bank earns its living */
export const ch3: Record<string, Scene> = {
  // Interest: what you borrowed, and a little extra each year.
  '3.1': shot((c, t, P) => {
    const a = rise(t, 0.2);
    const pay = P.at(1, 0.55);
    person(c, 250, 540, 150, { a });
    bank(c, 1330, 540, 300, { a });
    box(c, 560, 300, 400, 190, { a: rise(t, P.at(0, 0.2)), lw: 3 });
    txt(c, 'what you borrowed', 760, 395, 30, { a: rise(t, P.at(0, 0.2)) });
    // the extra, year after year, on top and then across to the bank
    stream(t, pay, 2.4, 5, (u) => {
      const go = seg(u, 0.42, 0.85, (v) => v * v * (3 - 2 * v));
      const w = lerp(400 * Math.min(1, u / 0.12), 120, go);
      box(c, lerp(760, 1330, go) - w / 2, lerp(262, 290, go) - Math.sin(go * Math.PI) * 80, w, 26, { fill: WHITE, lw: 0, a: Math.min(1, (1 - u) / 0.12) });
    });
    txt(c, 'interest', 760, 190, 34, { a: rise(t, P.at(0, 0.6)), weight: 650 });
    // the years going round
    fade(c, rise(t, pay - 0.4), () => {
      ring(c, 760, 100, 34, { col: GREY });
      const turn = (Math.max(0, t - pay) / 2.4) * TAU - TAU / 4;
      line(c, 760, 100, 760 + Math.cos(turn) * 26, 100 + Math.sin(turn) * 26, { lw: 4 });
      txt(c, 'each year', 815, 100, 24, { align: 'left', col: GREY });
    });
  }),

  // Two flows of interest, one small and one larger. The bank keeps the difference.
  '3.2': shot((c, t, P) => {
    const inn = P.at(0, 0.05);
    const out = P.at(0, 0.6);
    const gap = rise(t, P.at(1, 0.05), 1.1);
    for (const [i, y] of [330, 440, 550].entries()) {
      person(c, 230, y, 90, { a: rise(t, 0.2 + i * 0.1) });
      person(c, 1370, y, 90, { a: rise(t, out - 0.6 + i * 0.1) });
    }
    txt(c, 'accounts', 230, 590, 23, { col: GREY, a: rise(t, 0.3) });
    txt(c, 'borrowers', 1370, 590, 23, { col: GREY, a: rise(t, out - 0.5) });
    stream(t, inn, 0.75, 2.6, (u, k) => tile(c, lerp(650, 290, u), lerp(470, [300, 410, 520][k % 3], u), 12, env(u)));
    stream(t, out, 0.75, 2.6, (u, k) => tile(c, lerp(1310, 950, u), lerp([300, 410, 520][k % 3], 470, u), 34, env(u)));
    bank(c, 800, 560, 330, { a: rise(t, 0.1) });
    // the two, side by side
    const [h0, h1] = [45 * rise(t, inn + 0.6, 1), 165 * rise(t, out + 0.6, 1)];
    const [x0, x1] = [lerp(430, 690, gap), lerp(1050, 810, gap)];
    const floor = 260;
    box(c, x0, floor - h0, 100, h0, { fill: WHITE, lw: 0, a: 0.5 });
    box(c, x1, floor - h1, 100, h1, { fill: WHITE, lw: 0, a: 0.5 });
    txt(c, 'pays', x0 + 50, floor + 22, 22, { a: rise(t, inn + 0.6), col: GREY });
    txt(c, 'charges', x1 + 50, floor + 22, 22, { a: rise(t, out + 0.6), col: GREY });
    fade(c, gap, () => {
      box(c, x1, floor - 165, 100, 120, { fill: WHITE, lw: 0, a: 0.8 + 0.2 * Math.sin(t * 2) });
      line(c, x0, floor - 45, x1 + 100, floor - 45, { dash: [8, 8], off: t * 14 });
      txt(c, 'the gap', x0 - 20, floor - 105, 32, { align: 'right', weight: 650 });
    });
    const fees = P.at(2, 0.1);
    fade(c, rise(t, fees), () => {
      box(c, 1120, 110, 96, 60, { r: 8 });
      line(c, 1120, 130, 1216, 130, { lw: 6 });
      txt(c, 'cards', 1235, 140, 23, { align: 'left', col: GREY });
      line(c, 1124, 212, 1212, 212, { lw: 4 });
      line(c, 1196, 200, 1212, 212, { lw: 4 });
      line(c, 1196, 224, 1212, 212, { lw: 4 });
      txt(c, 'transfers', 1235, 212, 23, { align: 'left', col: GREY });
    });
    stream(t, fees + 0.5, 0.7, 2.4, (u, k) => tile(c, lerp(1110, 900, u), lerp(k % 2 ? 140 : 212, 390, u), 10, env(u)));
  }),

  // A small gap, times something enormous, is something enormous.
  '3.3': shotWith((ctx) => { const names = labels(ctx.shot); return (c, t, P) => {
    const pile = P.at(1, 0.15);
    const COLS = 15;
    const ROWS = 18;
    const [x0, floor, w, h] = [800, 580, 40, 26];
    const full = COLS * ROWS;
    const n = full * seg(t, pile, P.at(2, 0.35), (v) => v * v);
    const small = 1 - rise(t, pile, 1);
    fade(c, rise(t, 0.2) * small, () => {
      box(c, 640, 300, 120, 200, { col: GREY });
      box(c, 840, 300, 120, 200, { col: GREY });
      box(c, 840, 274, 120, 26, { fill: WHITE, lw: 0 });
      line(c, 600, 300, 1000, 300, { dash: [8, 8], off: t * 14 });
      txt(c, 'the gap', 900, 244, 28, { weight: 650 });
    });
    for (let i = 0; i < Math.min(full, n); i++) {
      const [col, row] = [i % COLS, Math.floor(i / COLS)];
      box(c, x0 + col * w + 2, floor - (row + 1) * h + 2, w - 4, h - 4, { fill: WHITE, lw: 0, r: 2, a: 0.62 + 0.28 * Math.sin(col * 0.5 + row * 0.35 - t * 1.7) });
    }
    // more of the same, still coming
    stream(t, pile, 0.14, 1.5, (u, k) => {
      const top = floor - (Math.min(full, n) / COLS) * h;
      box(c, x0 + Math.floor(noise(k) * COLS) * w + 2, lerp(-30, top, u), w - 4, h - 4, { fill: WHITE, lw: 0, r: 2, a: 0.7 * env(u, 0.2) });
    });
    txt(c, names[0] ?? '', 420, 290, 62, { a: rise(t, P.at(2, 0.55), 0.9), weight: 700 });
    txt(c, names[1] ?? '', 420, 365, 34, { a: rise(t, P.at(2, 0.1), 0.9), col: GREY, weight: 600 });
  }; }),

  // Something in the picture is quietly off balance.
  '3.4': shot((c, t, P) => {
    const tip = rise(t, P.at(0, 0.3), 2.2) * Math.sin(Math.max(0, t - P.at(0, 0.3)) * 1.15) * 0.05;
    about(c, 800, 560, { turn: tip }, () =>
      ledger(c, t, { base: 540, a: rise(t, 0.1), own: [{ h: 120 }, { h: 90 }, { h: 100 }], owe: [{ h: 80 }, { h: 70 }, { h: 90 }, { h: 70 }] }),
    );
    line(c, 800, 552, 770, 606, { lw: 3 });
    line(c, 800, 552, 830, 606, { lw: 3 });
    line(c, 770, 606, 830, 606, { lw: 3 });
  }),
};
