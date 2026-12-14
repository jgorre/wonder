/**
 * Chapter 1: the gap. A herd on the plain at dusk; then a map: Texas full of cattle, the
 * cities far to the north-east, the railroad that stops in Kansas; a steer worth $2 here and
 * $40 there (the viewer guesses first); the trail that joins the two; and back to the plain,
 * to rise above the herd.
 *
 * One idea runs through the pictures: light is worth. The riders are small lights. A steer's
 * price is how brightly it glows: dim in Texas, golden in Chicago.
 */
import gsap from 'gsap';
import type { Frame } from '../../../src/engine/canvas';
import { clamp, ease, hexMix, lerp, rgba, seg, TAU, type Ctx } from '../../../src/engine/draw';
import { glow, haze, SERIF, shade, spark, streak, tag } from '../../../src/engine/house';
import { guessReveal } from '../../../src/engine/kit';
import type { Scene } from '../../../src/engine/types';
import { drawFigure, steerPose } from '../figures';
import { ABOVE, mixCam } from '../ground';
import { air, airAt, C, framed, shot, timesOf } from '../look';
import { baseMap, CHICAGO, cities, KANSAS_NAME, lineTo, RAILHEAD, START, texasCattle, TEXAS_NAME, TRACK, TRAIL, US } from '../map';
import { FORE, LOW, plain, SUN } from './common';

const A1 = air(1, SUN, 1000);
const AM = air(2, [1010, 150], 900);
const AG = air(6, [800, 150], 800);

const T11 = timesOf('1.1', { 0: 0.5, 1: 1.6, 2: 0.6 }, 1.5, 1.6);
const T12 = timesOf('1.2', { 0: 0.6, 1: 1.6, 2: 1.2 }, 0.6);
const T13 = timesOf('1.3', { 0: 1.2, 1: 0.6, 2: 0.6 });
const T15 = timesOf('1.5', { 0: 1.0, 1: 2.2 });
const T16 = timesOf('1.6', { 0: 1.4, 1: 2.6 });
const T17 = timesOf('1.7', { 0: 0.5, 1: 3.4 }, 0.5, 1.8);

// ---------------------------------------------------------------- 1.1 and 1.7: the plain

/** The twelve, in the order their lights come on: round the herd from the far left, and last the one in front of us. */
const ROUND = [8, 6, 4, 11, 2, 0, 10, 1, 3, 5, 7, FORE];
const turnOf = (i: number) => ROUND.indexOf(i);

function paint11(c: Ctx, f: Frame) {
  const { t } = f;
  const s = T11.at;
  // the camera eases in for the whole of the shot
  const push = seg(t, 0, T11.seconds, ease.sine);
  const cam = { ...LOW, dist: lerp(LOW.dist + 34, LOW.dist, push) };
  // "A dozen riders": their lights come on one by one, round the herd
  const lit = (i: number) => {
    const at = s[1] + 0.15 + turnOf(i) * 0.17;
    return 0.1 + 0.5 * seg(t, at, at + 0.5, ease.out) + 0.4 * (seg(t, at, at + 0.12) - seg(t, at + 0.12, at + 0.9));
  };
  // "3,000 half-wild cattle": the low sun runs along the herd, horn to horn
  const wave = lerp(-200, 1900, seg(t, s[1] + 2.2, s[1] + 5.0, ease.sine));
  framed(c, f, A1, 0.5, () => {
    plain(c, f, {
      cam,
      fore: 1,
      lit,
      foreLit: lit(FORE),
      view: { glint: (x, b) => Math.sin(f.life * 0.6 + b.ph * 7) ** 16 + Math.exp(-(((x - wave) / 110) ** 2)) },
    });
    // out of the dark
    const up = seg(t, 0, 1.7, ease.io);
    if (up < 1) {
      c.fillStyle = rgba('#070309', 1 - up);
      c.fillRect(0, 0, 1600, 900);
    }
  });
}

function paint17(c: Ctx, f: Frame) {
  const { t } = f;
  // "Let's see how": up, until the herd is a shape on the land
  const rise = seg(t, T17.at[1] - 0.3, T17.at[1] + 4.6, ease.io);
  const out = seg(t, T17.at[1] + 0.2, T17.at[1] + 4.4);
  framed(c, f, A1, lerp(0.45, 0.3, rise), () => {
    plain(c, f, {
      cam: mixCam(LOW, ABOVE, rise),
      // the leaders walk out first, and the herd draws out behind them into a line
      gathered: (lag) => 1 - ease.io(clamp((out - lag * 0.5) / 0.5)),
      fore: 1 - seg(rise, 0.12, 0.4),
      sink: seg(rise, 0, 0.45, ease.in),
      lit: () => 0.6,
      foreLit: 0.6,
      dust: lerp(0.6, 0.3, rise),
    });
  });
}

// ---------------------------------------------------------------- the map

/** The map starts a little further off (the whole country, for a moment) and comes in to the line the story is about. */
const Z0 = 0.8;
const PIVOT = (() => {
  const xs = US.map((p) => p[0]);
  const ys = US.map((p) => p[1]);
  const mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  return [(800 - Z0 * mid[0]) / (1 - Z0), (322 - Z0 * mid[1]) / (1 - Z0)];
})();
const WEST = [...TRACK].reverse();

interface MapState {
  /** 0: the whole country; 1: close on Texas, Kansas and Chicago. */
  zoom?: number;
  a?: number;
  texas?: number;
  cattle?: number;
  cities?: number;
  /** The track, drawn from Chicago west; and the pulse where it ends. */
  track?: number;
  rail?: number;
  kansas?: number;
  names?: { texas?: number; kansas?: number; chicago?: number };
  /** The trail north, and the herd on it (how far it has walked, 0..1). */
  trail?: number;
  herd?: number;
  walked?: number;
}

function mapPicture(c: Ctx, f: Frame, o: MapState) {
  const a = o.a ?? 1;
  if (a <= 0.003) return;
  const z = lerp(Z0, 1, o.zoom ?? 1);
  c.save();
  c.globalAlpha *= a;
  c.translate(PIVOT[0], PIVOT[1]);
  c.scale(z, z);
  c.translate(-PIVOT[0], -PIVOT[1]);
  baseMap(c, 1, 0, o.texas ?? 1, o.kansas ?? 1);
  texasCattle(c, o.cattle ?? 1, f.life);
  tag(c, 'Texas', TEXAS_NAME[0], TEXAS_NAME[1], C.ink, o.names?.texas ?? 1, 'center', 15);
  tag(c, 'Kansas', KANSAS_NAME[0], KANSAS_NAME[1], C.dim, o.names?.kansas ?? 1, 'center', 13);
  // the track: two hairlines' worth of light, with ties, from Chicago west
  const track = o.track ?? 1;
  const head = lineTo(c, WEST, track, C.rider, 0.9, 1.5, 'ties');
  if (head && track < 1) spark(c, head[0], head[1], 0.16, { skirt: C.amber, body: C.rider, hot: C.hot }, 0.9);
  cities(c, o.cities ?? 1, f.life);
  tag(c, 'Chicago', CHICAGO[0] + 13, CHICAGO[1] + 27, C.ink, o.names?.chicago ?? 1, 'left', 13);
  // where the track stops: a point that keeps calling
  const rail = o.rail ?? 1;
  if (rail > 0) {
    const [x, y] = RAILHEAD;
    const beat = (f.life * 0.55) % 1;
    c.strokeStyle = rgba(C.sun, 0.7 * rail * (1 - beat));
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(x, y, 5 + 24 * ease.out(beat), 0, TAU);
    c.stroke();
    spark(c, x, y, 0.2, { skirt: C.amber, body: C.sun, hot: C.hot }, rail);
  }
  // the trail: dots of light, north from south Texas to the end of the track
  const trail = o.trail ?? 0;
  if (trail > 0) {
    // (a dark bed under it, so that it reads across Texas's cattle)
    lineTo(c, TRAIL, trail, '#1A0B10', 0.6, 9);
    const tip = lineTo(c, TRAIL, trail, C.hot, 1, 3, 'dash');
    if (tip && trail < 1) spark(c, tip[0], tip[1], 0.22, { skirt: C.amber, body: C.sun, hot: C.hot }, 1);
  }
  if ((o.herd ?? 0) > 0) trailHerd(c, f.life, o.herd!, o.walked ?? 0);
  c.restore();
}

/** The herd on the map: a small bright knot of cattle at the start of the trail, strung out along it as it walks. */
const KNOT = Array.from({ length: 16 }, (_, i) => ({ back: (i / 16) * 0.06 + (i % 3) * 0.002, off: Math.sin(i * 2.4) * (1.5 + (i % 4)), ph: i * 1.7 }));
const TRAIL_LEN = (() => {
  const l = [0];
  for (let i = 1; i < TRAIL.length; i++) l.push(l[i - 1] + Math.hypot(TRAIL[i][0] - TRAIL[i - 1][0], TRAIL[i][1] - TRAIL[i - 1][1]));
  return l;
})();
function trailAt(u: number): [number, number, number] {
  const d = clamp(u) * TRAIL_LEN[TRAIL_LEN.length - 1];
  let i = 1;
  while (i < TRAIL.length - 1 && TRAIL_LEN[i] < d) i++;
  const k = (d - TRAIL_LEN[i - 1]) / (TRAIL_LEN[i] - TRAIL_LEN[i - 1]);
  const [ax, ay] = TRAIL[i - 1];
  const [bx, by] = TRAIL[i];
  return [lerp(ax, bx, k), lerp(ay, by, k), Math.atan2(by - ay, bx - ax)];
}
function trailHerd(c: Ctx, life: number, a: number, walked: number) {
  const lead = trailAt(walked);
  glow(c, lead[0], lead[1], 36, C.sun, 0.4 * a);
  shade(c, lead[0], lead[1], 20, 20, '#1A0B10', 0.5 * a);
  c.save();
  c.globalAlpha *= a;
  c.lineCap = 'round';
  const bodies = new Path2D();
  const horns = new Path2D();
  for (const k of KNOT) {
    // (the herd gathers at the start, and draws out behind its leaders as they go)
    const [x0, y0, ang] = trailAt(Math.max(0, walked - k.back * clamp(walked * 12)));
    const spread = 1 + 1.6 * (1 - clamp(walked * 12));
    const x = x0 - Math.sin(ang) * k.off * spread + Math.cos(k.ph) * 6 * (spread - 1) + Math.sin(life * 2 + k.ph) * 0.4;
    const y = y0 + Math.cos(ang) * k.off * spread + Math.sin(k.ph) * 6 * (spread - 1);
    const cs = Math.cos(ang);
    const sn = Math.sin(ang);
    bodies.moveTo(x - 2.1 * cs, y - 2.1 * sn);
    bodies.lineTo(x + 1.5 * cs, y + 1.5 * sn);
    horns.moveTo(x + 2.5 * cs + 2.5 * sn, y + 2.5 * sn - 2.5 * cs);
    horns.lineTo(x + 2.5 * cs - 2.5 * sn, y + 2.5 * sn + 2.5 * cs);
  }
  c.lineWidth = 2.5;
  c.strokeStyle = C.hot;
  c.stroke(bodies);
  c.lineWidth = 0.9;
  c.strokeStyle = '#FFFFFF';
  c.stroke(horns);
  c.restore();
}

// ---------------------------------------------------------------- one steer and its price

interface Priced {
  x: number;
  /** Where its feet are. */
  y: number;
  /** How large (1: sixty stage units long). */
  s: number;
  a?: number;
  /** What it is worth, as light: 0 dim, 1 golden. Above 1 it blazes. */
  gold: number;
  /** Quiet what is behind it (when it stands on the map). */
  clear?: number;
  life: number;
}

/** One steer, side on. Its worth is its light. */
function steer(c: Ctx, o: Priced) {
  const a = o.a ?? 1;
  if (a <= 0.003) return;
  const g = clamp(o.gold);
  const over = Math.max(0, o.gold - 1);
  const { x, y, s } = o;
  c.save();
  c.globalAlpha *= a;
  if ((o.clear ?? 0) > 0) shade(c, x, y - 20 * s, 62 * s, 44 * s, '#0B0612', 0.85 * o.clear!);
  // its light: on the ground under it, and in the air around it
  glow(c, x, y - 22 * s, (56 + 60 * g + 50 * over) * s, C.amber, 0.1 + 0.4 * g + 0.25 * over);
  glow(c, x, y - 24 * s, (30 + 34 * g) * s, C.sun, 0.5 * g + 0.3 * over);
  haze(c, x, y + 1.5 * s, 46 * s, 5 * s, C.sun, 0.18 + 0.5 * g);
  if (over > 0) streak(c, x, y - 24 * s, 150 * s * over, 3.5 * s, C.hot, 0.55 * over);
  c.strokeStyle = rgba(C.dust, 0.25 + 0.4 * g);
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(x - 44 * s, y + 0.5);
  c.lineTo(x + 44 * s, y + 0.5);
  c.stroke();
  const fig = steerPose({ head: 0.25 + 0.1 * Math.sin(o.life * 0.5), tail: Math.sin(o.life * 0.9), horn: 1.05 });
  drawFigure(c, fig, x, y, s, {
    fill: hexMix(hexMix('#3A2026', '#C8702C', g * 0.85, 10), C.sun, 0.6 * over, 6),
    rim: g > 0.7 ? C.hot : C.sun,
    rimA: 0.7 + 0.3 * g,
    rimW: 1.2 + 0.5 * g,
    horn: hexMix('#A98D78', '#FFFFFF', g, 8),
    glint: 0.7 * g + 0.3 * over,
  });
  c.restore();
}

/** A price, or a question, in the film's serif. */
function price(c: Ctx, str: string, x: number, y: number, size: number, color: string, a = 1, align: CanvasTextAlign = 'center') {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `500 ${size}px ${SERIF}`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  c.fillText(str, x, y);
  c.restore();
}

/** Two dollars, as a coin of light. */
function coin(c: Ctx, x: number, y: number, r: number, a: number, flash = 0) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  glow(c, x, y, r * (2.6 + 3 * flash), C.sun, 0.35 + 0.5 * flash);
  c.fillStyle = hexMix(C.amber, C.hot, 0.25 + 0.6 * flash, 6);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.strokeStyle = rgba(C.hot, 0.9);
  c.lineWidth = 1;
  c.beginPath();
  c.arc(x, y, r - 0.5, -2.6, -0.5);
  c.stroke();
  c.restore();
}

/** Where the two steers stand on the map (1.3): south Texas, and by Chicago. */
const IN_TEXAS = { x: 410, y: 556, s: 1.5 };
const BY_CHICAGO = { x: 850, y: 104, s: 1.5 };

/** A hairline from a steer to its place on the map, with a small ring there. */
function leader(c: Ctx, from: [number, number], to: [number, number], a: number) {
  if (a <= 0.003) return;
  const g = c.createLinearGradient(from[0], from[1], to[0], to[1]);
  g.addColorStop(0, rgba(C.dust, 0.15 * a));
  g.addColorStop(1, rgba(C.dust, 0.8 * a));
  c.strokeStyle = g;
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(from[0], from[1]);
  c.lineTo(lerp(from[0], to[0], a), lerp(from[1], to[1], a));
  c.stroke();
  c.strokeStyle = rgba(C.hot, 0.9 * seg(a, 0.8, 1));
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(to[0], to[1], 4.5, 0, TAU);
  c.stroke();
}
/** Where the steer stands while you guess; and the kit's box and line under it. */
const PERCH = { x: 800, y: 214, s: 2.5 };
const GUESS = { x: 300, y: 250, w: 1000, rows: { slider: 163, button: 250 }, track: 440, number: 312 };
/** Where the two stand to be compared (1.5): Texas low on the left, Chicago high on the right, as on the map. */
const TEX = { x: 470, y: 432, s: 2.3 };
const CHI = { x: 1120, y: 292, s: 2.3 };

/** How much of the map is left while two steers are compared. */
const FAINT = 0.11;
/** The map as 1.3 leaves it. */
const SET: MapState = { zoom: 1, cattle: 1, cities: 1, track: 1, rail: 1, kansas: 1 };

/** What the viewer has done at the guess: read by the painter, written by the kit. */
interface GuessState {
  pos: number;
  answer: number;
  reveal: number;
}
const guessed = { revealed: false };

function paint12(c: Ctx, f: Frame) {
  const { t } = f;
  const s = T12.at;
  framed(c, f, AM, 0.22, () => {
    mapPicture(c, f, {
      zoom: seg(t, 0, T12.seconds + 1.5, ease.sine),
      a: seg(t, 0, 1.4, ease.out),
      texas: seg(t, s[1] - 0.2, s[1] + 1.0, ease.io),
      cattle: seg(t, s[1] + 0.2, s[1] + 3.0, ease.sine),
      cities: seg(t, s[2] + 0.5, s[2] + 2.4),
      track: 0,
      rail: 0,
      kansas: 0,
      names: { texas: seg(t, s[1], s[1] + 0.7), kansas: 0, chicago: 0 },
    });
  });
}

function paint13(c: Ctx, f: Frame) {
  const { t } = f;
  const s = T13.at;
  const track = seg(t, s[0] + 0.5, s[0] + 3.4, ease.io);
  const here = seg(t, s[0] + 3.3, s[0] + 4.1, ease.out);
  framed(c, f, AM, 0.22, () => {
    mapPicture(c, f, { ...SET, zoom: seg(t + T12.seconds, 0, T12.seconds + 1.5, ease.sine), track, rail: here, kansas: here, names: { kansas: here, chicago: seg(t, s[0] + 0.3, s[0] + 1.0) } });
    // one steer in Texas, and what it is worth there
    const one = seg(t, s[1] + 0.9, s[1] + 1.7, ease.out);
    leader(c, [IN_TEXAS.x + 62, IN_TEXAS.y - 34], [START[0], START[1]], seg(t, s[1] + 0.6, s[1] + 1.4, ease.io));
    steer(c, { ...IN_TEXAS, a: one, gold: 0.12, life: f.life });
    price(c, '$2', IN_TEXAS.x - 6, IN_TEXAS.y - 92, 42, C.sun, seg(t, s[1] + 1.5, s[1] + 2.1, ease.out));
    // and one up north: worth what?
    const two = seg(t, s[2] + 0.6, s[2] + 1.4, ease.out);
    leader(c, [BY_CHICAGO.x + 62, BY_CHICAGO.y - 30], [CHICAGO[0] - 9, CHICAGO[1] - 3], seg(t, s[2] + 0.3, s[2] + 1.1, ease.io));
    steer(c, { ...BY_CHICAGO, a: two, gold: 0.12 + 0.1 * Math.sin(f.life * 2.2), life: f.life + 3 });
    price(c, '?', BY_CHICAGO.x - 84, BY_CHICAGO.y - 22, 46, C.sun, seg(t, s[2] + 1.2, s[2] + 1.8, ease.out) * (0.75 + 0.25 * Math.sin(f.life * 2.2)), 'right');
  });
}

function paint14(c: Ctx, f: Frame, g: GuessState) {
  const { t } = f;
  const step = seg(t, 0.1, 1.2, ease.io);
  /** The burst: up in a sixth of the reveal, then a long settle. */
  const burst = g.reveal <= 0 ? 0 : g.reveal < 0.16 ? ease.out(g.reveal / 0.16) : 1 - ease.io((g.reveal - 0.16) / 0.84);
  const known = seg(g.reveal, 0, 0.3, ease.out);
  const at = airAt(f, lerp(0.3, 0.5, known) + 0.1 * burst);
  const bx = GUESS.x + g.pos * GUESS.w;
  const ax = GUESS.x + g.answer * GUESS.w;
  AG.behind(c, at);
  mapPicture(c, f, { ...SET, a: lerp(1, FAINT, step) });
  const stay = 1 - seg(t, 0.1, 0.8, ease.io);
  leader(c, [IN_TEXAS.x + 62, IN_TEXAS.y - 34], [START[0], START[1]], stay);
  steer(c, { ...IN_TEXAS, a: stay, gold: 0.12, life: f.life });
  price(c, '$2', IN_TEXAS.x - 6, IN_TEXAS.y - 92, 42, C.sun, stay);
  price(c, '?', BY_CHICAGO.x - 84, BY_CHICAGO.y - 22, 46, C.sun, 1 - seg(t, 0, 0.4), 'right');
  // the light around the kit's line: under the bead, and, when the answer comes, along all of it
  const line = seg(t, 0.7, 1.4, ease.out);
  if (g.reveal > 0) {
    haze(c, 800, GUESS.number, 620, 150, C.amber, 0.22 * known + 0.26 * burst);
    streak(c, ax, GUESS.track, 60 + 1100 * ease.out(seg(g.reveal, 0, 0.5)), 5, C.hot, 0.75 * burst + 0.12 * known);
    streak(c, ax, GUESS.track - 60 * known, 5, 130 + 260 * burst, C.hot, 0.5 * burst + 0.2 * known);
    glow(c, ax, GUESS.track, 150 + 260 * burst, C.amber, 0.5 * burst + 0.25 * known);
  }
  if (line > 0) glow(c, bx, GUESS.track, 120, C.amber, 0.4 * line * (1 - 0.6 * known));
  // the steer steps up; the higher the guess, the more it is worth, and the brighter it glows
  steer(c, {
    x: lerp(BY_CHICAGO.x, PERCH.x, step),
    y: lerp(BY_CHICAGO.y, PERCH.y, step),
    s: lerp(BY_CHICAGO.s, PERCH.s, step),
    gold: lerp(lerp(0.12, lerp(0.04, 0.92, g.pos), step), 1, known) + 0.7 * burst,
    life: f.life + 3,
  });
  AG.over(c, at);
  AG.grain(c, at);
}

function paint15(c: Ctx, f: Frame) {
  const { t } = f;
  const s = T15.at;
  const go = seg(t, s[0] + 0.1, s[0] + 1.3, ease.io);
  framed(c, f, AG, lerp(0.42, 0.3, go), () => {
    mapPicture(c, f, { ...SET, a: FAINT });
    // the answer, as it was left, steps over to where Chicago is
    steer(c, { x: lerp(PERCH.x, CHI.x, go), y: lerp(PERCH.y, CHI.y, go), s: lerp(PERCH.s, CHI.s, go), gold: 1, life: f.life + 3 });
    // (and its price goes with it: the answer, where the guess left it, grown small enough to carry)
    haze(c, lerp(800, CHI.x, go), lerp(GUESS.number, CHI.y - 156, go), lerp(620, 200, go), lerp(150, 50, go), C.amber, lerp(0.22, 0.1, go));
    price(c, '$40 or more', lerp(800, CHI.x, go), lerp(338, CHI.y - 142, go), lerp(100, 46, go), C.hot);
    const told = seg(t, s[0] + 1.0, s[0] + 1.7, ease.out);
    tag(c, 'Chicago', CHI.x, CHI.y + 34, C.ink, told, 'center', 14);
    // and the one in Texas, beside it
    const tex = seg(t, s[0] + 0.5, s[0] + 1.3, ease.out);
    steer(c, { ...TEX, a: tex, gold: 0.12, life: f.life });
    price(c, '$2', TEX.x, TEX.y - 142, 46, C.sun, tex * 0.9);
    tag(c, 'Texas', TEX.x, TEX.y + 34, C.dim, tex, 'center', 14);
    // "Twenty times as much": two dollars is one coin; here are twenty
    const one = seg(t, s[1] - 0.5, s[1], ease.out);
    coin(c, TEX.x, TEX.y + 68, 8, one);
    for (let i = 0; i < 20; i++) {
      const at = s[1] + 0.25 + i * 0.085;
      const on = seg(t, at, at + 0.22, ease.back);
      const flash = seg(t, at, at + 0.1) - seg(t, at + 0.1, at + 0.6);
      coin(c, CHI.x - 117 + (i % 10) * 26, CHI.y + 68 + Math.floor(i / 10) * 26 - 8 * (1 - on), 8, on, flash);
    }
  });
}

function paint16(c: Ctx, f: Frame) {
  const { t } = f;
  const s = T16.at;
  const back = seg(t, 0, 1.1, ease.io);
  const trail = seg(t, s[1] - 0.4, s[1] + 2.6, ease.io);
  const herd = seg(t, s[1] + 2.4, s[1] + 3.2, ease.out);
  framed(c, f, AM, lerp(0.3, 0.24, back), () => {
    mapPicture(c, f, { ...SET, a: lerp(FAINT, 1, back), trail, herd, walked: 0.11 * seg(t, s[1] + 3.0, T16.seconds + 3, ease.sine) });
    // "that railroad in Kansas": the end of the track calls
    const call = seg(t, s[0] + 0.9, s[0] + 1.3) - seg(t, s[0] + 1.3, s[0] + 2.6);
    if (call > 0) glow(c, RAILHEAD[0], RAILHEAD[1], 90, C.sun, 0.55 * call);
    // the comparison goes
    const gone = 1 - seg(t, 0, 0.7, ease.io);
    if (gone > 0) {
      steer(c, { ...CHI, a: gone, gold: 1, life: f.life + 3 });
      steer(c, { ...TEX, a: gone, gold: 0.12, life: f.life });
      price(c, '$40 or more', CHI.x, CHI.y - 142, 46, C.hot, gone);
      price(c, '$2', TEX.x, TEX.y - 142, 46, C.sun, gone * 0.9);
      tag(c, 'Chicago', CHI.x, CHI.y + 34, C.ink, gone, 'center', 14);
      tag(c, 'Texas', TEX.x, TEX.y + 34, C.dim, gone, 'center', 14);
      coin(c, TEX.x, TEX.y + 68, 8, gone);
      for (let i = 0; i < 20; i++) coin(c, CHI.x - 117 + (i % 10) * 26, CHI.y + 68 + Math.floor(i / 10) * 26, 8, gone);
    }
  });
}

/** Chapter 1: The gap */
export const ch1: Record<string, Scene> = {
  // A wide plain in low golden light; a dense mass of longhorns; riders at its edges; dust.
  '1.1': (ctx) => shot(ctx, T11, paint11),

  // A simple map: Texas fills with cattle; far to the north, city lights glow.
  '1.2': (ctx) => shot(ctx, T12, paint12),

  // The track ends in Kansas. One steer stands in Texas with a small "$2" tag.
  '1.3': (ctx) => shot(ctx, T13, paint13),

  // Guess-then-reveal: a slider from $1 to $100. The steer glows as much as you think it is worth.
  '1.4': (ctx) => {
    const { shot: s, tl } = ctx;
    if (s.touch?.kind !== 'guess-reveal') return;
    ctx.look('house');
    const { min, max, answer, answerText } = s.touch;
    const where = (n: number) => (Math.log10(n) - Math.log10(min)) / (Math.log10(max) - Math.log10(min));
    const state: GuessState = { pos: 0.5, answer: where(answer), reveal: 0 };
    guessed.revealed = false;
    ctx.paint((c, f) => paint14(c, f, state), { seconds: 1.7, ambient: true });
    ctx.cue(0, 0.3);
    const handle = guessReveal(ctx, {
      x: GUESS.x,
      y: GUESS.y,
      w: GUESS.w,
      rows: GUESS.rows,
      min,
      max,
      answer,
      answerText,
      format: (n) => `$${Math.round(n)}`,
      // (what to do is said by the player's hint, so nothing is written where the guess will be)
      strings: { prompt: '' },
      ticks: [
        { value: 1, label: '$1' },
        { value: 10, label: '$10' },
        { value: 100, label: '$100' },
      ],
      onGuess: (n) => {
        state.pos = where(n);
        ctx.repaint();
      },
      onReveal: () => {
        guessed.revealed = true;
        if (ctx.reducedMotion) {
          // reduced motion: the answer is simply there, with no burst of light
          state.reveal = 1;
          ctx.repaint();
        } else ctx.run(() => gsap.to(state, { reveal: 1, duration: 2.6, ease: 'none', onUpdate: ctx.repaint }));
      },
    });
    tl.from(ctx.overlay.querySelector('.kit-guess'), { autoAlpha: 0, duration: 0.7, ease: 'power1.out' }, 0.7);
    ctx.touch({
      ...handle,
      // the answer has arrived and its light has settled: nothing left to watch
      ready: () => state.reveal >= 1,
      demo: (p) => {
        handle.demo(p);
        gsap.getTweensOf(state).forEach((tween) => tween.progress(1));
        ctx.repaint();
      },
    });
  },

  // The two side by side: $2 in Texas, $40 or more in Chicago. Twenty coins for one.
  '1.5': (ctx) => shot(ctx, T15, paint15, { cut: true }),

  // A dotted path draws itself from Texas to the end of the track. The herd appears at its start.
  '1.6': (ctx) => shot(ctx, T16, paint16),

  // Rise straight up above the herd until it becomes a shape on the land.
  '1.7': (ctx) => shot(ctx, T17, paint17, { cut: true }),
};
