import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { about, air, along, ask, BALANCE, bank, bundle, CASH, clamp, cyc, ease, EMER, env, fade, field, FIELD, glow, JADE, labels, lerp, LIE, MINT, noise, note, num, PALE, person, phone, pool, press, promise, rgba, rise, rr, seal, seg, shot, shotWith, stream, TAU, thread, txt, vault, type Ctx, type Quad } from '../art';

/** The viewer's own guess (1.5), kept marked in the shots after it. */
let guess: number | null = null;

/** Where the field of all the money sits: small above the slider (1.4, 1.5), then large (1.6, 1.7). */
const SMALL = { y: 118, h: 168 };
const LARGE = { y: 124, h: 356 };
/** How many of the hundred slats are cash. */
const CASH_SLATS = 3;
const PITCH = FIELD.w / FIELD.n;

/** A point on a curve that bends through a control point, and which way it is heading there. */
const heading = ([, , qx, qy, x1, y1]: Quad) => Math.atan2(y1 - qy, x1 - qx);

/** The paycheck: a slip of light on its way into the account. */
function paycheck(c: Ctx, x: number, y: number, a: number, s = 1) {
  fade(c, a, () =>
    about(c, x, y, { s }, () => {
      glow(c, x, y, 150, MINT, 0.3, 60);
      rr(c, x - 104, y - 35, 208, 70, 9);
      c.fillStyle = rgba('#0b2519', 0.94);
      c.fill();
      c.strokeStyle = rgba(PALE, 0.95);
      c.lineWidth = 1.6;
      c.stroke();
      c.save();
      c.setLineDash([0.1, 6]);
      rr(c, x - 96, y - 27, 192, 54, 5);
      c.strokeStyle = rgba(MINT, 0.6);
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
      txt(c, 'paycheck', x, y - 1, 31, { italic: true });
    }),
  );
}

/** The field's name, above it. */
const fieldName = (c: Ctx, a: number) => txt(c, 'all the money in a country', 800, SMALL.y - 36, 28, { italic: true, col: MINT, a: a * 0.95 });

/** An untouched slat, breathing: a slow swell runs through the field for as long as it is there. */
const swell = (i: number) => 0.4 + 0.13 * Math.sin(i * 0.21 - air() * 1.3) + 0.07 * Math.sin(i * 0.07 + air() * 0.8);

/**
 * Everything that is not cash: numbers in bank accounts. A ledger's worth of balances, each one
 * ticking over now and then. `dark` puts them out, all but a stray glimmer (1.7).
 */
function accounts(c: Ctx, y: number, h: number, t: number, a: number, dark = 0) {
  if (a <= 0.004) return;
  const x0 = FIELD.x + CASH_SLATS * PITCH + 6;
  const [cols, rows] = [8, 7];
  const [cw, rh] = [(FIELD.x + FIELD.w - x0) / cols, h / rows];
  // the ledger's rules
  c.save();
  c.globalAlpha *= clamp(a) * lerp(0.16, 0.05, dark);
  c.strokeStyle = MINT;
  c.lineWidth = 1;
  c.beginPath();
  for (let j = 1; j < rows; j++) {
    c.moveTo(x0 + 10, y + j * rh);
    c.lineTo(x0 + (FIELD.x + FIELD.w - x0) * clamp(a * 1.6), y + j * rh);
  }
  c.stroke();
  c.restore();
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const n = j * cols + i;
      // (they arrive from the cash outwards, and each has its own moment to tick over)
      const here = clamp(a * 2.4 - (i / cols) * 1.1 - noise(n * 5 + 1) * 0.3);
      if (here <= 0.004) continue;
      const every = 2.6 + noise(n * 5 + 3) * 5;
      const beat = (t + noise(n * 5 + 4) * every) / every;
      const flash = Math.exp(-(beat % 1) * every * 1.6);
      const value = Math.floor(10 ** (1.6 + noise(n * 5 + 5) * 3.3)) + Math.floor(beat) * (3 + Math.floor(noise(n * 5 + 6) * 40));
      const lit = 0.5 + 0.18 * Math.sin(i * 0.9 + j * 1.7 - t * 0.9) + 0.5 * flash;
      const ember = 0.05 + 0.4 * Math.max(0, Math.sin(noise(n * 9) * TAU + t * 0.8)) ** 8;
      txt(c, num(value), x0 + (i + 1) * cw - 26, y + (j + 0.5) * rh + 1, 27, { a: here * lerp(lit, ember, dark), align: 'right', col: flash > 0.4 && dark < 0.5 ? PALE : MINT });
    }
}

/** Where the viewer's guess fell, kept on the field. */
const guessMark = (c: Ctx, y: number, h: number, a: number) => {
  if (guess === null) return;
  const x = FIELD.x + (FIELD.w * guess) / 100;
  fade(c, a, () => {
    c.save();
    c.setLineDash([2, 7]);
    c.strokeStyle = rgba(PALE, 0.8);
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(x, y - 16);
    c.lineTo(x, y + h + 12);
    c.stroke();
    c.restore();
    txt(c, `your guess: ${Math.round(guess!)}%`, Math.min(1260, Math.max(420, x)), y - 36, 26, { italic: true, col: PALE });
  });
};

/** Where the bank, your phone and you stand (1.3). */
const BANK = { x: 330, base: 540, w: 410 };
const APP = { x: 1170, y: 318, h: 470 };
const YOU = { x: 1425, base: 540, s: 150 };

/** Chapter 1: Your money isn't in the bank */
export const ch1: Record<string, Scene> = {
  // The paycheck lands in the app; the question hangs over it: where is it?
  '1.1': shot((c, t, P) => {
    const land = P.at(0, 0.45);
    const seen = rise(t, P.at(1, 0.15), 0.9);
    const asks = P.at(2, 0.08);
    const q = rise(t, asks, 1.6);
    const [nx, ny] = [800, 300];
    about(c, 800, 330, { s: lerp(1.08, 1, q) }, () => {
      // where is it? The number reaches out into the dark, and finds only questions
      for (const [i, [x, y]] of ([[292, 168], [258, 452], [1308, 168], [1342, 452]] as const).entries()) {
        const s = x < 800 ? -1 : 1;
        const from = asks + 0.15 + i * 0.28;
        thread(c, [800 + s * 124, ny, (800 + x) / 2, y < 300 ? 150 : 462, x - s * 66, y], t + i * 0.8, { p: rise(t, from, 1.2), col: JADE, a: 0.9, beads: 2, every: 3.4 });
        ask(c, x, y, 80, t + i * 1.3, rise(t, from + 0.8, 0.9));
      }
      // (the number is faint while it counts and sets bright once it has landed, so the turning digits never flicker)
      phone(c, 800, 322, 478, t, { amount: BALANCE * rise(t, land, 0.9), ink: lerp(0.36, 1, rise(t, land + 0.8, 0.6)), lit: lerp(0.4, 1, rise(t, land - 0.15, 0.9)) * (1 - 0.22 * q), halo: seen * (0.55 + 0.45 * Math.sin(t * 1.8)) });
      // it lands: rings run out from the number, and the light it brought scatters
      // (two rings, well apart and soft: a passing ring must not read as a flicker)
      for (let k = 0; k < 2; k++) {
        const u = seg(t, land + k * 0.6, land + k * 0.6 + 2.2, ease.out);
        if (u > 0 && u < 1) seal(c, nx, ny, lerp(70, 380, u), 'wreath', { turn: k * 0.7 + u * 0.6, a: 0.42 * env(u, 0.12) * (1 - u), col: MINT });
      }
      const burst = seg(t, land, land + 1.1, ease.out);
      if (burst > 0 && burst < 1)
        for (let i = 0; i < 22; i++) {
          const th = noise(i * 3) * TAU;
          const far = 40 + noise(i * 3 + 1) * 190;
          glow(c, nx + Math.cos(th) * far * burst, ny + Math.sin(th) * far * burst * 0.8, 4 + noise(i * 3 + 2) * 5, PALE, 0.8 * (1 - burst) ** 1.4);
        }
      // the paycheck, on its way down
      const fall = seg(t, 0.3, land + 0.05, ease.io);
      const taken = seg(t, land - 0.12, land + 0.3, ease.io);
      const py = lerp(-60, ny - 6, fall);
      for (let i = 0; i < 7; i++) glow(c, 800 + (noise(i * 11) - 0.5) * 150, py - 40 - i * 34 - noise(i * 11 + 1) * 30, 4 + noise(i * 11 + 2) * 5, MINT, 0.5 * (1 - i / 7) * (1 - taken) * clamp(fall * 3));
      paycheck(c, 800, py, clamp(fall * 6) * (1 - taken), lerp(1, 0.45, taken));
    });
  }),

  // A vault, and a pile of cash with your name on it: both come apart. What is left is a promise.
  '1.2': shot((c, t, P) => {
    const breaks = P.at(0, 0.62);
    vault(c, 800, 318, 200, t, { a: rise(t, 0.05, 0.5), gone: seg(t, breaks, breaks + 1.9) });
    // (what a vault leaves behind: a ring, widening, now and then)
    stream(t, breaks + 1.5, 4.6, 9, (u) => {
      c.beginPath();
      c.arc(800, 318, 200 * (1 + u * 1.5), 0, TAU);
      c.strokeStyle = rgba(JADE, 0.12 * env(u, 0.3));
      c.lineWidth = 1.2;
      c.stroke();
    });

    // the pile: six bundles, used up from the top, note by note
    const arrive = rise(t, P.at(1, 0) - 0.15, 0.7);
    const lifts = P.at(1, 0.42);
    const [w, full, gap] = [224, 14, 242];
    const thick = full * w * 0.016;
    const stack: [x: number, y: number][] = [[800, 440 - thick * 2], [800 - gap / 2, 440 - thick], [800 + gap / 2, 440 - thick], [800 - gap, 440], [800, 440], [800 + gap, 440]];
    const starts = (b: number) => lifts + [0, 0.28, 0.42, 0.68, 0.84, 1.0][b];
    const left = (b: number) => full * (1 - rise(t, starts(b), 1.0));
    glow(c, 800, 440, 520, CASH, 0.1 * arrive * clamp(left(4) / full + 0.2), 130);
    for (const b of [3, 4, 5, 1, 2, 0]) {
      const [x, y] = stack[b];
      bundle(c, x, y + (full - left(b)) * w * 0.016 + (1 - arrive) * 26, w, (left(b) * 0.016) / 0.014, { a: arrive });
    }
    // its tag
    const tagged = rise(t, P.at(1, 0.3), 0.6);
    const dropped = rise(t, lifts + 0.9, 0.9);
    fade(c, tagged * (1 - dropped), () =>
      about(c, 962, 560, { turn: -0.05 + 0.025 * Math.sin(t * 1.4) + dropped * 0.5, dx: 60, dy: 24 + dropped * 46 }, () => {
        c.strokeStyle = rgba(CASH, 0.7);
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(877, 560);
        c.quadraticCurveTo(840, 548, 812, 506);
        c.stroke();
        c.beginPath();
        c.moveTo(866, 560);
        c.lineTo(886, 534);
        c.lineTo(1058, 534);
        c.lineTo(1058, 586);
        c.lineTo(886, 586);
        c.closePath();
        c.fillStyle = '#122c1c';
        c.fill();
        c.strokeStyle = rgba(CASH, 0.95);
        c.lineWidth = 1.5;
        c.stroke();
        c.beginPath();
        c.arc(884, 560, 4, 0, TAU);
        c.stroke();
        txt(c, 'your name', 974, 559, 28, { italic: true, col: CASH });
      }),
    );
    // the notes, lifting away and thinning to nothing
    for (let b = 0; b < 6; b++)
      for (let j = 0; j < 4; j++) {
        const n = b * 4 + j;
        const u = seg(t, starts(b) + j * 0.22, starts(b) + j * 0.22 + 1.7);
        if (u <= 0 || u >= 1) continue;
        const [bx, by] = stack[b];
        const up = ease.io(u);
        const x = bx + (bx - 800) * 0.5 * up + (noise(n * 7) - 0.5) * 420 * up + Math.sin(u * 6 + n) * 26 * up;
        const y = by + (j * thick) / 4 - (330 + noise(n * 7 + 1) * 160) * up ** 1.3;
        const loose = clamp(u * 3.5);
        note(c, x, y, w, { a: (1 - u) ** 1.5, turn: (noise(n * 7 + 2) - 0.5) * 1.6 * up, skew: LIE.skew * (1 - loose), flip: lerp(LIE.flip, 0.25 + 0.75 * Math.abs(Math.cos(u * 5 + n)), loose) });
        for (let k = 0; k < 3; k++) glow(c, x + (noise(n * 7 + k + 3) - 0.5) * 150, y + 30 + noise(n * 7 + k + 6) * 90 * u, 4 + k * 2, CASH, 0.5 * env(u, 0.3));
      }
    // (what a pile of cash leaves behind: a little gold dust, still rising)
    stream(t, lifts + 1.8, 0.55, 6, (u, k) => glow(c, 600 + noise(k * 3) * 400, 520 - 380 * u + Math.sin(u * 5 + k) * 14, 3.5 + noise(k * 3 + 1) * 3, CASH, env(u, 0.3) * 0.3));

    // what is left
    const there = rise(t, P.at(2, 0.1), 1.1);
    const dy = Math.sin(t * 0.9) * 8;
    pool(c, 800, 330 + dy, 360, 0.7 * there, 190);
    glow(c, 800, 330 + dy, 330, MINT, 0.13 * there, 170);
    promise(c, 800, 330 + dy, { a: there, s: 1.2 + 0.012 * Math.sin(t * 1.5), sign: rise(t, P.at(2, 0.1) + 0.55, 1.5) });
  }),

  // The central picture is born: the number in your app is a promise, from the bank to you.
  '1.3': shot((c, t, P) => {
    const tie = rise(t, P.at(0, 0.28), 1.3);
    const asks = P.at(0, 0.72);
    const owes = rise(t, P.at(1, 0.3), 0.9);
    const edge = APP.x - APP.h * 0.25;
    bank(c, BANK.x, BANK.base, BANK.w, t, { a: rise(t, 0.2), name: 'your bank' });
    phone(c, APP.x, APP.y, APP.h, t, { a: rise(t, 0.1), halo: 0.5 + 0.4 * Math.sin(t * 1.8) });
    person(c, YOU.x, YOU.base + Math.sin(t * 1.1) * 2, YOU.s, { a: rise(t, 0.3), name: 'you' });
    // the promise: one thread, from the bank to the number
    const arc: Quad = [BANK.x + BANK.w * 0.52, 312, 800, 118, edge - 10, 292];
    thread(c, arc, t, { p: tie, lw: 1.8, beads: 3, every: 2.8 });
    fade(c, rise(t, P.at(0, 0.28) + 1.1, 0.4), () => {
      const turn = heading(arc);
      c.strokeStyle = rgba(MINT, 0.9);
      c.lineWidth = 1.8;
      c.beginPath();
      for (const d of [-0.45, 0.45]) {
        c.moveTo(arc[4], arc[5]);
        c.lineTo(arc[4] - Math.cos(turn + d) * 19, arc[5] - Math.sin(turn + d) * 19);
      }
      c.stroke();
    });
    const [ax, ay] = along(arc, 0.5);
    promise(c, ax, ay - 64 + Math.sin(t * 0.9) * 4, { a: rise(t, P.at(0, 0.28) + 0.5, 0.8), s: 0.66, kept: true });
    // whenever you ask: you call, and it pays
    const low: Quad = [edge - 14, 468, 800, 500, BANK.x + BANK.w * 0.54, 468];
    stream(t, asks, 3.6, 3.4, (u) => {
      const go = ease.io(clamp(u / 0.42));
      const back = ease.io(clamp((u - 0.5) / 0.5));
      if (u < 0.42) {
        const [x, y] = along(low, go);
        const a = env(u / 0.42, 0.2);
        for (let k = 0; k < 5; k++) {
          const [tx, ty] = along(low, Math.max(0, go - k * 0.035));
          glow(c, tx, ty, 12 - k * 1.6, MINT, a * (1 - k / 5) * 0.8);
        }
        c.beginPath();
        c.arc(x, y, 11, 0, TAU);
        c.strokeStyle = rgba(PALE, a);
        c.lineWidth = 1.8;
        c.stroke();
      }
      if (back > 0) {
        const [x, y] = along(low, 1 - back);
        const a = env(clamp((u - 0.5) / 0.5), 0.16);
        glow(c, x, y, 70, CASH, 0.22 * a, 40);
        note(c, x, y + Math.sin(back * 9) * 3, 84, { a, turn: Math.sin(back * 7) * 0.05 });
      }
    });
    // to the bank, it is something it owes
    fade(c, owes, () => {
      const [x, y] = [BANK.x, BANK.base - BANK.w * 0.25];
      const beat = 0.5 + 0.5 * Math.sin(t * 1.8);
      glow(c, x, y, 230, MINT, 0.16 + 0.1 * beat, 110);
      rr(c, x - 128, y - 54, 256, 108, 10);
      c.fillStyle = rgba('#05130c', 0.93);
      c.fill();
      c.strokeStyle = rgba(PALE, 0.75 + 0.25 * beat);
      c.lineWidth = 1.6;
      c.stroke();
      c.save();
      c.setLineDash([0.1, 6]);
      rr(c, x - 119, y - 45, 238, 90, 6);
      c.strokeStyle = rgba(MINT, 0.55);
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
      txt(c, 'owes you', x, y - 24, 16, { caps: true, col: JADE });
      txt(c, num(BALANCE), x, y + 14, 46, { weight: 500 });
    });
  }, { seal: [800, 300, 500] }),

  // From one promise to all of them, and the pile of cash that must surely stand behind. Then: let's check.
  '1.4': shot((c, t, P) => {
    const out = rise(t, 0.25, 3.2);
    const piles = P.at(0, 0.3);
    const doubt = rise(t, P.at(1, 0), 0.8);
    const gathers = P.at(2, 0.02);
    const all = rise(t, gathers, 1.8);
    const scene = 1 - rise(t, gathers, 1.1);
    const HOR = 236;
    // the camera lifts and draws back: one promise, then a whole country of them, away to the horizon
    const lift = lerp(24, 300, out);
    const back = lerp(-0.56, 0, out);
    const B = 0.57;
    fade(c, scene, () => {
      // the pile, as everyone pictures it: out there somewhere, behind them all
      const dim = lerp(0.9, 0.3, doubt);
      const dawn = rise(t, piles, 2.4) * dim;
      glow(c, 800, HOR - 70, 640, CASH, 0.24 * dawn, 230);
      for (let row = 0; row < 8; row++)
        for (let k = 0; k < 11 - row; k++) {
          const i = row * 14 + k;
          const u = rise(t, piles + row * 0.24 + noise(i) * 0.3, 0.7);
          if (u <= 0) continue;
          note(c, 800 + (k - (10 - row) / 2) * 74, HOR - 8 - row * 23 - 46 * (1 - u), 72, { a: u * dim * (0.8 + 0.2 * Math.sin(t * 1.3 + k * 0.7 + row)) });
        }
      glow(c, 800, HOR + 14, 760, EMER, 0.34 * out, 46);
      ask(c, 800, HOR - 96, 190, t, doubt, { halo: 0.6 });
      // every promise there is, in front of it
      const others = seg(out, 0.12, 0.6);
      const DEEP = 0.3;
      for (let j = 22; j >= 0; j--) {
        const Z = 1 + j * 0.5 + back;
        if (Z < 0.3) continue;
        const s = 1 / Z;
        const y = HOR + lift * s;
        // (each lies flat on the ground: seen from above when it is near, edge-on far away)
        const lie = lerp(1, (lift * (1 / Z - 1 / (Z + DEEP))) / (124 * B * s), out);
        const reach = Math.min(48, Math.ceil(900 / (360 * B * s)));
        // (a row shows once the camera is high enough to see it clear of the row in front)
        const clear = clamp(((lift * (1 / Z - 1 / (Z + 0.5))) / (124 * B * s * lie)) * 1.5 - 0.5);
        const haze = clamp(1.25 - Z * 0.1) * clear;
        for (let i = -reach; i <= reach; i++) {
          const mine = i === 0 && j === 0;
          const a = mine ? 1 : others * haze * (0.62 + 0.3 * Math.sin(t * 1.4 + i * 0.9 + j * 1.3));
          if (mine) glow(c, 800, y, 300 * s * B, MINT, 0.16, 150 * s * B * lie);
          promise(c, 800 + i * 360 * B * s, y, { a, s: s * B, lie, kept: true, words: s * B * lie > 0.07 ? 1 : 0 });
        }
      }
    });
    // all the money in the country, counted: every promise and every note, gathered into one field
    for (let i = 0; i < 150; i++) {
      const from = gathers + noise(i * 4) * 0.8;
      const u = seg(t, from, from + 1.15, ease.io);
      if (u <= 0 || u >= 1) continue;
      const cash = i % 3 === 0;
      const [x0, y0] = cash ? [800 + (noise(i * 4 + 1) - 0.5) * 700, HOR - 20 - noise(i * 4 + 2) * 160] : [100 + noise(i * 4 + 1) * 1400, HOR + 40 + noise(i * 4 + 2) * 300];
      const [x1, y1] = [FIELD.x + noise(i * 4 + 3) * FIELD.w, SMALL.y + noise(i * 4 + 5) * SMALL.h];
      const [x, y] = along([x0, y0, (x0 + x1) / 2, Math.min(y0, y1) - 40 - noise(i * 4 + 6) * 90, x1, y1], u);
      glow(c, x, y, 5 + noise(i * 4 + 7) * 5, cash ? CASH : MINT, env(u, 0.2) * 0.9);
    }
    field(c, SMALL.y, SMALL.h, (i) => swell(i) * clamp((all * 1.7 - (i / FIELD.n) * 0.7) * 3));
    fieldName(c, rise(t, gathers + 1, 0.9));
    const ask1 = rise(t, P.at(2, 0.6), 0.8);
    fade(c, ask1, () => {
      glow(c, 730, 424, 150, CASH, 0.16, 80);
      note(c, 730, 424 + Math.sin(t * 1.1) * 4, 136, { turn: Math.sin(t * 1.1) * 0.05 });
      ask(c, 892, 424, 104, t);
    });
  }, { seal: [800, 236, 560] }),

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
      y: 302,
      w: FIELD.w,
      rows: { slider: 165, button: 258 },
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
    return (c) => {
      const sweep = cyc(air(), 5) * 1.5 - 0.25;
      fieldName(c, 1);
      field(c, SMALL.y, SMALL.h, (i) => {
        if (shown) return i < touch.answer ? [1, 1] : swell(i) * 0.6;
        if (touched) return i < pos * 100 ? 0.95 : swell(i) * 0.5;
        return swell(i) * 0.8 + 0.4 * Math.exp(-(((i / 100 - sweep) * 14) ** 2));
      });
      if (touched && !shown) glow(c, FIELD.x + pos * FIELD.w, SMALL.y + SMALL.h / 2, 90, PALE, 0.3, SMALL.h * 0.8);
      if (shown) glow(c, FIELD.x + (touch.answer * PITCH) / 2, SMALL.y + SMALL.h / 2, 110, CASH, 0.4, SMALL.h * 0.9);
    };
  }, { seal: [800, 236, 560] }),

  // The reveal: a sliver of cash against everything else, with the guess still marked.
  '1.6': shot((c, t, P) => {
    const grow = rise(t, 0.2, 1.3);
    const [y, h] = [lerp(SMALL.y, LARGE.y, grow), lerp(SMALL.h, LARGE.h, grow)];
    const lit = rise(t, P.at(0, 0.3));
    const rest = rise(t, P.at(1, 0.05), 1.6);
    // (someone who skipped the guess has not seen the cash light yet: it turns to gold here)
    const gold = guess === null ? lit : 1;
    fieldName(c, 1 - rise(t, 0.2, 0.6));
    field(c, y, h, (i) => (i < CASH_SLATS ? [lerp(0.7, 1, lit), gold] : swell(i) * lerp(0.6, 0.1, rest)));
    glow(c, FIELD.x + (CASH_SLATS * PITCH) / 2, y + h / 2, 130, CASH, 0.38 * lit, h * 0.75);
    accounts(c, y, h, t, rest);
    // the cash
    txt(c, '≈ 3%', 222, 232, 72, { a: lit, align: 'right', col: CASH, weight: 500 });
    txt(c, 'cash you can hold', 222, 288, 26, { a: lit, align: 'right', italic: true, col: CASH });
    fade(c, lit, () => {
      glow(c, 152, 378, 130, CASH, 0.16, 80);
      note(c, 152, 378 + Math.sin(t * 1.2) * 5, 132, { turn: Math.sin(t * 1.2) * 0.07 });
    });
    guessMark(c, y, h, rise(t, 0.8, 0.8));
    // everything else
    fade(c, rise(t, P.at(1, 0.3), 1), () => {
      const [x0, x1, by] = [FIELD.x + CASH_SLATS * PITCH + 4, FIELD.x + FIELD.w, y + h + 24];
      c.strokeStyle = rgba(MINT, 0.6);
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(x0, by - 9);
      c.lineTo(x0, by);
      c.lineTo(x1, by);
      c.lineTo(x1, by - 9);
      c.stroke();
      txt(c, 'numbers in bank accounts', (x0 + x1) / 2, by + 34, 32, { italic: true, col: PALE });
    });
  }, { seal: [800, 300, 560] }),

  // The sliver was printed. The rest: where did it come from?
  '1.7': shot((c, t, P) => {
    const dark = rise(t, P.at(1, 0), 1.6);
    const { y, h } = LARGE;
    const sx = FIELD.x + (CASH_SLATS * PITCH) / 2;
    // each note the press lets go lands in the sliver, and the sliver takes its light
    let lands = 0;
    stream(t, 0.9, 1.15, 1.7, (u) => (lands = Math.max(lands, env(clamp((u - 0.7) / 0.3), 0.5))));
    field(c, y, h, (i) => (i < CASH_SLATS ? [0.9 + 0.1 * lands, 1] : swell(i) * lerp(0.1, 0.03, dark)));
    glow(c, sx, y + h / 2, 130, CASH, 0.34 + 0.2 * lands, h * 0.75);
    accounts(c, y, h, t, 1, dark);
    // the press, printing the sliver
    const on = rise(t, 0.3, 0.8);
    const [px, py] = [124, y + h / 2 + 8];
    c.save();
    c.beginPath();
    c.rect(px + 66, 0, 400, 900);
    c.clip();
    stream(t, 0.9, 1.15, 1.7, (u) => {
      const run = ease.io(u);
      note(c, lerp(px + 36, sx - 2, run), py - 20 + Math.sin(u * 7) * 2, lerp(104, 58, run), { a: clamp((1 - u) * 3) * on, flip: 0.62, skew: -0.22 });
    });
    c.restore();
    about(c, px, py, { s: 1.25 }, () => press(c, px, py, t, on));
    txt(c, 'printed', px, py - 186, 30, { a: on, italic: true, col: CASH });
    // and all the rest?
    fade(c, dark, () => {
      const x0 = FIELD.x + CASH_SLATS * PITCH + 3;
      c.save();
      c.setLineDash([3, 9]);
      c.lineDashOffset = -t * 16;
      rr(c, x0, y - 7, FIELD.x + FIELD.w - x0 + 7, h + 14, 8);
      c.strokeStyle = rgba(MINT, 0.6);
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
      const mx = (x0 + FIELD.x + FIELD.w) / 2;
      pool(c, mx, y + h / 2, 250, 0.9, 190);
      ask(c, mx, y + h / 2, 210, t);
    });
  }, { seal: [800, 300, 560] }),
};
