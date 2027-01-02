import type { Scene } from '../../../src/engine/types';
import { about, arrow, ask, bank, bankPromise, BG, box, clamp, curve, DIM, env, fade, GREY, hatch, labels, lerp, line, noise, note, person, phone, plate, ring, rise, seg, shot, shotWith, stream, tile, txt, WHITE, type Ctx } from '../parts';

/**
 * Chapter 4, The money banks can't make: a storyboard (parts.ts), not yet produced.
 * 4.1 to 4.4 are one picture: two phones, each under its own bank, and the central bank between
 * and above them with one balance for each bank. Money at the central bank is solid white here;
 * the numbers in people's accounts are only written, or striped.
 */

const L = 300;
const R = 1300;
const BANKS = { base: 230, w: 210 };
const PHONES = { y: 440, h: 290 };
const CENTRAL = { x: 800, base: 210, w: 280 };
/** The two balances at the central bank. */
const BAL = { l: 650, r: 950, top: 300, w: 170, h: 150 };
const MID = BAL.top + BAL.h / 2;

/** One side: a bank and, under it, the phone of someone who has their account there. */
function side(c: Ctx, x: number, who: string, whose: string, amount: number, o: { a?: number; phone?: number } = {}) {
  fade(c, o.a ?? 1, () => {
    bank(c, x, BANKS.base, BANKS.w, { name: whose });
    fade(c, o.phone ?? 1, () => {
      phone(c, x, PHONES.y, PHONES.h, { blank: true });
      txt(c, who, x, PHONES.y - 50, 19, { col: GREY });
      txt(c, Math.round(amount).toLocaleString('en-US'), x, PHONES.y - 8, 40, { weight: 650 });
      for (let i = 0; i < 2; i++) line(c, x - 48, PHONES.y + 46 + i * 24, x + (i ? 14 : 44), PHONES.y + 46 + i * 24, { lw: 2, col: DIM });
    });
  });
}
const you = (c: Ctx, amount: number, o: { a?: number; phone?: number } = {}) => side(c, L, 'you', 'your bank', amount, o);
const friend = (c: Ctx, amount: number, o: { a?: number; phone?: number } = {}) => side(c, R, 'your friend', "your friend's bank", amount, o);

/** A bank's balance at the central bank: a box, filled as far as `level`. */
function balance(c: Ctx, x: number, level: number, name: string, o: { a?: number; w?: number; top?: number; h?: number } = {}) {
  const { w = BAL.w, top = BAL.top, h = BAL.h } = o;
  fade(c, o.a ?? 1, () => {
    box(c, x - w / 2, top, w, h, { fill: BG });
    const fill = (h - 12) * clamp(level);
    box(c, x - w / 2 + 6, top + h - 6 - fill, w - 12, fill, { fill: WHITE, lw: 0, r: 2 });
    txt(c, name, x, top + h + 24, 19, { col: GREY });
  });
}
/** The central bank, its two balances, and the line from each to the bank it belongs to. */
function central(c: Ctx, t: number, name: string, l: number, r: number, o: { bank?: number; accounts?: number } = {}) {
  const acc = o.accounts ?? 1;
  fade(c, acc, () => {
    for (const [x, b, s] of [[L, BAL.l, 1], [R, BAL.r, -1]] as const) curve(c, x + s * 120, 190, b - s * 190, 210, b - s * (BAL.w / 2 + 6), BAL.top + 34, { col: GREY, dash: [8, 10], off: t * 12, lw: 2 });
  });
  bank(c, CENTRAL.x, CENTRAL.base, CENTRAL.w, { a: o.bank });
  txt(c, name, CENTRAL.x, CENTRAL.base + 30, 24, { a: o.bank, weight: 650 });
  balance(c, BAL.l, l, "your bank's balance", { a: acc });
  balance(c, BAL.r, r, "its balance", { a: acc });
}
/** A change, beside what changed. */
const change = (c: Ctx, str: string, x: number, y: number, a: number) => txt(c, str, x, y, 32, { a, weight: 700 });

const [WAS, FRIEND_WAS, SENT] = [2000, 800, 500];

// ---------------------------------------------------------------- 4.5: a busy flow

const CROWD = Array.from({ length: 6 }, (_, i) => 200 + i * 240);

// ---------------------------------------------------------------- 4.7: slow to come back

function house(c: Ctx, x: number, base: number, w: number, a = 1) {
  fade(c, a, () => {
    box(c, x - w * 0.4, base - w * 0.5, w * 0.8, w * 0.5, { fill: BG });
    line(c, x - w * 0.52, base - w * 0.48, x, base - w * 0.92);
    line(c, x, base - w * 0.92, x + w * 0.52, base - w * 0.48);
    box(c, x - w * 0.09, base - w * 0.28, w * 0.18, w * 0.28, { lw: 2, r: 1 });
  });
}

/** Chapter 4: The money banks can't make */
export const ch4: Record<string, Scene> = {
  // You and your bank; then your friend and theirs, and 500 on its way across.
  '4.1': shot((c, t, P) => {
    const send = P.at(1, 0.1);
    you(c, WAS, { a: rise(t, 0.1) });
    friend(c, FRIEND_WAS, { a: rise(t, P.at(1, 0.45)) });
    const on = rise(t, send, 1);
    arrow(c, L + 100, PHONES.y, 800, PHONES.y - 90, R - 100, PHONES.y, t, { a: on });
    plate(c, '500', 800, PHONES.y - 45 + Math.sin(t * 1.6) * 4, 40, rise(t, send + 0.4));
  }),

  // The two numbers change. Then your bank's promise goes over to the other bank, and is turned
  // away at the door; it tries again for as long as the shot waits.
  '4.2': shot((c, t, P) => {
    const down = rise(t, P.at(0, 0.3), 1);
    const up = rise(t, P.at(1, 0.3), 1);
    const tries = P.at(2, 0.05);
    const q = rise(t, P.at(3, 0.1));
    const sent = 1 - rise(t, tries - 0.4, 0.6);
    arrow(c, L + 100, PHONES.y, 800, PHONES.y - 90, R - 100, PHONES.y, t, { a: sent });
    plate(c, '500', 800, PHONES.y - 45 + Math.sin(t * 1.6) * 4, 40, sent);
    you(c, WAS - SENT * down);
    friend(c, FRIEND_WAS + SENT * up);
    change(c, '−500', L + 130, PHONES.y + 60, down);
    change(c, '+500', R - 130, PHONES.y + 60, up);
    stream(t, tries, 4.6, 4.2, (u) => {
      const x = lerp(L + 205, R - 205, u < 0.45 ? seg(u, 0, 0.45) ** 1.4 : 1 - 0.3 * (1 - (1 - seg(u, 0.45, 0.8)) ** 2));
      bankPromise(c, x, 168, 0, { text: '500', s: 0.8, a: env(u, 0.1) });
      txt(c, "your bank's promise", x, 222, 20, { a: env(u, 0.1), col: GREY });
      txt(c, 'not accepted', R - 205, 100, 24, { a: seg(u, 0.44, 0.5) * (1 - seg(u, 0.85, 0.97)) });
    });
    ask(c, 800, 400, 150, t, q);
  }),

  // The central bank comes in above, with a balance for each bank. 500 goes from one to the other.
  '4.3': shotWith((ctx) => {
    const name = labels(ctx.shot)[0];
    return (c, t, P) => {
      const old = 1 - rise(t, 0, 0.5);
      const pay = P.at(1, 0.34);
      const down = rise(t, pay, 1);
      const up = rise(t, P.at(1, 0.74), 1);
      you(c, WAS - SENT);
      friend(c, FRIEND_WAS + SENT);
      ask(c, 800, 400, 150, t, old);
      central(c, t, name, lerp(0.7, 0.5, down), lerp(0.4, 0.6, up), { bank: rise(t, P.at(0, 0.4), 0.9), accounts: rise(t, P.at(0, 0.1), 0.9) });
      // the 500 itself
      const u = seg(t, pay + 0.3, P.at(1, 0.74) + 0.3);
      if (u > 0 && u < 1) tile(c, lerp(BAL.l + 50, BAL.r - 50, u), MID - Math.sin(u * Math.PI) * 30, 30);
      arrow(c, BAL.l + 95, MID, 800, MID - 50, BAL.r - 95, MID, t, { a: rise(t, pay) });
      plate(c, '500', 800, MID + 24 + Math.sin(t * 1.6) * 3, 28, rise(t, pay));
      change(c, '−500', BAL.l, BAL.top - 20, down);
      change(c, '+500', BAL.r, BAL.top - 20, up);
    };
  }),

  // Your bank types, and nothing happens to its balance. The central bank makes some, and it is
  // there. Cash comes down out of the same place.
  '4.4': shot((c, t, P) => {
    const go = 1 - rise(t, P.at(1, 0) - 0.5);
    const types = P.at(1, 0);
    const makes = P.at(2, 0.25);
    const cash = P.at(3, 0);
    const made = rise(t, makes + 1, 1.2);
    const calm = 1 - rise(t, 0.2, 0.8);
    you(c, WAS - SENT, { phone: calm });
    friend(c, FRIEND_WAS + SENT, { phone: calm });
    central(c, t, 'CENTRAL BANK', lerp(0.5, 0.72, made), lerp(0.6, 0.82, made));
    arrow(c, BAL.l + 95, MID, 800, MID - 50, BAL.r - 95, MID, t, { a: go });
    txt(c, 'central-bank money', 800, 520, 28, { a: rise(t, P.at(0, 0.1)) * (1 - rise(t, cash - 0.3)) });
    // your bank's keys: pressed, and the number it typed comes apart
    fade(c, rise(t, types - 0.4), () => {
      for (let i = 0; i < 12; i++) {
        const [x, y] = [L - 78 + (i % 4) * 52, 410 + Math.floor(i / 4) * 46];
        const hit = t > types && Math.floor((t - types) / 0.22) % 12 === (i * 7) % 12 && (t - types) % 3.6 < 1.3;
        box(c, x - 21, y - 18 + (hit ? 3 : 0), 42, 36, { fill: hit ? WHITE : BG, lw: 2, r: 6 });
      }
      stream(t, types, 3.6, 3.4, (u) => {
        const s = '+500'.slice(0, Math.ceil(clamp(u / 0.3) * 4));
        box(c, L - 100, 302, 200, 62, { col: GREY, dash: [8, 8], off: t * 10 });
        txt(c, s, L, 333, 34, { weight: 650, a: 1 - seg(u, 0.5, 0.68) });
        txt(c, 'nothing happens', L, 333, 22, { col: GREY, a: seg(u, 0.66, 0.74) * (1 - seg(u, 0.94, 1)) });
      });
    });
    // the central bank makes it
    for (const [x, s] of [[BAL.l, 1], [BAL.r, -1]] as const) {
      const u = seg(t, makes, makes + 1.3);
      if (u > 0 && u < 1) tile(c, lerp(800, x + s * 30, u), lerp(190, BAL.top + 60, u * u), 34);
    }
    // and cash
    stream(t, cash, 1.1, 3.6, (u, k) => note(c, 800 + (noise(k) - 0.5) * 24 + Math.sin(u * 7 + k) * 8, lerp(262, 560, u), 50, { a: env(u, 0.12), turn: Math.sin(u * 6 + k * 2) * 0.25 }));
    txt(c, 'cash', 800, 592, 26, { a: rise(t, cash + 0.3) });
  }),

  // Payments both ways between many banks, all day. Out and in nearly cancel; what is left over
  // is small, and a bank keeps enough for that, and as much as the rules say.
  '4.5': shot((c, t, P) => {
    const sums = P.at(1, 0);
    const quiet = lerp(1, 0.4, rise(t, sums, 1));
    stream(t, 0.5, 0.075, 1.9, (u, k) => {
      const a = Math.floor(noise(k * 3 + 1) * 6);
      const b = (a + 1 + Math.floor(noise(k * 3 + 2) * 5)) % 6;
      const dip = 44 + Math.abs(CROWD[a] - CROWD[b]) * 0.09;
      tile(c, lerp(CROWD[a], CROWD[b], u), 222 + Math.sin(u * Math.PI) * dip, 11, env(u, 0.15) * quiet);
    });
    CROWD.forEach((x, i) => bank(c, x, 200, 150, { a: rise(t, 0.1 + i * 0.07) }));
    // one bank's day
    const base = 560;
    const [out, inn] = [176, 148];
    const grow = rise(t, sums + 0.2, 1.3);
    const left = rise(t, P.at(1, 0.65), 1);
    fade(c, rise(t, sums), () => {
      line(c, 330, base + 2, 900, base + 2, { col: GREY });
      hatch(c, 370, base - out * grow, 120, out * grow, t, lerp(1, 0.6, left));
      hatch(c, 520, base - inn * grow, 120, inn * grow, -t, lerp(1, 0.6, left));
      txt(c, 'paid out', 430, base + 26, 21, { col: GREY });
      txt(c, 'paid in', 580, base + 26, 21, { col: GREY });
    });
    fade(c, left, () => {
      line(c, 490, base - out, 860, base - out, { col: GREY, dash: [8, 8], off: t * 10, lw: 2 });
      line(c, 640, base - inn, 860, base - inn, { col: GREY, dash: [8, 8], off: t * 10, lw: 2 });
      box(c, 720, base - out, 120, out - inn, { fill: WHITE, lw: 0, r: 2 });
      txt(c, 'the difference', 780, base - inn + 26, 22);
    });
    const rules = rise(t, P.at(2, 0.1));
    const top = 400;
    balance(c, 1120, 0.52 + 0.06 * Math.sin(t * 1.3), "a bank's balance", { a: rise(t, P.at(1, 0.3)), top, h: 160 });
    line(c, 1010, top + 100, 1230, top + 100, { a: rules, dash: [12, 8], off: t * 12, lw: 3, col: GREY });
    txt(c, 'the rules: at least this', 1246, top + 100, 22, { a: rules, align: 'left' });
  }),

  // What banks have at the central bank, and what is in their customers' accounts: to scale.
  '4.6': shot((c, t, P) => {
    const [base, unit] = [555, 22];
    const a = rise(t, P.at(0, 0.1), 1.2);
    const b = rise(t, P.at(0, 0.5), 1.4);
    txt(c, 'American banks, 2026', 800, 84, 24, { a: rise(t, P.at(1, 0)), col: GREY });
    line(c, 400, base + 2, 1200, base + 2, { col: GREY, a: rise(t, 0.1) });
    box(c, 480, base - 3 * unit * a, 240, 3 * unit * a, { fill: WHITE, lw: 0, r: 2 });
    hatch(c, 880, base - 19 * unit * b, 240, 19 * unit * b, t);
    txt(c, 'at the central bank', 600, base + 28, 22, { a, col: GREY });
    txt(c, "in customers' accounts", 1000, base + 28, 22, { a: b, col: GREY });
    txt(c, 'about 3 trillion dollars', 600, base - 3 * unit - 30, 28, { a: rise(t, P.at(1, 0.3)), weight: 650 });
    plate(c, 'about 19 trillion', 1000, base - 10 * unit, 28, rise(t, P.at(1, 0.76)));
  }),

  // A normal day: a little in, a little out. The loans are far off, and come back a drop at a
  // time. Then everyone wants their money at once.
  '4.7': shot((c, t, P) => {
    const loans = rise(t, P.at(1, 0));
    const all = P.at(2, 0.3);
    const rush = rise(t, all, 1);
    bank(c, 700, 540, 250, { a: rise(t, 0.1), name: 'your bank' });
    balance(c, 700, 0.5 + 0.08 * Math.sin(t * 1.5), 'its balance at the central bank', { a: rise(t, 0.3), top: 215, h: 110 });
    // the people with money in it
    for (let i = 0; i < 12; i++) {
      const [x, y] = [110 + (i % 4) * 105 + (Math.floor(i / 4) % 2) * 40, 250 + Math.floor(i / 4) * 145];
      person(c, x + Math.sin(t * 9 + i * 2) * 2 * rush, y, 84, { a: rise(t, 0.1 + i * 0.04) });
      if (rush > 0) stream(t, all + noise(i) * 0.8, 1.3 + noise(i + 9) * 0.5, 1.1, (u) => ring(c, x, y - 46, 34 + 30 * u, { a: (1 - u) * 0.7 * rush, lw: 2 }));
    }
    // a normal day
    stream(t, 0.6, 1.3, 1.6, (u, k) => tile(c, k % 2 ? lerp(575, 515, u) : lerp(515, 575, u), 440 + (k % 2) * 34, 13, env(u) * (1 - rush)));
    // the loans, far off
    fade(c, loans, () => {
      for (const [i, [x, y, w]] of ([[1330, 260, 90], [1470, 350, 80], [1340, 460, 86]] as const).entries()) {
        house(c, x, y, w);
        line(c, x - w * 0.7, y - 22, 850, 470 - (2 - i) * 24, { col: DIM, dash: [6, 12], lw: 2 });
        stream(t, P.at(1, 0.1) + i * 2.6, 9, 14, (u) => tile(c, lerp(x - w * 0.7, 850, u), lerp(y - 22, 470 - (2 - i) * 24, u), 12, env(u, 0.05)));
      }
      txt(c, 'money lent out', 1400, 520, 22, { col: GREY });
    });
    txt(c, 'a home loan: 30 years', 1400, 130, 26, { a: rise(t, P.at(1, 0.55)) });
    about(c, 940, 170, {}, () => ask(c, 940, 170, 130, t, rise(t, all)));
  }),
};
