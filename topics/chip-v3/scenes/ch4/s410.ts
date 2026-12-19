/**
 * 4.10 to 4.12: the machine, whole.
 * 4.10  Pull out from the mirrors to the housing round them: a machine the length of a bus.
 *       Its three figures. Then it folds into crates, and the crates go into a line of aircraft.
 * 4.11  Who makes it: the machine comes apart into three lit parts, each with its maker's
 *       name, and clicks back together.
 * 4.12  A price tag swings on to it. A pile of money slides up beside it.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, prng, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, rrect, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { during, figures, hairline, plan, serif, settle, size, stage, waiting } from '../kit';
import { APART, bus, machine, TOP, type Part } from './machine';

export const T410 = plan('4.10', { lead: 0.4, tail: 2.6 });
export const T411 = plan('4.11', { lead: 0.4, tail: 1.9 });
export const T412 = plan('4.12', { lead: 0.4, tail: 1.8 });

// ---------------------------------------------------------------- 4.10

const AT = { x: CX, y: 252 };
const PLANES = [290, 800, 1310];
const PLANE_Y = 470;

/** A jumbo jet from the side, nose to the right, about (0, 0); 370 long. */
function jet(c: Ctx, a: number) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= a;
  c.lineJoin = 'round';
  const fill = (g: CanvasGradient | string) => {
    c.fillStyle = g;
    c.fill();
    hairline(c, 0.8, 1.3, CHIP.line);
    c.stroke();
  };
  const skin = c.createLinearGradient(0, -40, 0, 26);
  skin.addColorStop(0, '#3F3DAE');
  skin.addColorStop(0.45, '#232266');
  skin.addColorStop(1, '#101044');
  // the fin and the tailplane
  c.beginPath();
  c.moveTo(-176, -12);
  c.lineTo(-200, -80);
  c.lineTo(-170, -80);
  c.lineTo(-122, -22);
  c.closePath();
  fill('#1B1A5A');
  c.beginPath();
  c.moveTo(-168, -4);
  c.lineTo(-208, -16);
  c.lineTo(-190, -16);
  c.lineTo(-136, -4);
  c.closePath();
  fill('#1B1A5A');
  // the body, with its hump
  c.beginPath();
  c.moveTo(-184, -8);
  c.lineTo(-120, -22);
  c.lineTo(66, -22);
  c.bezierCurveTo(86, -40, 132, -42, 150, -24);
  c.quadraticCurveTo(178, -12, 186, 4);
  c.quadraticCurveTo(170, 22, 140, 22);
  c.lineTo(-110, 22);
  c.quadraticCurveTo(-160, 14, -184, -8);
  c.closePath();
  fill(skin);
  // windows
  c.fillStyle = rgba(CHIP.pale, 0.75);
  for (let x = -104; x <= 126; x += 11.5) c.fillRect(x, -9, 5, 3.4);
  for (let x = 92; x <= 130; x += 11.5) c.fillRect(x, -29, 5, 3.4);
  // the wing and its engines
  for (const [x, y] of [[-6, 30], [-38, 46]] as [number, number][]) {
    rrect(c, x, y, 34, 13, 6);
    fill('#15154E');
  }
  c.beginPath();
  c.moveTo(34, 8);
  c.lineTo(-52, 60);
  c.lineTo(-82, 60);
  c.lineTo(-40, 8);
  c.closePath();
  fill('#2B2A7A');
  c.restore();
}

/** A shipping crate, about (0, 0). */
function crate(c: Ctx, w: number, h: number, a: number) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= a;
  rrect(c, -w / 2, -h / 2, w, h, 5);
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, '#3A39A4');
  g.addColorStop(1, '#17174F');
  c.fillStyle = g;
  c.fill();
  hairline(c, 0.9, 1.4, CHIP.pale);
  c.stroke();
  hairline(c, 0.4, 1.1, CHIP.pale);
  c.beginPath();
  for (const x of [-w / 4, w / 4]) {
    c.moveTo(x, -h / 2);
    c.lineTo(x, h / 2);
  }
  c.stroke();
  c.restore();
}

/** Where each crate starts: a block of six, where the machine stood. */
const CRATES = [0, 1, 2, 3, 4, 5].map((i) => ({ x: AT.x + ((i % 3) - 1) * 250, y: AT.y + (i < 3 ? -62 : 62), plane: i % 3, late: i < 3 ? 0 : 0.35 }));
/**
 * While the shot waits, the loading goes on: crate after crate comes up where the machine
 * stood and goes aboard, one at a time, to each aircraft in turn (there are about 100,000
 * parts to ship). Each comes from nothing and is gone into its aircraft, so the next is
 * simply the next. `stay` is how long a crate stands before it sets off, `ride` how long the
 * way takes; a new one comes every `every` seconds.
 */
const LOADING = { from: 0.3, every: 1.0, stay: 0.5, ride: 1.6, order: [0, 4, 2, 3, 1, 5] };
const wait410 = waiting();

export function paint410(c: Ctx, f: Frame) {
  const { t } = f;
  const [S1, S2, S3] = T410.cues;
  // from close on the mirrors, out to all of it
  const out = seg(t, 0.2, 2.6, ease.io);
  const z = lerp(2.9, 1, out);
  const [fx, fy] = [lerp(TOP.mirrors[0], 0, out), lerp(-16, 0, out)];
  const drawn = seg(t, S1 + 2.2, S1 + 3.4, ease.io);
  const busA = 1 - seg(t, S1 + 5.3, S1 + 6.0);
  const folded = seg(t, S3 + 0.05, S3 + 0.85, ease.io);
  const planes = seg(t, S3 + 0.2, S3 + 1.0, ease.out);
  const fs = size(f, 14, 10.5);
  const facts: [string, string, number][] = [
    ['about 100,000', 'parts', S1 + 4.0],
    ['17 years', 'to develop', S2 + 0.5],
    ['$9 billion', 'to develop', S2 + 1.5],
  ];

  stage(c, f, { glow: 0.6 }, () => {
    c.save();
    c.translate(AT.x - fx * z, AT.y - fy * z);
    c.scale(z, z);
    bus(c, drawn, busA);
    machine(c, { a: 1 - folded, film: f.film });
    c.restore();
    tag(c, 'a bus, for scale', AT.x, AT.y + 198, CHIP.pale, 0.75 * drawn * busA, 'center', fs);

    facts.forEach(([n, what, at], i) => {
      const a = seg(t, at, at + 0.5, ease.out) * (1 - seg(t, S3 - 0.2, S3 + 0.3));
      const x = AT.x + (i - 1) * 400;
      figures(c, n, x, 508 + 10 * (1 - a), size(f, 42, 18), CHIP.ink, a, 'center', 500);
      tag(c, what, x, 540, CHIP.pale, 0.8 * a, 'center', fs);
    });

    // the aircraft, in a line; the crates go aboard
    PLANES.forEach((x) => {
      c.save();
      c.translate(x - 40 * (1 - planes), PLANE_Y);
      jet(c, planes * during(t, S3 + 0.2, T410.seconds + 2, 0.6, 0.1));
      c.restore();
    });
    for (const k of CRATES) {
      const go = seg(t, S3 + 1.0 + k.late, S3 + 2.5 + k.late, ease.io);
      const tx = PLANES[k.plane] + 10;
      const x = lerp(k.x, tx, go);
      const y = lerp(k.y, PLANE_Y, go) - 50 * Math.sin(Math.PI * go) * 0.4;
      const s = lerp(1, 0.3, go);
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      crate(c, 220, 104, folded * (1 - seg(go, 0.86, 1)));
      c.restore();
    }
    // (while the shot waits) the crates that follow, one at a time
    const w = wait410(f) - LOADING.from;
    const whole = LOADING.stay + LOADING.ride;
    for (let n = Math.max(0, Math.ceil((w - whole) / LOADING.every)); w > 0 && n * LOADING.every <= w; n++) {
      const age = w - n * LOADING.every;
      const k = CRATES[LOADING.order[n % LOADING.order.length]];
      const go = seg(age, LOADING.stay, whole, ease.io);
      const tx = PLANES[k.plane] + 10;
      const s = lerp(1, 0.3, go);
      c.save();
      c.translate(lerp(k.x, tx, go), lerp(k.y, PLANE_Y, go) - 50 * Math.sin(Math.PI * go) * 0.4);
      c.scale(s, s);
      crate(c, 220, 104, seg(age, 0, LOADING.stay + 0.1, ease.out) * (1 - seg(go, 0.86, 1)));
      c.restore();
    }
  });
}

// ---------------------------------------------------------------- 4.11

const AT11 = { x: CX, y: 356 };
/**
 * While the shot waits, the machine's three parts go on lighting, one maker's after another's
 * (ASML's body, ZEISS's mirrors, TRUMPF's lasers): each, lit as the shot left it, swells
 * brighter and sinks back as the next begins, round and round.
 */
const TURNS: { order: Part[]; each: number; lasts: number } = { order: ['body', 'mirrors', 'lasers'], each: 1.8, lasts: 2.5 };
const wait411 = waiting();

export function paint411(c: Ctx, f: Frame) {
  const { t } = f;
  const [S1, S2] = T411.cues;
  const end = T411.ends[1];
  const span = end - S2;
  // apart on the second sentence; back together with a click after it
  const apart = seg(t, S2 - 0.2, S2 + 0.8, ease.io) * (1 - seg(t, end + 0.25, end + 0.85, ease.back));
  const whole = during(t, S1 + 0.5, S2 + 0.2, 0.6, 0.5);
  const zeiss = seg(t, S2 + span * 0.22, S2 + span * 0.22 + 0.5, ease.out);
  const trumpf = seg(t, S2 + span * 0.55, S2 + span * 0.55 + 0.5, ease.out);
  const moved = seg(t, S2 - 0.2, S2 + 0.8, ease.io);
  const click = during(t, end + 0.7, end + 1.5, 0.12, 0.6);
  const w = wait411(f) - 0.2;
  /** A part's turn in the round that is going on while the shot waits: 0 to 1 and back. */
  const turn = (part: Part) => {
    const since = w - TURNS.order.indexOf(part) * TURNS.each;
    return since < 0 ? 0 : 0.9 * Math.sin(Math.PI * seg(since % (TURNS.order.length * TURNS.each), 0, TURNS.lasts)) ** 2;
  };
  const lit: Record<Part, number> = {
    lasers: Math.max(whole, 0.8 * trumpf, click) + turn('lasers'),
    mirrors: Math.max(whole, 0.8 * zeiss, click) + turn('mirrors'),
    body: Math.max(whole, 0.8 * moved, click) + turn('body'),
  };
  const fs = size(f, 14, 10.5);
  const name = (part: Part, str: string, sub: string, a: number, big = 0) => {
    const x = AT11.x + lerp(0, TOP[part][0] + APART[part][0] * apart, part === 'body' ? moved : 1);
    const top = AT11.y + TOP[part][1] + APART[part][1] * apart;
    const y = part === 'body' ? lerp(128, top - 62, moved) : top - 62;
    serif(c, str, x, y, size(f, lerp(46, 66, big), 20), CHIP.hot, a, 'center', 480);
    tag(c, sub, x, y + lerp(34, 44, big), CHIP.pale, 0.85 * a, 'center', fs);
  };

  stage(c, f, { glow: 0.6 + 0.2 * click }, () => {
    c.save();
    c.translate(AT11.x, AT11.y);
    machine(c, { apart, lit, film: f.film });
    c.restore();
    name('body', 'ASML', 'the Netherlands', seg(t, S1 + 1.6, S1 + 2.2, ease.out), 1 - moved);
    name('mirrors', 'ZEISS', 'mirrors · Germany', zeiss);
    name('lasers', 'TRUMPF', 'lasers · Germany', trumpf);
  });
}

// ---------------------------------------------------------------- 4.12

const AT12 = { x: 850, y: 318, s: 0.9 };
const HOOK = { x: AT12.x + 372 * AT12.s, y: AT12.y - 96 * AT12.s };
const PILE = { x: 246, y: 438 };
/** While the shot waits, the price tag goes on swinging on its string, a little, as a hanging thing does. */
const wait412 = waiting();

function priceTag(c: Ctx, f: Frame, a: number) {
  const w = 318;
  const h = 104;
  c.save();
  c.globalAlpha *= a;
  // the string
  hairline(c, 0.9, 1.5, CHIP.pale);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(34, 0);
  c.stroke();
  c.translate(20, 0);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(26, -h / 2);
  c.lineTo(w, -h / 2);
  c.lineTo(w, h / 2);
  c.lineTo(26, h / 2);
  c.closePath();
  c.fillStyle = '#ECEAFF';
  c.fill();
  c.beginPath();
  c.arc(24, 0, 6, 0, TAU);
  c.fillStyle = '#17174F';
  c.fill();
  serif(c, 'hundreds of millions', 172, -6, size(f, 29, 15), '#14133F', 1, 'center', 520);
  tag(c, 'of dollars', 172, 28, '#2B2A7A', 1, 'center', size(f, 14, 10.5));
  c.restore();
}

/** One bundle of notes, about its middle. */
function bundle(c: Ctx, w: number, h: number) {
  rrect(c, -w / 2, -h / 2, w, h, 3);
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, '#6E6AE0');
  g.addColorStop(1, '#34339A');
  c.fillStyle = g;
  c.fill();
  hairline(c, 0.85, 1.1, CHIP.pale);
  c.stroke();
  c.fillStyle = rgba(CHIP.pale, 0.8);
  c.fillRect(-8, -h / 2, 16, h);
}

export function paint412(c: Ctx, f: Frame) {
  const { t } = f;
  const S2 = T412.cues[1];
  // the tag swings in and settles, hanging from the corner
  const since = t - 0.7;
  const w = wait412(f);
  const swing = (since < 0 ? -1.5 : 0.16 - 1.66 * Math.exp(-since * 2.1) * Math.cos(since * 5.2)) + 0.05 * settle(w, 2.5) * Math.sin(w * 1.8);
  const tagA = seg(t, 0.6, 0.9);
  const slide = seg(t, S2 + 0.2, S2 + 2.5, ease.out);
  const rnd = prng(41);

  stage(c, f, { glow: 0.6 }, () => {
    c.save();
    c.translate(AT12.x, AT12.y);
    c.scale(AT12.s, AT12.s);
    machine(c, { film: f.film, lit: 0.25 * during(t, 0.9, 2.6, 0.3, 1) });
    c.restore();
    c.save();
    c.translate(HOOK.x, HOOK.y);
    c.rotate(swing);
    priceTag(c, f, tagA);
    c.restore();
    glow(c, HOOK.x, HOOK.y, 14, CHIP.hot, 0.7 * tagA);

    // the money: a pile of bundles, sliding up
    if (slide > 0) {
      c.save();
      c.translate(lerp(-360, PILE.x, slide), PILE.y);
      c.globalAlpha = clamp(slide * 3);
      glow(c, 0, -60, 260, CHIP.violet, 0.35);
      for (let row = 0; row < 6; row++) {
        const n = 6 - row;
        for (let i = 0; i < n; i++) {
          c.save();
          c.translate((i - (n - 1) / 2) * 76 + (rnd() - 0.5) * 8, -row * 27);
          c.rotate((rnd() - 0.5) * 0.05);
          bundle(c, 70, 24);
          c.restore();
        }
      }
      c.restore();
    }
  });
}
