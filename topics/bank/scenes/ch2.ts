import type { Scene } from '../../../src/engine/types';
import { about, APP, arrow, ask, AT_BANK, bank, BANK, bankPromise, BG, box, car, clamp, cyc, env, fade, GREY, hatch, IN_APP, lerp, line, noise, person, phone, plate, press, ring, rise, seg, shot, stream, tile, txt, WHITE, YOU, yourPromise, type Ctx } from '../parts';

const soft = (v: number) => v * v * (3 - 2 * v);

/** The one loan's stage: your bank on the left, your phone and you on the right. */
function stage(c: Ctx, t: number, a = 1) {
  bank(c, BANK.x, BANK.base, BANK.w, { a, name: 'your bank' });
  fade(c, a, () => {
    phone(c, APP.x, APP.y, APP.h, { blank: true });
    txt(c, 'your account', APP.x, 165, 25, { col: GREY });
    txt(c, '2,000', APP.x, 225, 36, { weight: 600 });
    person(c, YOU.x, YOU.base + Math.sin(t * 1.1) * 2, YOU.s);
    txt(c, 'you', YOU.x, YOU.base + 28, 22, { col: GREY });
  });
}
/** The two ways the promises went: the bank's to you, above; yours to the bank, below. */
const toYou = (c: Ctx, t: number, a: number) => arrow(c, 560, 300, 800, 170, 1035, 285, t, { a });
const toBank = (c: Ctx, t: number, a: number) => arrow(c, 1035, 455, 800, 560, 560, 475, t, { a, col: GREY });

/** The interest, kept: a small striped pile beside the bank. `n` slabs of it. */
const SLAB = { x: 620, w: 110, h: 5 };
function extra(c: Ctx, t: number, n: number, cx = SLAB.x, base = BANK.base) {
  hatch(c, cx - SLAB.w / 2, base - SLAB.h * n, SLAB.w, SLAB.h * n, t);
}

/** Chapter 2: The loan that creates money */
export const ch2: Record<string, Scene> = {
  // Out of loans. Not from a press: from a promise, every time the bank lends.
  '2.1': shot((c, t, P) => {
    const spots = [250, 1350, 480, 1120];
    const word = rise(t, P.at(2, 0.05));
    spots.forEach((x, i) => person(c, x, 560, 100, { a: rise(t, 0.3 + i * 0.12) }));
    stream(t, P.at(0, 0.15), 1.35, 4.6, (u, k) => {
      const go = seg(u, 0.12, 0.56, soft);
      const x = lerp(800, spots[k % 4], go);
      const y = lerp(300, 420, go) - Math.sin(go * Math.PI) * 70;
      const lit = seg(u, 0.54, 0.64);
      fade(c, clamp(u / 0.1) * clamp((1 - u) / 0.12), () => {
        box(c, x - 68, y - 28, 136, 56, { fill: BG, r: 8 });
        box(c, x - 68, y - 28, 136, 56, { fill: WHITE, lw: 0, r: 8, a: lit });
        txt(c, 'a loan', x, y, 23, { a: 1 - word, col: lit > 0.5 ? BG : WHITE });
        txt(c, 'a promise', x, y, 23, { a: word, col: lit > 0.5 ? BG : WHITE });
      });
    });
    bank(c, 800, 560, 360, { a: rise(t, 0.1) });
    // no press
    fade(c, rise(t, P.at(1, 0)) * lerp(1, 0.45, word), () => {
      press(c, 800, 140, t);
      txt(c, 'printed', 800, 76, 23, { col: GREY });
      const cut = rise(t, P.at(1, 0.4), 0.6);
      if (cut > 0) line(c, 705, 200, lerp(705, 895, cut), lerp(200, 80, cut), { lw: 6 });
    });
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

  // Two promises, made at the same moment, going opposite ways. The bank's becomes the number in your app.
  '2.3': shot((c, t, P) => {
    stage(c, t, rise(t, 0.1));
    const want = rise(t, P.at(0, 0.45)) * (1 - rise(t, P.at(1, 0) - 0.3, 0.6));
    fade(c, want, () => {
      car(c, 800, 400, 300, 0);
      ring(c, 800, 340, 190 + Math.sin(t * 1.5) * 5, { dash: [12, 12], col: GREY });
    });
    const made = rise(t, P.at(1, 0.15), 0.9);
    const give = rise(t, P.at(2, 0.25), 1.5);
    const owe = rise(t, P.at(3, 0.2), 1.5);
    toYou(c, t, made);
    toBank(c, t, made);
    plate(c, "the bank's promise to you", 800, 130, 26, rise(t, P.at(2, 0)));
    plate(c, 'your promise to the bank', 800, 575, 26, rise(t, P.at(3, 0)));
    // you can spend it: the number in the app glows
    const spend = rise(t, P.at(2, 0.75));
    bankPromise(c, lerp(800, IN_APP.x, give), lerp(245, IN_APP.y, give) - Math.sin(give * Math.PI) * 30, 0, { a: made });
    box(c, IN_APP.x - 114, IN_APP.y - 51, 228, 102, { a: spend * (0.45 + 0.3 * Math.sin(t * 2)), r: 14 });
    txt(c, 'you can spend it', APP.x, 415, 23, { a: spend });
    yourPromise(c, lerp(800, AT_BANK.x, owe), lerp(455, AT_BANK.y, owe) + Math.sin(owe * Math.PI) * 25, t, { a: made });
  }),

  // Only the bank's promise is money. It lights up, once; yours stays a piece of paper.
  '2.4': shot((c, t, P) => {
    const lit = rise(t, P.at(0, 0.35), 0.9);
    const born = rise(t, P.at(1, 0.25), 0.9);
    const none = rise(t, P.at(2, 0)) * (1 - rise(t, P.at(3, 0) - 0.3, 0.5));
    const type = P.at(3, 0.15);
    const typed = rise(t, P.at(3, 0));
    stage(c, t);
    toYou(c, t, 1 - 0.65 * lit);
    toBank(c, t, 1 - 0.65 * lit);
    yourPromise(c, AT_BANK.x, AT_BANK.y, t);
    plate(c, 'only a promise', BANK.x, 275, 26, lit);
    // new money, out of nothing, in one place
    stream(t, P.at(1, 0.25), 2.2, 2.2, (u) => box(c, IN_APP.x - 105 - 18 * u, IN_APP.y - 42 - 18 * u, 210 + 36 * u, 84 + 36 * u, { a: 0.7 * env(u, 0.25), r: 10 + 14 * u }));
    bankPromise(c, IN_APP.x, IN_APP.y, lit);
    txt(c, 'money', APP.x, 424, 28, { a: lit * (1 - born), weight: 650 });
    txt(c, 'new money', APP.x, 424, 30, { a: born, weight: 700 });
    // not printed...
    fade(c, none, () => {
      press(c, 800, 350, t);
      txt(c, 'printed', 800, 284, 23, { col: GREY });
      const cut = rise(t, P.at(2, 0.3), 0.5);
      if (cut > 0) line(c, 705, 415, lerp(705, 895, cut), lerp(415, 285, cut), { lw: 6 });
    });
    // ...typed
    fade(c, typed, () => {
      const beat = Math.max(0, t - type) / 0.34;
      for (let i = 0; i < 12; i++) {
        const [col, row] = [i % 4, Math.floor(i / 4)];
        // (one key after another, with a rest after every six)
        const k = Math.floor(beat);
        const down = t > type && k % 10 < 6 && Math.floor(noise(k) * 12) === i ? Math.sin((beat % 1) * Math.PI) : 0;
        const [x, y] = [716 + col * 44, 292 + row * 44 + down * 4];
        box(c, x, y, 36, 36, { r: 6, lw: 2 });
        box(c, x, y, 36, 36, { r: 6, lw: 0, fill: WHITE, a: down * 0.6 });
      }
      txt(c, 'typed', 800, 264, 23, { col: GREY });
      box(c, IN_APP.x + 86, IN_APP.y - 20, 3, 40, { fill: BG, lw: 0, a: 0.5 + 0.5 * Math.sin(t * 4) });
    });
  }),

  // As much as it likes? No: the rules press down on the pile, and not everyone who asks is lent to.
  '2.5': shot((c, t, P) => {
    const no = P.at(1, 0);
    const press1 = rise(t, no - 0.15, 0.7);
    const floor = 560;
    const bar = lerp(-70, 200, press1) + (Math.sin(t * 1.7) * 6 + 6) * press1;
    const free = 620 * seg(t, 0.4, no, (v) => v * v);
    const top = Math.max(floor - free, press1 > 0 ? bar + 56 : -60);
    const h = floor - top;
    const n = Math.max(1, Math.ceil(free / 44));
    for (let i = 0; i < n; i++) {
      const each = h / n;
      box(c, 300, floor - (i + 1) * each + 2, 220, each - 4, { fill: WHITE, lw: 0, a: 0.72 + 0.18 * Math.sin(i * 0.7 - t * 2) });
    }
    line(c, 200, floor + 3, 620, floor + 3, { lw: 3 });
    txt(c, 'new money', 410, floor + 30, 24, { col: GREY, a: rise(t, 0.4) });
    box(c, 190, bar, 440, 56, { fill: BG, lw: 5, a: press1 });
    txt(c, 'the rules', 410, bar + 29, 28, { a: rise(t, P.at(2, 0.05)), weight: 650 });
    // who it lends to
    const who = P.at(2, 0.35);
    bank(c, 920, 520, 300, { a: rise(t, 0.2) });
    fade(c, rise(t, who - 0.3), () => {
      stream(t, who, 4.1, 7.4, (u, k) => {
        const yes = k % 3 !== 1;
        const come = seg(u, 0, 0.36, soft);
        const leave = seg(u, 0.56, 1, soft);
        const told = seg(u, 0.48, 0.54);
        const x = lerp(lerp(1570, 1150, come), 1640, leave);
        const y = 520 + 62 * seg(u, 0.54, 0.66, soft);
        const step = Math.abs(Math.sin(u * 46)) * -3 * (u < 0.36 || u > 0.56 ? 1 : 0);
        person(c, x, y + step, 110, { a: clamp(u / 0.05) * (yes ? 1 : lerp(1, 0.4, told)) });
        if (u < 0.5) fade(c, seg(u, 0.32, 0.37) * (1 - told), () => ask(c, x, 375, 46, t));
        if (yes) box(c, x - 36, y - 152, 72, 32, { fill: WHITE, lw: 0, a: told });
        else fade(c, told * (1 - leave), () => {
          line(c, x - 16, y - 152, x + 16, y - 120, { lw: 5 });
          line(c, x + 16, y - 152, x - 16, y - 120, { lw: 5 });
        });
      });
      txt(c, 'will they pay it back?', 1190, 270, 27, { a: rise(t, P.at(2, 0.55)) });
    });
  }),

  // The same 10,000 leaves your account for the seller, and then goes round like any other money.
  '2.6': shot((c, t, P) => {
    const pay = rise(t, P.at(0, 0.2), 1.8);
    const drive = rise(t, P.at(0, 0.5), 2);
    const on = rise(t, P.at(1, 0.3), 1);
    // the way round: the seller first, then from hand to hand, and back again
    const ring1: [number, number][] = [[1330, 560], [1180, 290], [800, 270], [420, 290], [620, 560], [980, 560]];
    // all the other money, going round as well
    if (on > 0)
      stream(t, P.at(1, 0.4), 0.34, 2, (u, k) => {
        const i = Math.floor(noise(k) * 6);
        const [a, b] = [ring1[i], ring1[(i + 1 + Math.floor(noise(k + 50) * 5)) % 6]];
        tile(c, lerp(a[0], b[0], u), lerp(a[1], b[1], u) - 70 - Math.sin(u * Math.PI) * 24, 11, env(u) * 0.45);
      });
    ring1.forEach(([x, y], i) => person(c, x, y + Math.sin(t * 1.2 + i * 1.7) * 2, 120, { a: i ? on : rise(t, 0.2) }));
    txt(c, 'the seller', 1330, 588, 22, { col: GREY, a: rise(t, 0.2) });
    // you, your phone and the car, until the money has moved on
    fade(c, rise(t, 0.1) * (1 - on), () => {
      person(c, 190, 560, 150);
      txt(c, 'you', 190, 588, 22, { col: GREY });
      phone(c, 420, 310, 440, { blank: true });
      txt(c, 'your account', 420, 170, 23, { col: GREY });
      txt(c, '2,000', 420, 225, 34, { weight: 600 });
      box(c, 325, 285, 190, 78, { dash: [10, 10], off: t * 16, col: GREY, a: pay, r: 10 });
      car(c, lerp(1060, 760, drive), 560, 270, -300 * drive);
    });
    const each = 2.3;
    const gone = Math.max(0, t - P.at(1, 0.5)) / each;
    const k = Math.floor(gone);
    const hop = seg(gone - k, 0.35, 1, soft);
    const [a, b] = [ring1[k % 6], ring1[(k + 1) % 6]];
    const head = 152;
    const x = pay < 1 ? lerp(420, 1330, pay) : lerp(a[0], b[0], hop);
    const y = pay < 1 ? lerp(324, 560 - head, pay) - Math.sin(pay * Math.PI) * 130 : lerp(a[1], b[1], hop) - head - Math.sin(hop * Math.PI) * 30;
    bankPromise(c, x, y, 1, { a: rise(t, 0.1), s: lerp(0.9, 0.72, pay) });
  }),

  // Paid back over the years: the 10,000 is gone, and so is your promise. The little extra stays.
  '2.7': shot((c, t, P) => {
    const N = 12;
    const from = P.at(0, 0.15);
    const until = P.at(1, 0.75);
    const left = 1 - clamp((t - from) / (until - from));
    const [w, h, x, floor] = [210, 200, 1170, 560];
    const a = rise(t, 0.1);
    bank(c, BANK.x, BANK.base, BANK.w, { a, name: 'your bank' });
    person(c, YOU.x, YOU.base + Math.sin(t * 1.1) * 2, YOU.s, { a });
    txt(c, 'you', YOU.x, YOU.base + 28, 22, { col: GREY, a });
    yourPromise(c, AT_BANK.x, AT_BANK.y, t, { a: a * clamp(left * 1.6) });
    // what is left of it
    box(c, x - w / 2, floor - h, w, h, { dash: [10, 10], off: t * 16, col: GREY, a });
    box(c, x - w / 2, floor - h * left, w, h * left, { fill: WHITE, lw: 0, a });
    txt(c, '10,000', x, floor - h - 28, 34, { weight: 700, a: a * clamp(left * 4) });
    txt(c, 'gone', x, floor - h / 2, 32, { col: GREY, a: rise(t, until - 0.2) });
    // the payments: the loan's part dissolves on the way, the extra goes on to the bank
    const every = (until - from) / N;
    let kept = 0;
    for (let k = 0; k < N; k++) {
      const u = clamp((t - from - k * every) / 2.1);
      if (u <= 0) continue;
      if (u >= 1) kept++;
      else {
        const e = soft(u);
        const px = lerp(1050, SLAB.x, e);
        const py = lerp(440, floor - SLAB.h * k + 32, e) - Math.sin(e * Math.PI) * 70;
        tile(c, px, py, 44 * (1 - 0.5 * seg(u, 0.35, 0.8)), clamp(u / 0.1) * (1 - seg(u, 0.35, 0.8)));
        hatch(c, px - 24, py - 38, 48, 13, t, clamp(u / 0.1) * clamp((1 - u) / 0.08));
      }
    }
    extra(c, t, kept);
    const stays = rise(t, P.at(2, 0), 0.9);
    txt(c, 'interest', SLAB.x, floor + 28, 25, { a: rise(t, P.at(0, 0.75)), weight: 650 });
    box(c, SLAB.x - 70, floor - SLAB.h * N - 10, 140, SLAB.h * N + 18, { a: stays * (0.55 + 0.35 * Math.sin(t * 2)), lw: 3, r: 10 });
    // the years going round, until it is all paid
    fade(c, rise(t, from) * (1 - rise(t, until + 0.3)), () => {
      ring(c, 800, 120, 38, { col: GREY });
      const turn = cyc(t - from, 1.6) * Math.PI * 2 - Math.PI / 2;
      line(c, 800, 120, 800 + Math.cos(turn) * 29, 120 + Math.sin(turn) * 29, { lw: 4 });
      txt(c, 'over the years', 800, 184, 24, { col: GREY });
    });
  }),

  // The small extra, with the bank. Beside it, the shape of how far it might go.
  '2.8': shot((c, t, P) => {
    const more = P.at(1, 0.15);
    bank(c, BANK.x, BANK.base, BANK.w, { name: 'your bank' });
    const x = SLAB.x;
    box(c, x - 70, 560 - SLAB.h * 12 - 10, 140, SLAB.h * 12 + 18, { a: 0.55 + 0.35 * Math.sin(t * 2), lw: 3, r: 10 });
    extra(c, t, 12);
    txt(c, 'interest', x, 588, 25, { weight: 650 });
    for (let i = 0; i < 5; i++) {
      const u = rise(t, more + i * 0.32, 1.1);
      const tall = (60 * 1.48 ** (i + 1) + Math.sin(t * 1.3 - i * 0.8) * 7) * u;
      hatch(c, 735 + i * 140, 560 - tall, SLAB.w, tall, t, u * 0.5);
    }
    const along = rise(t, more, 2);
    line(c, 715, 563, lerp(715, 1430, along), 563, { lw: 3, a: along > 0 ? 1 : 0 });
  }),
};
