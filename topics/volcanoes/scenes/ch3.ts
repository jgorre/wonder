/**
 * Chapter 3: The bottle. A closed bottle of soda (3.1), opened (3.2); the same shape cut into
 * rock and filled with magma (3.3), which the viewer lifts toward the surface (3.4) and which
 * then goes on by itself (3.5). How much room the gas wants: one bucket, and a floor of them
 * (3.6 to 3.8). And Hawaii, where the same gas just lets the rock pour (3.9).
 */
import { gsap } from 'gsap';
import { ease, lerp, offscreen, rgba, seg, type Ctx } from '../../../src/engine/draw';
import type { Frame } from '../../../src/engine/canvas';
import { guessReveal, scrubber } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { MOST, buckets, mixView, type View } from '../art/buckets';
import { hawaii } from '../art/lava';
import { BOTTLE, PIPE, between, magma, soda, type Shape } from '../art/bottle';
import { rock } from '../art/rock';
import { skyline } from '../art/slice';
import { C, DAY, finish, scrim, sky } from '../look';
import { clock, say } from './timing';

const LEVEL = 118;

/** The dark the bottle stands in. */
function room(c: Ctx) {
  c.fillStyle = C.night;
  c.fillRect(0, 0, 1600, 900);
}

// ------------------------------------------------------------------ 3.1: a closed bottle

const T31 = clock('3.1', 1.0, [0.45, 0.5], 2.8);

/** The camera on the bottle: a slow move closer, about its middle. */
function closer(c: Ctx, k: number, draw: () => void) {
  c.save();
  c.translate(800, 330);
  c.scale(k, k);
  c.translate(-800, -330);
  draw();
  c.restore();
}

function paint31(c: Ctx, f: Frame) {
  const t = f.t;
  room(c);
  closer(c, lerp(0.97, 1.03, seg(t, 0, T31.seconds + 4, ease.sine)), () =>
    soda(c, BOTTLE, { level: LEVEL, open: 0, fizz: -1, life: f.film, alpha: seg(t, 0.1, 1.6, ease.out), capLit: seg(t, T31.at(2, 0.05), T31.at(2, 0.4), ease.sine) }),
  );
  scrim(c, 600, 0.8);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 3.2: the cap comes off

const T32 = clock('3.2', 0.7, [0.5], 3.8);
const OFF = T32.at(0, 0.3);

function paint32(c: Ctx, f: Frame) {
  const t = f.t;
  room(c);
  // (the shot goes on fizzing for as long as it is looked at)
  const since = t - OFF + Math.max(0, f.life - T32.seconds);
  closer(c, 1.03, () => soda(c, BOTTLE, { level: LEVEL, open: seg(t, OFF, OFF + 1.1, ease.out), fizz: since, life: f.film, capLit: 1 - seg(t, 0, OFF, ease.sine) }));
  scrim(c, 600, 0.8);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 3.3: the same shape, in rock

const T33 = clock('3.3', 0.8, [0.5, 0.5], 3.0);
/** Where the magma's head is when it is deep, and as near the surface as the film takes it. */
const DEEP = 366, NEAR = 46;
const headAt = (h: number) => lerp(DEEP, NEAR, h);

/** The weight of the rock above the magma: an arrow each side, from the surface down to its head. */
function weight(c: Ctx, s: Shape, head: number, a: number) {
  if (a <= 0.003 || head < 26) return;
  c.save();
  c.globalAlpha = a;
  c.strokeStyle = C.ink;
  c.fillStyle = C.ink;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.shadowColor = rgba(C.night, 0.8);
  c.shadowBlur = 12;
  for (const side of [-1, 1]) {
    const x = s.x + side * (s.neck + 62);
    const y0 = s.top + 12, y1 = s.top + head;
    c.beginPath();
    c.moveTo(x, y0);
    c.lineTo(x, y1 - 12);
    c.stroke();
    c.beginPath();
    c.moveTo(x, y1);
    c.lineTo(x - 9, y1 - 18);
    c.lineTo(x + 9, y1 - 18);
    c.fill();
  }
  c.restore();
}

/** The pipe in the ground: sky and mountain above, rock below, and the magma in its place. */
function ground(c: Ctx, f: Frame, s: Shape, o: { alpha?: number; head: number; gas?: number; water?: number; press?: number }) {
  const a = o.alpha ?? 1;
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha = a;
  c.beginPath();
  c.rect(0, 0, 1600, s.top + 2);
  c.save();
  c.clip();
  sky(c, DAY, s.top + 8);
  skyline(c, s.x, s.top, 0.72, -40);
  c.restore();
  c.restore();
  rock(c, { at: [800, 450], moho: 1e5, top: s.top, edge: 1.2, alpha: a, t: f.film });
  magma(c, s, { head: o.head, life: f.film, alpha: a, gas: o.gas ?? 1, water: o.water ?? 0 });
  weight(c, s, o.head, a * (o.press ?? 0));
}

function paint33(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T33.at;
  const m = seg(t, at(0, 0.0), at(0, 1) + 0.9, ease.io);
  const s = between(BOTTLE, PIPE, m);
  room(c);
  const k = lerp(1.03, 1, m);
  closer(c, k, () => {
    ground(c, f, s, {
      alpha: seg(m, 0.15, 0.85), head: lerp(LEVEL, DEEP, m), gas: 0,
      water: seg(t, at(1, 0.1), at(1, 0.4), ease.sine) * (1 - seg(t, at(1, 0.75), at(1, 1) + 0.5, ease.sine)),
      press: seg(t, at(2, 0.1), at(2, 0.6), ease.out),
    });
    soda(c, s, { level: lerp(LEVEL, DEEP, m), open: 1, fizz: 30 + t, life: f.film, alpha: 1 - seg(m, 0.1, 0.7) });
  });
  scrim(c, 560, 0.86);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 3.4: lift it (the viewer's hand)

const T34 = clock('3.4', 0.7, [], 1.2);
/** How far the viewer can lift it: the rest, it does by itself (3.5). */
const HAND = 0.6;

function pipe(c: Ctx, f: Frame, h: number, press = 1) {
  room(c);
  ground(c, f, PIPE, { head: headAt(h), press });
  scrim(c, 560, 0.86);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 3.5: and it goes on by itself

const T35 = clock('3.5', 0.8, [0.5, 0.5], 3.0);

function paint35(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T35.at;
  // slowly at first; then, lighter with every bubble, faster
  const h = HAND + 0.1 * seg(t, 0, at(2, 0.3), ease.sine) + 0.3 * seg(t, at(2, 0.2), at(2, 1) + 1.2, ease.io);
  pipe(c, f, h);
}

// ------------------------------------------------------------------ 3.6 to 3.8: one bucket, and what its gas would fill

const T36 = clock('3.6', 0.8, [0.6], 2.2);
const T37 = clock('3.7', 1.2, [], 1.0);
const T38 = clock('3.8', 1.0, [0.5, 0.55], 3.0);

/** The one bucket, close; the floor as a band above the guess; the floor filling the picture. */
const ONE: View = { x: 800, y: 500, u: 230, depth: 1500 };
const BAND: View = { x: 800, y: 296, u: 38, depth: 250 };
const FIELD: View = { x: 800, y: 588, u: 38, depth: 476 };
const GUESS = { x: 400, y: 338, w: 800, rows: { slider: 142, button: 226 } };

function paint36(c: Ctx, f: Frame) {
  room(c);
  buckets(c, { view: ONE, count: 1, steam: 0, life: f.film, alpha: seg(f.t, 0.1, 1.5, ease.out) });
  scrim(c, 590, 0.86);
  finish(c, f.film);
}

interface Guess {
  /** How many buckets stand on the floor now. */
  count: number;
  reveal: number;
}

function paint37(c: Ctx, f: Frame, g: Guess) {
  room(c);
  buckets(c, { view: mixView(ONE, BAND, seg(f.t, 0.1, 1.9, ease.io)), count: g.count, steam: g.reveal, life: f.film });
  scrim(c, 620, 0.8);
  finish(c, f.film);
}

function paint38(c: Ctx, f: Frame, answer: number) {
  const t = f.t;
  room(c);
  c.save();
  const k = lerp(1, 1.05, seg(t, 0, T38.seconds + 5, ease.sine));
  c.translate(800, 380);
  c.scale(k, k);
  c.translate(-800, -380);
  buckets(c, { view: mixView(BAND, FIELD, seg(t, 0, 2.0, ease.io)), count: answer, steam: 1, life: f.film });
  c.restore();
  scrim(c, 600, 0.86);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 3.9: Hawaii, where it only pours

const T39 = clock('3.9', 0.9, [0.7], 2.4);

function paint39(c: Ctx, f: Frame) {
  c.save();
  const k = lerp(1, 1.05, seg(f.t, 0, T39.seconds + 5, ease.sine));
  c.translate(700, 430);
  c.scale(k, k);
  c.translate(-700, -430);
  hawaii(c, f.film);
  c.restore();
  scrim(c, 580, 0.86);
  finish(c, f.film);
}

let warmed = false;
/** Get the ground of 3.3 ready while the bottle is on screen, so its first frame is not the one that makes it. */
function warm() {
  if (warmed) return;
  warmed = true;
  const [, g] = offscreen(1600, 900);
  skyline(g, PIPE.x, PIPE.top, 0.72, -40);
  rock(g, { at: [800, 450], moho: 1e5, top: PIPE.top, edge: 1.2, t: 0 });
}

export const ch3: Record<string, Scene> = {
  '3.1': (ctx) => {
    ctx.look('house');
    ctx.cut();
    warm();
    ctx.paint(paint31, { seconds: T31.seconds, ambient: true });
    say(ctx, T31);
  },
  '3.2': (ctx) => {
    ctx.look('house');
    warm();
    ctx.paint(paint32, { seconds: T32.seconds, ambient: true });
    say(ctx, T32);
  },
  '3.3': (ctx) => {
    ctx.look('house');
    ctx.paint(paint33, { seconds: T33.seconds, ambient: true });
    say(ctx, T33);
  },
  '3.4': (ctx) => {
    ctx.look('house');
    const state = { p: 0 };
    ctx.paint((c, f) => pipe(c, f, state.p * HAND), { seconds: T34.seconds, ambient: true });
    say(ctx, T34);
    const handle = scrubber(ctx, {
      x: 560, y: 572, w: 480,
      onChange: (p) => {
        state.p = p;
        ctx.repaint();
      },
    });
    ctx.tl.from(ctx.overlay.querySelector('.kit-slider'), { autoAlpha: 0, duration: 0.6, ease: 'power1.out' }, T34.at(0, 0.5));
    ctx.touch(handle);
  },
  '3.5': (ctx) => {
    ctx.look('house');
    ctx.paint(paint35, { seconds: T35.seconds, ambient: true });
    say(ctx, T35);
  },
  '3.6': (ctx) => {
    ctx.look('house');
    ctx.cut();
    ctx.paint(paint36, { seconds: T36.seconds, ambient: true });
    say(ctx, T36);
  },
  '3.7': (ctx) => {
    const { shot, tl } = ctx;
    if (shot.touch?.kind !== 'guess-reveal') return;
    ctx.look('house');
    const { min, max, answer, answerText } = shot.touch;
    const state: Guess = { count: 1, reveal: 0 };
    ctx.paint((c, f) => paint37(c, f, state), { seconds: T37.seconds, ambient: true });
    say(ctx, T37);
    const handle = guessReveal(ctx, {
      ...GUESS,
      min,
      max,
      scale: 'linear',
      answer,
      answerText,
      format: (n) => Math.round(n).toLocaleString('en-US'),
      strings: { prompt: '' },
      ticks: [1, 250, 500, 750, 1000].map((value) => ({ value, label: value.toLocaleString('en-US') })),
      onGuess: (n) => {
        const count = Math.min(MOST, Math.round(n));
        if (ctx.reducedMotion) {
          state.count = count;
          ctx.repaint();
        } else ctx.run(() => gsap.to(state, { count, duration: 0.5, ease: 'power2.out', overwrite: true, onUpdate: ctx.repaint }));
      },
      onReveal: () => {
        if (ctx.reducedMotion) {
          state.count = answer;
          state.reveal = 1;
          ctx.repaint();
        } else ctx.run(() => gsap.to(state, { count: answer, reveal: 1, duration: 2.8, ease: 'power1.inOut', overwrite: true, onUpdate: ctx.repaint }));
      },
    });
    tl.from(ctx.overlay.querySelector('.kit-guess'), { autoAlpha: 0, duration: 0.7, ease: 'power1.out' }, 1.5);
    ctx.touch({
      ...handle,
      ready: () => state.reveal >= 1,
      demo: (p) => {
        handle.demo(p);
        gsap.getTweensOf(state).forEach((tween) => tween.progress(1));
        ctx.repaint();
      },
    });
  },
  '3.8': (ctx) => {
    ctx.look('house');
    const answer = ctx.shot.touch?.kind === 'guess-reveal' ? ctx.shot.touch.answer : 670;
    ctx.paint((c, f) => paint38(c, f, answer), { seconds: T38.seconds, ambient: true });
    say(ctx, T38);
  },
  '3.9': (ctx) => {
    ctx.look('house');
    ctx.cut();
    ctx.paint(paint39, { seconds: T39.seconds, ambient: true });
    say(ctx, T39);
  },
};
