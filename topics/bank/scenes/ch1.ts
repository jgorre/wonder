import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { about, APP, arrow, ask, BALANCE, bank, BANK, BG, box, clamp, curve, cyc, env, fade, field, FIELD, GREY, labels, lerp, line, noise, note, person, phone, plate, press, ring, rise, shot, shotWith, stream, TAU, txt, type Ctx, WHITE, YOU } from '../parts';

/** The viewer's own guess (1.5), kept marked in the shots after it. */
let guess: number | null = null;

/** Where the field of all the money sits: small above the slider (1.4, 1.5), then large (1.6, 1.7). */
const SMALL = { y: 80, h: 180 };
const LARGE = { y: 130, h: 340 };

const guessMark = (c: Ctx, y: number, h: number, a: number) => {
  if (guess === null) return;
  const x = FIELD.x + (FIELD.w * guess) / 100;
  fade(c, a, () => {
    line(c, x, y - 18, x, y + h + 12, { dash: [8, 8] });
    txt(c, `your guess: ${Math.round(guess!)}%`, Math.min(1240, Math.max(400, x)), y - 38, 22, { col: GREY });
  });
};

/** Chapter 1: Your money isn't in the bank */
export const ch1: Record<string, Scene> = {
  // The paycheck lands in the app; the question hangs over it: where is it?
  '1.1': shot((c, t, P) => {
    const land = P.at(0, 0.45);
    const q = rise(t, P.at(2, 0.1), 0.8);
    for (const [i, [x, y]] of ([[300, 180], [270, 440], [1290, 180], [1320, 440]] as const).entries())
      fade(c, rise(t, P.at(2, 0.1) + i * 0.25, 0.8), () => {
        const s = x < 800 ? -1 : 1;
        curve(c, 800 + s * 120, 300, (800 + x) / 2, y < 300 ? 190 : 420, x - s * 50, y, { dash: [10, 12], off: t * 26, col: GREY });
        ask(c, x, y, 70, t + i * 1.3);
      });
    phone(c, 800, 320, 470, { amount: BALANCE * rise(t, land, 0.9), glow: rise(t, P.at(1, 0.2)) * (0.55 + 0.35 * Math.sin(t * 2)) * (1 - 0.4 * q) });
    const drop = rise(t, 0.4, land - 0.2);
    fade(c, rise(t, 0.3, 0.4) * (1 - rise(t, land - 0.05, 0.4)), () => {
      box(c, 715, lerp(-40, 270, drop) - 30, 170, 60, { fill: WHITE, r: 8 });
      txt(c, 'paycheck', 800, lerp(-40, 270, drop), 26, { col: BG, weight: 650 });
    });
  }),

  // A vault and a pile of cash with your name on it: both come apart. What is left is a promise.
  '1.2': shot((c, t, P) => {
    const gone = rise(t, P.at(0, 0.55), 1);
    fade(c, rise(t, 0.2) * (1 - gone * 0.8), () => {
      box(c, 250, 130, 380, 380, { r: 14, lw: 3 });
      ring(c, 440, 320, 140, { lw: 3 });
      for (let i = 0; i < 3; i++) {
        const a = t * 0.5 + (i * TAU) / 6;
        line(c, 440 - Math.cos(a) * 80, 320 - Math.sin(a) * 80, 440 + Math.cos(a) * 80, 320 + Math.sin(a) * 80, { lw: 3 });
      }
    });
    line(c, 230, 530, lerp(230, 650, gone), lerp(530, 110, gone), { lw: 5, a: gone > 0 ? 1 : 0 });
    // the pile, note by note, lifting away
    const from = P.at(1, 0.55);
    for (let i = 0; i < 24; i++) {
      const u = rise(t, from + (23 - i) * 0.05, 1.3);
      note(c, 1085 + (i % 3) * 78 + (noise(i) - 0.5) * 120 * u, 500 - Math.floor(i / 3) * 30 - 170 * u, 74, { a: rise(t, P.at(1, 0) - 0.2, 0.5) * (1 - u), turn: (noise(i + 9) - 0.5) * 2 * u });
    }
    fade(c, rise(t, P.at(1, 0.3)) * (1 - rise(t, from + 0.3)), () => {
      box(c, 1083, 215, 160, 46, { fill: WHITE });
      txt(c, 'your name', 1163, 238, 24, { col: BG, weight: 650 });
    });
    stream(t, from + 1.4, 0.8, 4.5, (u, k) => note(c, 1060 + noise(k) * 210, 510 - 300 * u, 50, { a: env(u, 0.4) * 0.22, turn: (noise(k + 4) - 0.5) * 3 * u }));
    // what is left
    const left = rise(t, P.at(2, 0.1), 1);
    about(c, 1163, 400, { s: 1 + 0.02 * Math.sin(t * 1.5), dy: Math.sin(t * 0.9) * 7 }, () =>
      fade(c, left, () => {
        box(c, 1003, 330, 320, 140, { dash: [12, 12], off: t * 18, fill: BG, r: 10 });
        txt(c, 'a promise', 1163, 400, 40);
      }),
    );
  }),

  // The central picture is born: the number in your app is a promise, from the bank to you.
  '1.3': shot((c, t, P) => {
    const tie = rise(t, P.at(0, 0.3), 0.9);
    const asks = P.at(0, 0.72);
    const owes = rise(t, P.at(1, 0.3), 0.9);
    const [x0, y0, qx, qy, x1, y1] = [560, 330, 800, 190, 1035, 290];
    bank(c, BANK.x, BANK.base, BANK.w, { a: rise(t, 0.2), name: 'your bank' });
    phone(c, APP.x, APP.y, APP.h, { a: rise(t, 0.1), glow: 0.5 + 0.35 * Math.sin(t * 2) });
    person(c, YOU.x, YOU.base + Math.sin(t * 1.1) * 2, YOU.s, { a: rise(t, 0.3) });
    txt(c, 'you', YOU.x, YOU.base + 28, 22, { col: GREY, a: rise(t, 0.3) });
    fade(c, tie, () => {
      arrow(c, x0, y0, qx, qy, x1, y1, t);
      plate(c, 'a promise', 800, 190, 34);
    });
    // whenever you ask: you call, and it pays
    stream(t, asks, 3.4, 3.2, (u) => {
      const go = clamp(u / 0.45);
      const back = clamp((u - 0.5) / 0.5);
      if (u < 0.45) ring(c, lerp(1035, 560, go), 470, 12, { a: env(go), lw: 3 });
      if (back > 0) note(c, lerp(560, 1035, back), 470, 70, { a: env(back) });
    });
    fade(c, owes, () => {
      box(c, BANK.x - 120, 410, 240, 92, { fill: WHITE, lw: 0, r: 6 });
      box(c, BANK.x - 129, 401, 258, 110, { a: 0.45 + 0.3 * Math.sin(t * 2), r: 12 });
      txt(c, 'owes you', BANK.x, 436, 23, { col: BG, weight: 600 });
      txt(c, '2,000', BANK.x, 473, 34, { col: BG, weight: 700 });
    });
  }),

  // From one promise to all of them, and the pile of cash that must surely stand behind. Then: let's check.
  '1.4': shot((c, t, P) => {
    const out = rise(t, 0.2, 1.8);
    const doubt = rise(t, P.at(1, 0), 0.8);
    const all = rise(t, P.at(2, 0.02), 1.4);
    const ask1 = rise(t, P.at(2, 0.6), 0.8);
    fade(c, 1 - all, () => {
      // the pile, as everyone pictures it
      const from = P.at(0, 0.3);
      const dim = lerp(0.85, 0.28, doubt);
      for (let row = 0; row < 9; row++)
        for (let k = 0; k < 11 - row; k++) {
          const i = row * 11 + k;
          const u = rise(t, from + row * 0.2 + noise(i) * 0.25, 0.6);
          note(c, 800 + (k - (10 - row) / 2) * 84, 372 - row * 34 - 40 * (1 - u) + Math.sin(t * 1.4 + k * 0.6 + row) * 2, 78, { a: u * dim });
        }
      ask(c, 800, 235, 190, t, doubt);
      // every promise there is, in front of it
      about(c, 800, 490, { s: lerp(3.2, 1, out) }, () => {
        for (let i = 0; i < 27; i++) {
          const [col, row] = [(i % 9) - 4, Math.floor(i / 9) - 1];
          const mine = col === 0 && row === 0;
          const [x, y] = [800 + col * 134, 490 + row * 56];
          fade(c, mine ? 1 : out * (0.62 + 0.25 * Math.sin(t * 1.5 + col * 0.8 + row)), () => {
            box(c, x - 60, y - 21, 120, 42, { dash: [7, 7], off: t * 12, fill: BG, r: 6, lw: 2 });
            txt(c, 'a promise', x, y, 18);
          });
        }
      });
    });
    // all the money in the country, counted: cash and accounts together
    fade(c, all, () => {
      field(c, SMALL.y, SMALL.h, (i, j) => 0.42 + 0.16 * Math.sin(i * 0.23 + j * 0.9 - t * 1.4));
      txt(c, 'all the money in a country', 800, 310, 26, { col: GREY });
    });
    fade(c, ask1, () => {
      note(c, 730, 440, 130, { turn: Math.sin(t * 1.1) * 0.06 });
      ask(c, 880, 440, 110, t);
    });
  }),

  // Touch moment: guess the share of cash on a plain, even scale.
  '1.5': shotWith((ctx) => {
      const touch = ctx.shot.touch;
      if (touch?.kind !== 'guess-reveal') throw new Error('1.5 is the guess');
      const [lo, hi] = labels(ctx.shot);
      let pos = 0.5;
      let shown = false;
      let touched = false;
      guess = null;
      const handle = guessReveal(ctx, {
        x: FIELD.x,
        y: 290,
        w: FIELD.w,
        rows: { slider: 165, button: 260 },
        min: touch.min,
        max: touch.max,
        scale: 'linear',
        answer: touch.answer,
        answerText: touch.answerText,
        format: (n) => `${Math.round(n)}%`,
        strings: { prompt: '' },
        ticks: [
          { value: touch.min, label: lo },
          { value: touch.max, label: hi },
        ],
        onGuess: (n) => {
          touched = true;
          pos = n / 100;
          ctx.repaint();
        },
        onReveal: (n) => {
          guess = n;
          shown = true;
          ctx.repaint();
        },
      });
      ctx.touch(handle);
      return (c, t) => {
        const sweep = cyc(t, 5) * 1.5 - 0.25;
        field(c, SMALL.y, SMALL.h, (i, j) => {
          const on = shown ? i < touch.answer : touched && i < pos * 100;
          return on ? 1 : 0.28 + 0.06 * Math.sin(i * 0.23 + j * 0.9 - t * 1.4) + 0.3 * Math.exp(-(((i / 100 - sweep) * 14) ** 2));
        });
      };
    }),

  // The reveal: a sliver of cash against everything else, with the guess still marked.
  '1.6': shot((c, t, P) => {
    const grow = rise(t, 0.2, 1);
    const [y, h] = [lerp(SMALL.y, LARGE.y, grow), lerp(SMALL.h, LARGE.h, grow)];
    const lit = rise(t, P.at(0, 0.3));
    const rest = rise(t, P.at(1, 0.05), 1);
    field(c, y, h, (i, j) => (i < 3 ? lerp(0.4, 1, lit) : 0.26 + rest * 0.14 + (0.06 + rest * 0.14) * Math.sin(i * 0.19 + j * 1.1 - t * 1.6)));
    txt(c, '≈ 3%', 282, 270, 62, { a: lit, align: 'right', weight: 650 });
    txt(c, 'cash you can hold', 282, 322, 23, { a: lit, align: 'right', col: GREY });
    fade(c, lit, () => note(c, 235, 390, 84, { turn: Math.sin(t * 1.3) * 0.08 }));
    guessMark(c, y, h, grow);
    plate(c, 'numbers in bank accounts', 815, 300, 34, rest);
  }),

  // The sliver was printed. The rest: where did it come from?
  '1.7': shot((c, t, P) => {
    const dark = rise(t, P.at(1, 0), 1.2);
    field(c, LARGE.y, LARGE.h, (i, j) => (i < 3 ? 1 : lerp(0.4 + 0.2 * Math.sin(i * 0.19 + j * 1.1 - t * 1.6), 0.07 + 0.3 * Math.max(0, Math.sin(noise(i * 9 + j) * TAU + t * 0.9)) ** 6, dark)));
    // the press, printing the sliver
    fade(c, rise(t, 0.3), () => {
      press(c, 210, 210, t);
      txt(c, 'printed', 210, 145, 23, { col: GREY });
    });
    stream(t, 0.8, 1.1, 2, (u) => note(c, lerp(210, 315, Math.max(0, u * 1.6 - 0.6)), lerp(262, 400, Math.min(1, u * 1.5)), 46, { a: env(u) }));
    fade(c, dark, () => {
      box(c, 336, LARGE.y - 4, 968, LARGE.h + 8, { dash: [14, 12], off: t * 20, col: GREY });
      ring(c, 815, 300, 105, { fill: BG, lw: 0 });
      ask(c, 815, 300, 170, t);
    });
  }),
};

