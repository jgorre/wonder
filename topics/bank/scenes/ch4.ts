import type { Scene } from '../../../src/engine/types';
import { about, ask, bank, box, clamp, cyc, DIM, env, fade, GREY, labels, lerp, line, noise, note, person, phone, ring, rise, seg, shot, shotWith, stream, TAU, tile, txt, WHITE } from '../parts';

const soft = (v: number) => v * v * (3 - 2 * v);

/** Chapter 4: Everyone at once */
export const ch4: Record<string, Scene> = {
  // Money that can leave at any second, against loans that take decades to come back.
  '4.1': shot((c, t, P) => {
    const left = rise(t, P.at(1, 0));
    const right = rise(t, P.at(2, 0));
    fade(c, rise(t, 0.2), () => {
      ring(c, 800, 170, 78, { lw: 3 });
      for (let i = 0; i < 12; i++) line(c, 800 + Math.cos((i * TAU) / 12) * 66, 170 + Math.sin((i * TAU) / 12) * 66, 800 + Math.cos((i * TAU) / 12) * 72, 170 + Math.sin((i * TAU) / 12) * 72, { lw: 2, col: GREY });
      const a = t * 1.6 - TAU / 4;
      line(c, 800, 170, 800 + Math.cos(a) * 58, 170 + Math.sin(a) * 58, { lw: 3 });
      line(c, 800, 170, 800 + Math.cos(a / 12) * 38, 170 + Math.sin(a / 12) * 38, { lw: 5 });
    });
    fade(c, left, () => {
      box(c, 180, 330, 260, 190, { lw: 3 });
      txt(c, 'your money', 310, 425, 28);
      txt(c, 'out whenever you like', 400, 570, 26, { col: GREY });
    });
    stream(t, P.at(1, 0.3), 0.55, 1.1, (u) => tile(c, lerp(450, 680, u), 425, 28, env(u)));
    fade(c, right, () => {
      box(c, 930, 330, 480, 100, { lw: 3 });
      txt(c, 'a home loan', 1170, 380, 28);
      for (let i = 0; i <= 30; i++) line(c, 930 + i * 16, 470, 930 + i * 16, i % 10 ? 484 : 500, { lw: 2, col: GREY });
      txt(c, '30 years', 1170, 570, 26, { col: GREY });
      stream(t, P.at(2, 0.2), 44, 45, (u) => {
        box(c, 930, 448, 480 * u, 12, { fill: WHITE, lw: 0, a: env(u, 0.015) });
        ring(c, 930 + 480 * u, 454, 11, { fill: WHITE, lw: 0, a: env(u, 0.015) });
      });
    });
  }),

  // An ordinary day: a few come, and there is enough ready.
  '4.2': shot((c, t, P) => {
    const N = 12;
    const home = (i: number) => 140 + i * 120;
    const out = new Set<number>();
    const visits: [number, number][] = [];
    stream(t, P.at(1, 0.1), 2.6, 6.5, (u, k) => {
      const i = (k * 5 + 2) % N;
      if (u < 1) {
        out.add(i);
        visits.push([i, u]);
      }
    });
    const a = rise(t, 0.2);
    bank(c, 800, 330, 380, { a });
    fade(c, a, () => {
      const level = 5;
      for (let i = 0; i < level; i++) note(c, 1110 + (i % 2) * 8, 310 - i * 24, 84);
      txt(c, 'kept ready', 1114, 352, 22, { col: GREY });
    });
    for (let i = 0; i < N; i++) if (!out.has(i)) person(c, home(i), 560 + Math.sin(t * 0.9 + i * 2) * 2.5, 86, { a });
    for (const [i, u] of visits) {
      const go = u < 0.45 ? soft(u / 0.45) : 1 - soft(clamp((u - 0.55) / 0.45));
      const [x, y] = [lerp(home(i), 800, go), lerp(560, 430, go)];
      person(c, x, y + Math.abs(Math.sin(u * 50)) * -3 * (go > 0.02 && go < 0.98 ? 1 : 0), 86, { lit: 0.9 * clamp(go * 5) });
      if (u > 0.5) note(c, x + 46, y - 50, 44, { a: clamp((1 - u) / 0.1) });
    }
  }),

  // Everyone on the same day. What is ready is gone at once; the rest is loans.
  '4.3': shot((c, t, P) => {
    const come = P.at(0, 0.25);
    const empty = P.at(1, 0.1);
    bank(c, 760, 400, 320, { a: rise(t, 0.1) });
    for (let i = 0; i < 5; i++) {
      const u = rise(t, empty + i * 0.14, 0.9);
      note(c, lerp(760, 560 - i * 40, u), lerp(170 - i * 26, 420, u), 84, { a: rise(t, 0.1) * (1 - u) });
    }
    fade(c, rise(t, empty + 1), () => {
      box(c, 705, 62, 110, 126, { dash: [10, 10], off: t * 16, col: GREY });
      txt(c, 'empty', 760, 126, 24, { col: GREY });
    });
    // the crowd, front row nearest the door
    for (let row = 0; row < 5; row++)
      for (let k = 0; k < 13; k++) {
        const i = row * 13 + k;
        const x = 540 - k * 43 + (row % 2) * 20;
        const u = seg(t, come + noise(i) * 1.6 + k * 0.05, come + noise(i) * 1.6 + k * 0.05 + 1.9, soft);
        person(c, lerp(x - 760, x, u) + Math.sin(t * (2 + noise(i + 70)) + i) * 4, 340 + row * 58 + Math.abs(Math.sin(t * (3 + noise(i + 30) * 2) + i * 1.7)) * -7, 78);
      }
    fade(c, rise(t, P.at(1, 0.35), 1), () => {
      box(c, 1010, 170, 400, 330, { lw: 3 });
      for (let r = 0; r < 4; r++) box(c, 1030, 190 + r * 60, 360, 50, { col: GREY });
      txt(c, 'loans', 1210, 335, 44, { weight: 650 });
      txt(c, 'not paid back for years', 1210, 468, 23, { col: GREY });
      const u = cyc(t, 60);
      line(c, 1010, 530, 1410, 530, { col: DIM });
      ring(c, 1010 + 400 * u, 530, 8, { fill: WHITE, lw: 0, a: env(u, 0.02) });
    });
  }),

  // Fear spreads faster than anything, and makes itself true.
  '4.4': shotWith((ctx) => {
      const [name] = labels(ctx.shot);
      return (c, t, P) => {
        const from = P.at(0, 0.2);
        const reach = Math.max(0, t - from) * 330;
        const rush = rise(t, P.at(0, 0.6), 3);
        const fall = rise(t, P.at(1, 0.15), 2.4);
        for (let row = 0; row < 6; row++)
          for (let k = 0; k < 13; k++) {
            const i = row * 13 + k;
            const [x, y] = [110 + k * 62 + (row % 2) * 28, 210 + row * 70];
            const d = Math.hypot(x - 320, y - 350);
            const lit = clamp((reach - d) / 60);
            const wave = 0.68 + 0.3 * Math.sin(d * 0.018 - t * 2.4);
            person(c, x + lit * rush * 70 + lit * Math.sin(t * 3 + i * 2.1) * 4, y + lit * -Math.abs(Math.sin(t * (3 + noise(i)) + i)) * 7, 66, { a: rise(t, 0.1), lit: lit * wave });
          }
        stream(t, P.at(1, 0), 0.22, 1.5, (u, k) => note(c, lerp(1130, 960, u), lerp(430, 210 + noise(k) * 330, u), 48, { a: env(u), turn: noise(k + 5) - 0.5 }));
        about(c, 1270, 535, { turn: fall * (0.075 + 0.008 * Math.sin(t * 1.4)), dy: fall * 34 }, () => bank(c, 1270, 535, 320, { a: rise(t, 0.1) }));
        box(c, 1060, 535, 440, 60, { fill: '#26272a', lw: 0 });
        line(c, 1060, 535, 1480, 535, { lw: 3 });
        txt(c, name, 1270, 170, 58, { a: rise(t, P.at(2, 0.2)), weight: 750 });
      };
    }),

  // A modern run: no queues, only taps on phones, and the money draining away.
  '4.5': shotWith((ctx) => {
      const [name, year, sum] = labels(ctx.shot);
      const phones = [0, 1, 2, 3, 4, 5].flatMap((i) => [-1, 1].map((s) => [800 + s * (330 + (i % 3) * 130), 260 + Math.floor(i / 3) * 210] as const));
      return (c, t, P) => {
        const news = P.at(1, 0.2);
        const drain = P.at(2, 0.1);
        const level = 1 - 0.86 * seg(t, drain, P.at(2, 0.95), soft) + 0.015 * Math.sin(t * 2) * rise(t, drain);
        txt(c, `${name} · ${year}`, 800, 70, 34, { a: rise(t, P.at(0, 0.2)), weight: 650 });
        txt(c, sum, 800, 122, 42, { a: rise(t, P.at(2, 0.6)), weight: 750 });
        bank(c, 800, 370, 300, { a: rise(t, 0.1) });
        fade(c, rise(t, 0.3), () => {
          box(c, 670, 595 - 200 * level, 260, 200 * level, { fill: WHITE, lw: 0, a: 0.85 });
          box(c, 670, 392, 260, 206, { lw: 3 });
        });
        // the news goes round
        stream(t, news, 1.5, 3, (u) => ring(c, 800, 320, 130 + 620 * u, { a: env(u, 0.3) * 0.4, col: GREY, lw: 3 }));
        phones.forEach(([x, y], i) => {
          const lit = rise(t, news + Math.abs(x - 800) / 420, 0.4);
          phone(c, x, y, 150, { a: rise(t, 0.4 + i * 0.05), blank: true });
          box(c, x - 26, y - 22, 52, 34, { fill: WHITE, lw: 0, a: lit * (0.65 + 0.25 * Math.sin(t * 1.8 + i)), r: 6 });
          // a tap, and the money goes
          stream(t, drain + noise(i) * 1.2, 1.5 + noise(i + 9) * 0.9, 1.3, (u, k) => {
            ring(c, x, y - 5, 10 + 46 * u, { a: 1 - u, lw: 2.5 });
            const from = x < 800 ? 665 : 935;
            tile(c, lerp(from, x - Math.sign(x - 800) * 46, u), lerp(540 - noise(k) * 60, y + 20, u), 15, env(u));
          });
        });
      };
    }),

  // The next morning. Still.
  '4.6': shot((c, t) => {
    const up = 1 - Math.exp(-t / 9);
    c.save();
    c.beginPath();
    c.rect(0, 0, 1600, 520);
    c.clip();
    ring(c, 330, 560 - 170 * up, 62, { col: GREY, lw: 3 });
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i * Math.PI) / 8;
      const r = 88 + 5 * Math.sin(t * 0.8 + i);
      line(c, 330 + Math.cos(a) * r, 560 - 170 * up + Math.sin(a) * r, 330 + Math.cos(a) * (r + 22), 560 - 170 * up + Math.sin(a) * (r + 22), { col: DIM });
    }
    c.restore();
    line(c, 120, 520, 1480, 520, { col: GREY });
    bank(c, 860, 520, 460, { dark: 1 });
    box(c, 770, 390, 180, 62, { fill: '#26272a' });
    txt(c, 'shut down', 860, 421, 30, { weight: 650 });
    line(c, 1090, 521, lerp(1480, 1320, up), 560, { col: DIM, lw: 3 });
    // loose paper, blowing by
    stream(t, 0.5, 4.2, 11, (u, k) => {
      const x = lerp(60, 1540, u);
      about(c, x, 500 + noise(k) * 70 - Math.abs(Math.sin(u * 13 + k)) * 34, { turn: u * 9 + k }, () => box(c, x - 13, 491 + noise(k) * 70 - Math.abs(Math.sin(u * 13 + k)) * 34, 26, 18, { col: GREY, lw: 2, a: env(u, 0.1) }));
    });
  }),

  // Back to your own number. Is it safe?
  '4.7': shot((c, t, P) => {
    const open = rise(t, P.at(0, 0.15), 1.6);
    const gap = 250 * open;
    for (const s of [-1, 1]) {
      line(c, 800 + s * (gap + 2), 570, 800 + s * 640, 570, { lw: 3 });
      for (let i = 0; i < 5; i++) line(c, 800 + s * (gap - 4 + (i % 2) * 14), 570 + i * 11, 800 + s * (gap + 10 - (i % 2) * 14), 581 + i * 11, { lw: 2, col: GREY, a: open });
    }
    stream(t, P.at(0, 0.4), 0.5, 1.6, (u, k) => {
      const s = k % 2 ? 1 : -1;
      box(c, 800 + s * (235 - noise(k) * 40), 575 + 60 * u * u, 11, 9, { col: GREY, lw: 2, a: 1 - u });
    });
    about(c, 800, 300, { dy: Math.sin(t * 1.3) * 9 * open, turn: Math.sin(t * 0.9) * 0.03 * open }, () => phone(c, 800, 300, 440, { glow: 0.45 + 0.3 * Math.sin(t * 2) }));
    ask(c, 1080, 290, 150, t, rise(t, P.at(0, 0.6)));
  }),
};
