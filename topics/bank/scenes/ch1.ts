import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { about, ask, BALANCE, BG, box, curve, cyc, env, fade, field, FIELD, GREY, labels, ledger, lerp, line, noise, note, phone, plate, ring, rise, shot, shotWith, stream, TAU, tile, txt, WHITE, type Ctx } from '../parts';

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

  // The central picture is born: the ledger, its two sides, and your balance on the side of what it owes.
  '1.3': shot((c, t, P) => {
    const own = rise(t, P.at(0, 0.35), 1);
    const owe = rise(t, P.at(0, 0.7), 1);
    const you = rise(t, P.at(1, 0.15), 1.1);
    const tell = rise(t, P.at(2, 0.05), 0.8);
    const cx = 620;
    const at = ledger(c, t, {
      cx,
      col: 290,
      a: rise(t, 0.3),
      heads: [own, owe],
      own: [110, 90, 110, 70].map((h) => ({ h: h * own, a: own })),
      owe: [100, 90, 90].map((h) => ({ h: h * owe, a: owe })),
    });
    const top = at.owe[2].y;
    const y = lerp(60, top - 97, you);
    fade(c, rise(t, P.at(1, 0)), () => {
      box(c, at.owe[0].x, y, 290, 94, { fill: WHITE });
      txt(c, 'your money', cx + 165, y + 32, 24, { col: BG, weight: 600 });
      txt(c, '2,000', cx + 165, y + 64, 28, { col: BG, weight: 700 });
    });
    fade(c, tell, () => {
      phone(c, 1270, 330, 380, { glow: 0.5 + 0.3 * Math.sin(t * 2) });
      curve(c, 940, y + 47, 1050, y + 20, 1150, 315, { dash: [8, 10], col: GREY, off: t * 20 });
      plate(c, 'a promise', 1050, 190);
    });
    stream(t, P.at(2, 0.25), 1.5, 2.2, (u) => {
      const v = 1 - u;
      tile(c, v * v * 940 + 2 * v * u * 1050 + u * u * 1150, v * v * (y + 47) + 2 * v * u * (y + 20) + u * u * 315, 16, env(u));
    });
  }),

  // From one balance out to all the money there is.
  '1.4': shot((c, t, P) => {
    const out = rise(t, P.at(0, 0.1), P.at(0, 0.85) - P.at(0, 0.1));
    const s = 15 ** (1 - out);
    const [fx, fy] = [FIELD.x + 465, SMALL.y + 90];
    const [x, y] = [lerp(800, fx, out), lerp(320, fy, out)];
    const ask1 = rise(t, P.at(1, 0.1), 0.8);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.translate(-fx, -fy);
    field(c, SMALL.y, SMALL.h, (i, j) => (i === 46 && j === 4 ? 1 : 0.42 + 0.16 * Math.sin(i * 0.23 + j * 0.9 - t * 1.4)));
    // money changing hands, all the time
    stream(t, P.at(0, 0.5), 0.16, 1.5, (u, k) => {
      const [x0, y0, x1, y1] = [noise(k) * 980, noise(k + 40) * 170, noise(k + 80) * 980, noise(k + 120) * 170].map((v, i) => v + (i % 2 ? SMALL.y + 5 : FIELD.x + 10));
      tile(c, lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(u * Math.PI) * 40, 7, env(u));
    });
    c.restore();
    txt(c, '2,000', 800, 320, 34, { a: 1 - rise(t, P.at(0, 0.1), 0.5), col: BG, weight: 700 });
    txt(c, 'all the money in a whole country', 800, 310, 26, { a: rise(t, P.at(0, 0.85)), col: GREY });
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
    plate(c, "numbers in banks' ledgers", 815, 300, 34, rest);
  }),

  // The sliver was printed. The rest: where did it come from?
  '1.7': shot((c, t, P) => {
    const dark = rise(t, P.at(1, 0), 1.2);
    field(c, LARGE.y, LARGE.h, (i, j) => (i < 3 ? 1 : lerp(0.4 + 0.2 * Math.sin(i * 0.19 + j * 1.1 - t * 1.6), 0.07 + 0.3 * Math.max(0, Math.sin(noise(i * 9 + j) * TAU + t * 0.9)) ** 6, dark)));
    // the press, printing the sliver
    fade(c, rise(t, 0.3), () => {
      box(c, 150, 170, 120, 80, { r: 8 });
      for (const x of [185, 235]) {
        ring(c, x, 210, 18);
        line(c, x, 210, x + Math.cos(t * 2) * 18, 210 + Math.sin(t * 2) * 18);
      }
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

