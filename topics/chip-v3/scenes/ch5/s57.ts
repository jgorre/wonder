/**
 * 5.7 to 5.10: who can do it.
 * 5.7   Two factories, Samsung and TSMC, with the same machine above each. Samsung's lights
 *       first; a flag goes up.
 * 5.8   Two wafers, tested. Samsung's: mostly red, a few green. TSMC's: mostly green.
 * 5.9   The TSMC factory glows, and nearly every advanced AI chip lights as it flows out.
 * 5.10  The finished wafer, full of chips. One glows, then dims, waiting.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, prng, rgba, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, rrect, tag } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { during, hairline, handover, plan, serif, settle, size, stage, stroke, waiting } from '../kit';
import { machine } from '../ch4/machine';
import { DIES, fab, FAB, wafer, WAFER } from '../symbols';
import { BAD, GOOD } from './s55';

export const T57 = plan('5.7', { lead: 0.4, tail: 1.8 });
export const T58 = plan('5.8', { lead: 0.4, tail: 2.0 });
export const T59 = plan('5.9', { lead: 0.4, tail: 2.2 });
export const T510 = plan('5.10', { lead: 0.4, tail: 2.2 });

const LEFT = 430;
const RIGHT = 1170;

// ---------------------------------------------------------------- 5.7

const GROUND = 452;

function flag(c: Ctx, x: number, y: number, up: number, film: number) {
  if (up <= 0) return;
  const pole = 104;
  hairline(c, 0.9 * clamp(up * 4), 2, CHIP.pale);
  stroke(c, x, y, x, y - pole);
  const fy = y - 30 - (pole - 34) * ease.io(up);
  c.beginPath();
  c.moveTo(x, fy);
  for (let i = 0; i <= 10; i++) c.lineTo(x + i * 5.6, fy + 3.5 * Math.sin(i * 0.7 - film * 3) * (i / 10));
  for (let i = 10; i >= 0; i--) c.lineTo(x + i * 5.6, fy + 30 + 3.5 * Math.sin(i * 0.7 - film * 3) * (i / 10));
  c.closePath();
  c.fillStyle = rgba(CHIP.hot, 0.95);
  c.fill();
  glow(c, x + 28, fy + 15, 60, CHIP.violet, 0.6 * up);
}

export function paint57(c: Ctx, f: Frame) {
  const { t } = f;
  const S1 = T57.cues[0];
  const shown = seg(t, 0.1, 0.9, ease.out);
  // the same machine in each
  const tools = seg(t, S1 + 0.5, S1 + 1.3, ease.out);
  const same = during(t, S1 + 1.5, S1 + 3.2, 0.4, 0.6);
  // then: Samsung first
  const first = seg(t, S1 + 5.0, S1 + 5.9, ease.io);
  const up = seg(t, S1 + 5.9, S1 + 7.2);
  const fs = size(f, 14, 10.5);
  const side = (x: number, name: string, lit: number) => {
    c.save();
    c.translate(x, 196);
    c.scale(0.4, 0.4);
    machine(c, { a: tools, lit: 0.7 * same, film: f.film });
    c.restore();
    hairline(c, 0.35 * tools, 1.2, CHIP.line);
    c.setLineDash([3, 7]);
    stroke(c, x, 254, x, GROUND - FAB.h - FAB.tooth - 8);
    c.setLineDash([]);
    c.save();
    c.translate(x, GROUND);
    fab(c, 1, lit, shown);
    c.restore();
    serif(c, name, x, GROUND + 58, size(f, 40, 18), CHIP.ink, shown, 'center', 460);
  };

  stage(c, f, { glow: 0.55 }, () => {
    side(LEFT, 'Samsung', 0.22 + 0.78 * first);
    side(RIGHT, 'TSMC', 0.22);
    tag(c, 'the same machines', CX, 202, CHIP.pale, 0.85 * same, 'center', fs);
    flag(c, LEFT + FAB.w / 2 - 20, GROUND - FAB.h, up, f.film);
  });
}

// ---------------------------------------------------------------- 5.8

const R8 = 186;
const K8 = R8 / WAFER.r;
/** Which chips work. Samsung's: 20 of the 112, fewer than one in five. TSMC's: all but a few near the rim. */
const FATE = (() => {
  const rnd = prng(5);
  const order = DIES.map((_, i) => i).sort(() => rnd() - 0.5);
  const samsung = new Set(order.slice(0, 20));
  const rim = DIES.map((d, i) => ({ i, far: Math.hypot(d.x, d.y) + rnd() * 70 })).sort((a, b) => b.far - a.far);
  const tsmc = new Set(DIES.map((_, i) => i));
  for (const r of rim.slice(0, 13)) tsmc.delete(r.i);
  return { samsung, tsmc };
})();

/**
 * While 5.8 waits, customers keep choosing TSMC: the same lights, on the same paths, go on
 * crossing to its wafer one after another, each coming from nothing and ending in nothing.
 */
const wait58 = waiting();
const CUSTOMERS = 22;
const CHOOSES = 0.4;
const CROSSING = 1.6;

export function paint58(c: Ctx, f: Frame) {
  const { t } = f;
  const w = wait58(f);
  const [S1, S2] = T58.cues;
  const shown = seg(t, 0.1, 0.9, ease.out);
  // the test passes over each wafer: every chip shows what it is
  const test = (from: number) => lerp(-WAFER.r - 30, WAFER.r + 30, seg(t, from, from + 2.2));
  const chosen = seg(t, S2 + 0.4, S2 + 1.6, ease.io);
  const fs = size(f, 14, 10.5);
  const one = (x: number, name: string, good: Set<number>, from: number, a: number) => {
    const edge = test(from);
    c.save();
    c.translate(x, 292);
    wafer(c, {
      r: R8,
      a: shown * a,
      lit: 0.6,
      gleam: 0.3,
      dies: 1,
      tint: (d) => {
        const known = clamp((edge - d.x) / 30);
        if (known <= 0) return null;
        const i = DIES.indexOf(d);
        return good.has(i) ? rgba(GOOD, 0.9 * known) : rgba(BAD, 0.6 * known);
      },
    });
    // the test itself: a line of light crossing
    if (edge > -WAFER.r - 20 && edge < WAFER.r + 20) {
      const half = Math.sqrt(Math.max(0, WAFER.r ** 2 - edge ** 2)) * K8;
      hairline(c, 0.9, 2, CHIP.hot);
      stroke(c, edge * K8, -half, edge * K8, half);
      glow(c, edge * K8, 0, 40, CHIP.hot, 0.5);
    }
    c.restore();
    serif(c, name, x, 292 + R8 + 60, size(f, 40, 18), CHIP.ink, shown * a, 'center', 460);
  };

  stage(c, f, { glow: 0.55 }, () => {
    glow(c, RIGHT, 292, 330, GOOD, 0.14 * chosen);
    one(LEFT, 'Samsung', FATE.samsung, S1 + 0.9, 1 - 0.5 * chosen);
    one(RIGHT, 'TSMC', FATE.tsmc, S1 + 1.5, 1);
    // the key
    const key = seg(t, S1 + 2.6, S1 + 3.2);
    const ky = 300;
    for (const [col, str, dy] of [[GOOD, 'works', -16], [BAD, 'does not', 16]] as [string, string, number][]) {
      c.fillStyle = rgba(col, 0.9 * key);
      c.fillRect(CX - 46, ky + dy - 8, 14, 14);
      tag(c, str, CX - 22, ky + dy + 4, CHIP.pale, 0.85 * key, 'left', fs);
    }
    // customers: lights that go to TSMC
    if (chosen > 0) {
      const rnd = prng(9);
      for (let i = 0; i < CUSTOMERS; i++) {
        const since = w - 0.3 - i * CHOOSES;
        const p = since > 0 ? ease.io(clamp((since % (CUSTOMERS * CHOOSES)) / CROSSING)) : clamp(seg(t, S2 + 0.3 + i * 0.07, S2 + 1.5 + i * 0.07, ease.io));
        const x0 = lerp(520, 1080, rnd());
        const tx = RIGHT + (rnd() - 0.5) * 240;
        const ty = 292 + (rnd() - 0.5) * 240;
        if (p <= 0 || p >= 1) continue;
        const x = lerp(x0, tx, p);
        const y = lerp(620, ty, p) - 60 * Math.sin(Math.PI * p);
        glow(c, x, y, 24, CHIP.hot, Math.sin(Math.PI * p));
      }
    }
  });
}

// ---------------------------------------------------------------- 5.9

const FAB9 = { x: 400, y: 440, s: 1.15 };
const DOOR = { x: FAB9.x + (FAB.w / 2) * FAB9.s, y: FAB9.y - 46 };
const COLS = 10;
const ROWS = 6;
const FIELD = { x: 880, y: 118, dx: 62, dy: 62, chip: 40 };
/** The few that come from somewhere else. */
const ELSEWHERE = new Set([17, 38, 52]);

/** A small finished chip. */
function chip(c: Ctx, x: number, y: number, s: number, lit: number, a = 1) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= a;
  if (lit > 0) glow(c, x, y, s * 1.2, CHIP.violet, 0.6 * lit);
  rrect(c, x - s / 2, y - s / 2, s, s, s * 0.14);
  c.fillStyle = rgba(lit > 0 ? '#3A39A4' : '#15154E', 1);
  c.fill();
  hairline(c, 0.35 + 0.6 * lit, 1.2, lit > 0.5 ? CHIP.hot : CHIP.line);
  c.stroke();
  rrect(c, x - s * 0.26, y - s * 0.26, s * 0.52, s * 0.52, 2);
  c.fillStyle = rgba(CHIP.hot, 0.12 + 0.8 * lit);
  c.fill();
  c.restore();
}

/**
 * While 5.9 waits, the chips keep flowing out: a light leaves the factory door for one chip,
 * then another for the next, in no order, the way the first ones went.
 */
const wait59 = waiting();
const FLOWS = 0.3;
const FLIGHT = 1.2;
const OUT = (() => {
  const rnd = prng(59);
  return Array.from({ length: COLS * ROWS }, (_, i) => i)
    .filter((i) => !ELSEWHERE.has(i))
    .map((i) => ({ i, k: rnd() }))
    .sort((a, b) => a.k - b.k)
    .map((o) => o.i);
})();
const TURN_OF = new Map(OUT.map((i, n) => [i, n]));

export function paint59(c: Ctx, f: Frame) {
  const { t } = f;
  const w = wait59(f);
  const [S1, S2] = T59.cues;
  const shown = seg(t, 0.1, 0.9, ease.out);
  // not the machine: it dims. The factory: it glows.
  const dim = seg(t, S1 + 0.7, S1 + 1.5, ease.io);
  const lit = seg(t, S2 - 0.2, S2 + 1.4, ease.io);
  const field = seg(t, S2 + 0.2, S2 + 1.0, ease.out);
  const fs = size(f, 14, 10.5);

  stage(c, f, { glow: 0.55 + 0.25 * lit }, () => {
    c.save();
    c.translate(FAB9.x, 170);
    c.scale(0.42, 0.42);
    machine(c, { a: shown * lerp(1, 0.28, dim), lit: 0.6 * (1 - dim), film: f.film });
    c.restore();
    c.save();
    c.translate(FAB9.x, FAB9.y);
    c.scale(FAB9.s, FAB9.s);
    glow(c, 0, -60, 330, CHIP.violet, 0.5 * lit);
    fab(c, FAB9.s, 0.25 + 0.75 * lit, shown);
    c.restore();
    serif(c, 'TSMC', FAB9.x, FAB9.y + 62, size(f, 44, 18), CHIP.ink, shown, 'center', 460);

    // the chips: nearly every one of them comes from here
    tag(c, 'the most advanced AI chips', FIELD.x + ((COLS - 1) * FIELD.dx) / 2, FIELD.y - 44, CHIP.pale, 0.8 * field, 'center', fs);
    for (let i = 0; i < COLS * ROWS; i++) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const x = FIELD.x + col * FIELD.dx;
      const y = FIELD.y + row * FIELD.dy;
      const from = S2 + 0.9 + (col + row * 0.6) * 0.16;
      const fly = ELSEWHERE.has(i) ? 0 : seg(t, from, from + 0.9, ease.io);
      chip(c, x, y, FIELD.chip, seg(fly, 0.9, 1), field);
      // (while it waits: this chip's turn comes round again)
      const since = w - 0.3 - (TURN_OF.get(i) ?? 0) * FLOWS;
      const more = since > 0 && TURN_OF.has(i) ? ease.io(clamp((since % (OUT.length * FLOWS)) / FLIGHT)) : 0;
      const going = fly > 0 && fly < 1 ? fly : more;
      if (going > 0 && going < 1) {
        const px = lerp(DOOR.x, x, going);
        const py = lerp(DOOR.y, y, going) - 30 * Math.sin(Math.PI * going);
        glow(c, px, py, 20, CHIP.hot, 0.9 * Math.sin(Math.PI * going));
        c.strokeStyle = rgba(CHIP.pale, 0.3 * Math.sin(Math.PI * going));
        c.lineWidth = 1.2;
        stroke(c, DOOR.x, DOOR.y, px, py);
      }
    }
  });
}

// ---------------------------------------------------------------- 5.10

const AT10 = { x: CX, y: 306, r: 214 };
const ONE = DIES.reduce((best, d) => (Math.hypot(d.x - 15, d.y - 15) < Math.hypot(best.x - 15, best.y - 15) ? d : best), DIES[0]);

/**
 * While 5.10 waits, the one chip goes on waiting: the same slow, dim pulse it settled into,
 * breathing a little deeper so it can be seen, about the level 6.1 finds it at.
 */
const wait510 = waiting();
/** 6.1 cuts in on this wafer. The chip's light, as the cut finds it, is here for it to take. */
export const chip510 = handover<number>();

export function paint510(c: Ctx, f: Frame) {
  const { t } = f;
  const w = wait510(f);
  const deeper = settle(w, 2.5);
  const [S1, S2] = T510.cues;
  const shown = seg(t, 0.1, 1.2, ease.out);
  const gleam = seg(t, S1 + 0.3, S1 + 3.2, ease.io);
  // one chip: it glows, then dims, and waits
  const glows = seg(t, S2 + 0.2, S2 + 1.0, ease.out);
  const dims = seg(t, S2 + 2.0, S2 + 3.2, ease.io);
  const power = glows * lerp(1, lerp(0.3, 0.32, deeper) + lerp(0.08, 0.12, deeper) * Math.sin((t + w) * 1.6), dims);
  chip510.leave(f, power);
  const k = AT10.r / WAFER.r;

  stage(c, f, { glow: 0.6 }, () => {
    c.save();
    c.translate(AT10.x, AT10.y);
    wafer(c, {
      r: AT10.r,
      a: shown,
      lit: 0.8,
      gleam,
      dies: (d) => (d === ONE ? 1 + power : lerp(1.25, 0.8, glows) + 0.4 * Math.max(0, 1 - Math.abs((d.x + d.y) / 300 - lerp(-1.6, 1.6, gleam)) * 3)),
      tint: (d) => (d === ONE && power > 0 ? rgba(CHIP.hot, 0.2 + 0.75 * power) : null),
    });
    c.restore();
    glow(c, AT10.x + ONE.x * k, AT10.y + ONE.y * k, 70, CHIP.hot, 0.75 * power);
  });
}
