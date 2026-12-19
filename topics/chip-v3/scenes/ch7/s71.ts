/**
 * Chapter 7: the turn. The chain of five stations from 1.7 comes back.
 * 7.1  It lights one station at a time, and over each its key image: the blueprint, the
 *      wafer made from sand, the light from exploding tin, the layers, the towers of memory.
 * 7.2  The chain falls back in to one point, and the point opens into the chat: the end of
 *      1.1, run backwards.
 * 7.3  The five stations spread across the globe, joined by threads of light. The places are
 *      abstract on purpose: the script names none.
 * 7.4  The chain again, and beyond its last station a sixth that is only an outline, blinking.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { circle, ease, hexMix, lerp, prng, rgba, seg, type Ctx } from '../../../../src/engine/draw';
import { camera, glow, haze, rrect, tag } from '../../../../src/engine/house';
import { STATION_NAMES } from '../../parts';
import { CHIP, CX, CY, spark } from '../../look';
import { paint11, T11 } from '../ch1/s11';
import { globe } from '../ch1/s12';
import { chain, CHAIN, GLYPHS } from '../ch1/s17';
import { plasma, tinDrop } from '../ch4/parts';
import { chatBreath, chatGlow } from '../ch6/s62';
import { diorama, T63 } from '../ch6/towers';
import { handover, hairline, onward, plan, size, stage, stroke, waiting, WARM } from '../kit';
import { wafer } from '../symbols';

const { xs: XS, y: Y, r: R } = CHAIN;

// ---------------------------------------------------------------- 7.1

export const T71 = plan('7.1', { lead: 0.4, tail: 1.7 });
/** In 7.1 the chain sits this much lower, to leave room for the key images over it. */
const DOWN = 122;
const IMAGE_Y = 196;

const GRAINS = (() => {
  const rand = prng(71);
  return Array.from({ length: 16 }, () => ({ x: -92 + rand() * 62, y: -78 + rand() * 60, r: 1.2 + rand() * 1.3, ph: rand() * 6.3 }));
})();

/** The layers: each a row of wires, [x, width], fewer and wider the higher it lies. */
const STRATA = (() => {
  const rand = prng(74);
  return Array.from({ length: 10 }, (_, i) => {
    const n = Math.round(22 - i * 1.9);
    const pitch = 184 / n;
    const row: [number, number][] = [];
    for (let k = 0; k < n; k++) {
      // a wire here and there runs on into the next
      const join = rand() < 0.3 && k < n - 1;
      row.push([-92 + k * pitch, join ? pitch * 1.72 : pitch * 0.72]);
      if (join) k++;
    }
    return row;
  });
})();

/** Each station's key image, drawn about (0, 0) in a box some 210 wide and 180 tall. */
const IMAGES: ((c: Ctx, f: Frame) => void)[] = [
  // a blueprint for an army of switches
  (c) => {
    rrect(c, -94, -64, 188, 128, 6);
    const paper = c.createLinearGradient(0, -64, 0, 64);
    paper.addColorStop(0, '#20218A');
    paper.addColorStop(1, '#131460');
    c.fillStyle = paper;
    c.fill();
    hairline(c, 0.75, 1.3);
    c.stroke();
    c.strokeStyle = rgba(CHIP.pale, 0.14);
    c.lineWidth = 1;
    c.beginPath();
    for (let x = -70.5; x < 94; x += 23.5) {
      c.moveTo(x, -64);
      c.lineTo(x, 64);
    }
    for (let y = -40.5; y < 64; y += 23.5) {
      c.moveTo(-94, y);
      c.lineTo(94, y);
    }
    c.stroke();
    c.fillStyle = rgba(CHIP.hot, 0.9);
    for (let j = 0; j < 13; j++) for (let i = 0; i < 21; i++) c.fillRect(-80 + i * 8 - 0.9, -48 + j * 8 - 0.9, 1.8, 1.8);
  },
  // sand, purified beyond belief
  (c, f) => {
    c.save();
    c.translate(14, 10);
    wafer(c, { r: 64, lit: 1, gleam: 0.46 });
    c.restore();
    for (const g of GRAINS) {
      const a = 0.65 + 0.35 * Math.sin(f.film * 1.3 + g.ph);
      glow(c, g.x, g.y, 7, WARM.amber, 0.55 * a);
      c.fillStyle = rgba(WARM.gold, a);
      circle(c, g.x, g.y, g.r);
      c.fill();
    }
  },
  // light from exploding tin
  (c, f) => {
    tinDrop(c, -92, 0, 6.5, 0, 0.4, 0.55);
    tinDrop(c, -62, 0, 6.5, 0, 0.8, 0.9);
    c.save();
    c.translate(12, 0);
    c.scale(0.36, 0.36);
    plasma(c, 0, 0, 1, f.film);
    c.restore();
  },
  // dozens of near-perfect layers
  (c) => {
    // the wafer's own silicon, then layer on layer: fine at the bottom, coarser towards the top
    c.fillStyle = '#1B1B5E';
    c.fillRect(-92, 56, 184, 9);
    hairline(c, 0.6, 1.2);
    stroke(c, -92, 56, 92, 56);
    let y = 52;
    STRATA.forEach((row, i) => {
      const h = 4.5 + i * 0.75;
      y -= h;
      c.fillStyle = rgba(i < 3 ? CHIP.violet : hexMix(CHIP.blue, CHIP.hot, i / (STRATA.length - 1)), i < 3 ? 0.95 : 0.9);
      for (const [x, w] of row) c.fillRect(x, y, w, h);
      y -= 3.2;
    });
  },
  // towers of memory
  (c, f) => {
    c.save();
    c.translate(0, 34);
    c.scale(0.3, 0.3);
    c.translate(-800, -418);
    diorama(c, f.k, T63.key + f.film, f.life);
    c.restore();
  },
];

/** The key images over the chain: `shown(i)` 0..1, `lit(i)` how brightly each stands just now. */
function images(c: Ctx, f: Frame, shown: (i: number) => number, lit: (i: number) => number, down: number) {
  XS.forEach((x, i) => {
    const s = shown(i);
    if (s <= 0.003) return;
    c.save();
    c.globalAlpha = s * lerp(0.5, 1, lit(i));
    // a thread from the image down to its station
    hairline(c, 0.4, 1, CHIP.line);
    stroke(c, x, IMAGE_Y + 98, x, Y + down - R - 8);
    c.translate(x, IMAGE_Y + 12 * (1 - s));
    IMAGES[i](c, f);
    c.restore();
  });
}

const heat71 = (t: number, i: number) => {
  const on = seg(t, T71.cues[i] - 0.1, T71.cues[i] + 0.45, ease.out);
  const passed = i < 4 ? seg(t, T71.cues[i + 1] - 0.1, T71.cues[i + 1] + 0.6) : 0;
  return on * (1 - 0.62 * passed);
};

/**
 * While 7.1 waits, the light goes on down the chain, a station at a time: it leaves the last
 * station for the first and comes round again, each station and its image burning up as the
 * one before sinks back. It sets off from where the shot ended (the last station alight), from
 * a standstill.
 */
const TURN = 1.9;
const wait71 = waiting();
/** How brightly station `i` burns when the light is at `at` (4 is the last station; 5 is the first again). */
const round71 = (at: number, i: number) => {
  let d = (((at - i) % 5) + 5) % 5;
  if (d > 2.5) d -= 5;
  return 0.38 + 0.62 * (Math.abs(d) < 1 ? Math.cos((Math.PI * d) / 2) ** 2 : 0);
};
/** How each station burned when the viewer moved on: 7.2 cuts in on this chain, and lets it settle. */
const heats71 = handover<number[]>();

export function paint71(c: Ctx, f: Frame) {
  const { t } = f;
  const w = wait71(f);
  const at = 4 + (w - (1 - Math.exp(-w))) / TURN;
  const heat = (i: number) => (w > 0 ? round71(at, i) : heat71(t, i));
  heats71.leave(f, XS.map((_, i) => heat(i)));
  stage(c, f, { glow: 0.55 }, () => {
    c.save();
    c.translate(0, DOWN);
    c.globalAlpha = seg(t, 0, 0.7, ease.out);
    chain(c, f, 1, () => 1, heat);
    c.restore();
    images(c, f, (i) => seg(t, T71.cues[i], T71.cues[i] + 0.7, ease.out), heat, DOWN);
  });
}

// ---------------------------------------------------------------- 7.2

export const T72 = plan('7.2', { lead: 0.4, tail: 2.4 });
/** The chain falls in between these two moments; then the point opens into the chat. */
const FOLD: [number, number] = [0.5, 1.9];
const OPEN: [number, number] = [1.9, 3.5];
/** How much of 1.1's fall is run backwards. */
const REWIND = 0.74;

/** While 7.2 waits, the chat it opened into glows on: the light it came out of swells and sinks round it. */
const wait72 = waiting();

export function paint72(c: Ctx, f: Frame) {
  const { t } = f;
  const fold = seg(t, FOLD[0], FOLD[1], ease.io);
  // (if 7.1's light was part-way round the chain when the viewer moved on, the chain settles from there)
  const was = heats71.take(f);
  const settled = seg(t, 0, 0.6, ease.io);
  const point = () => {
    c.save();
    c.translate(0, lerp(DOWN, CY - Y, fold));
    chain(c, f, 1 - fold, () => 1 - seg(t, FOLD[0], FOLD[0] + 0.8), (i) => (was ? lerp(was[i], 0.38, settled) : 0.38) * (1 - fold));
    c.restore();
  };
  if (t < OPEN[0]) {
    stage(c, f, { glow: 0.55 }, () => {
      point();
      images(c, f, () => 1 - seg(t, 0.1, 0.7), (i) => (was ? was[i] : i === 4 ? 1 : 0.38), DOWN);
    });
    return;
  }
  // the end of 1.1, backwards: the bead of light opens into the question and its answer
  const T = T11();
  paint11(c, { ...f, t: T.fall + 0.001 + REWIND * (1 - seg(t, OPEN[0], OPEN[1], ease.out)) });
  const over = 1 - seg(t, OPEN[0], OPEN[0] + 0.35);
  if (over > 0)
    camera(c, f.film, () => {
      c.save();
      c.globalAlpha = over;
      point();
      c.restore();
    });
  chatGlow(c, f, chatBreath(wait72(f)));
}

// ---------------------------------------------------------------- 7.3

export const T73 = plan('7.3', { lead: 0.4, tail: 1.9 });
const GLOBE = { x: CX, y: 322, r: 238 };
/** Where each station comes to rest on the globe. */
const SPOTS: [number, number][] = [
  [668, 226],
  [898, 196],
  [982, 352],
  [826, 476],
  [644, 404],
];
const LINKS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 0],
  [0, 2],
  [1, 3],
];
const SMALL = 0.6;

/** One station of the chain, anywhere and at any size: the same disc, ring and sign as 1.7's. */
function station(c: Ctx, f: Frame, x: number, y: number, s: number, i: number, h: number, a = 1) {
  if (a <= 0.003) return;
  const r = R * s;
  c.save();
  c.globalAlpha *= a;
  haze(c, x, y, r * 2.6, r * 2.6, CHIP.violet, 0.2 + 0.3 * h);
  glow(c, x, y, r * 1.5, CHIP.blue, 0.3 + 0.35 * h);
  c.fillStyle = rgba('#0B0C30', 0.92);
  circle(c, x, y, r);
  c.fill();
  c.save();
  c.shadowColor = rgba(CHIP.violet, 0.9);
  c.shadowBlur = (10 + 16 * h) * f.k;
  hairline(c, 0.62 + 0.38 * h, 1.5 + 0.7 * h);
  circle(c, x, y, r);
  c.stroke();
  c.restore();
  c.translate(x, y);
  c.scale(s, s);
  hairline(c, 0.72 + 0.28 * h, 1.5 / Math.max(s, 0.75));
  GLYPHS[i](c);
  c.restore();
}

/** A thread between two spots, bowed a little; `u` of it drawn. Returns the point `at` along it. */
function thread(c: Ctx, a: [number, number], b: [number, number], u: number, alpha: number) {
  const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.18;
  const my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.18;
  const at = (v: number): [number, number] => [(1 - v) ** 2 * a[0] + 2 * v * (1 - v) * mx + v * v * b[0], (1 - v) ** 2 * a[1] + 2 * v * (1 - v) * my + v * v * b[1]];
  if (u > 0 && alpha > 0.003) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.shadowColor = rgba(CHIP.violet, 0.9);
    c.shadowBlur = 12;
    hairline(c, alpha, 1.5, CHIP.pale);
    c.beginPath();
    const N = 28;
    for (let n = 0; n <= N; n++) {
      const p = at((u * n) / N);
      if (n) c.lineTo(...p);
      else c.moveTo(...p);
    }
    c.stroke();
    c.restore();
  }
  return at;
}

/** 7.3's clock runs on while it waits: the world goes on arguing, each station pulling on its threads in its turn. */
const clock73 = onward();

export function paint73(c: Ctx, f: Frame) {
  const t = clock73(f);
  const [S1, S2, S3] = T73.cues;
  const world = seg(t, 0.7, 2.0, ease.out);
  const fs = size(f, 14.5, 10.5);
  const joined = S1 + 2.7;
  /** "The world argues": each station pulls in its turn. */
  const argue = seg(t, S3, S3 + 0.8);
  const pull = (i: number) => argue * Math.max(0, Math.cos(2 * Math.PI * ((t - S3) * 0.3 - i / 5))) ** 3;

  stage(c, f, { glow: 0.6, intensity: 0.36 }, () => {
    if (world > 0) {
      haze(c, GLOBE.x, GLOBE.y, GLOBE.r * 1.9, GLOBE.r * 1.9, CHIP.violet, 0.22 * world);
      globe(c, [GLOBE.x, GLOBE.y - GLOBE.r], GLOBE.r, 0, 1, world);
    }
    // the chain's own line and names, until the stations leave it
    const row = 1 - seg(t, 0.8, 1.5);
    if (row > 0) {
      const line = c.createLinearGradient(XS[0] - 90, 0, XS[4] + 90, 0);
      line.addColorStop(0, rgba(CHIP.line, 0));
      line.addColorStop(0.12, rgba(CHIP.line, 0.5 * row));
      line.addColorStop(0.88, rgba(CHIP.line, 0.5 * row));
      line.addColorStop(1, rgba(CHIP.line, 0));
      c.strokeStyle = line;
      c.lineWidth = 1.2;
      stroke(c, XS[0] - 90, Y, XS[4] + 90, Y);
    }
    const at = XS.map((x, i): [number, number, number] => {
      const go = seg(t, 1.0 + i * 0.12, 2.6 + i * 0.12, ease.io);
      return [lerp(x, SPOTS[i][0], go), lerp(Y, SPOTS[i][1], go), lerp(1, SMALL, go)];
    });
    // the threads: drawn one after another, then light runs along them
    LINKS.forEach(([a, b], j) => {
      const u = seg(t, joined + j * 0.22, joined + 0.9 + j * 0.22, ease.io);
      if (u <= 0) return;
      const tense = Math.max(pull(a), pull(b));
      const along = thread(c, SPOTS[a], SPOTS[b], u, lerp(0.6, 0.22 + 0.75 * tense, argue));
      const run = seg(t, S2 - 0.2, S2 + 0.5) * (1 - argue);
      if (run > 0) {
        const v = (t * 0.42 + j * 0.37) % 1;
        const [x, y] = along(j % 2 ? 1 - v : v);
        const a2 = run * Math.sin(Math.PI * v) ** 0.6;
        glow(c, x, y, 16, CHIP.pale, 0.8 * a2);
        glow(c, x, y, 5, CHIP.hot, a2);
      }
    });
    at.forEach(([x, y, s], i) => {
      station(c, f, x, y, s, i, Math.max(0.35 * (1 - argue), pull(i)));
      tag(c, STATION_NAMES[i], x, Y + R + 34 + fs * 0.4, CHIP.pale, 0.7 * row * seg(t, 0, 0.5), 'center', fs);
    });
  });
}

// ---------------------------------------------------------------- 7.4

export const T74 = plan('7.4', { lead: 0.4, tail: 2.8 });
/** Where the sixth station stands, on the chain's own scale. */
const SIXTH = XS[4] + (XS[4] - XS[3]);
const BLINK = 0.55;

/** 7.4's clock runs on while it waits: the sixth station goes on blinking, at the same slow beat. */
const clock74 = onward();

export function paint74(c: Ctx, f: Frame) {
  const t = clock74(f);
  const [S1, S2, , S4, S5, S6] = T74.cues;
  // the chain makes room
  const fit = seg(t, S1 + 0.1, S1 + 1.5, ease.io);
  const s = lerp(1, 0.86, fit);
  const mid = lerp(CX, (XS[0] + SIXTH) / 2, fit);
  const ext = seg(t, S1 + 0.6, S1 + 1.7, ease.io);
  const sixth = seg(t, S1 + 1.3, S1 + 2.0, ease.out);
  // a light runs the chain, as far as the chain goes
  const GAP = SIXTH - R - 46;
  const run = seg(t, S2, S4 + 1.2, ease.io);
  const enter = seg(t, S6 + 0.5, S6 + 2.0, ease.io);
  const rx = lerp(lerp(XS[0], GAP, run), SIXTH, enter);
  const sure = seg(t, S5, S5 + 0.8);

  stage(c, f, { glow: 0.55 + 0.2 * enter }, () => {
    c.save();
    c.translate(CX, Y + 34);
    c.scale(s, s);
    c.translate(-mid, -Y);
    c.globalAlpha = seg(t, 0, 0.7, ease.out);
    chain(c, f, 1, () => 1, (i) => 0.32 + (run > 0 && enter < 1 ? 0.68 * Math.exp(-(((rx - XS[i]) / 95) ** 2)) * seg(run, 0, 0.04) : 0));
    // the chain goes on
    if (ext > 0) {
      const from = XS[4] + R + 6;
      const line = c.createLinearGradient(from, 0, SIXTH - R, 0);
      line.addColorStop(0, rgba(CHIP.line, 0.5));
      line.addColorStop(1, rgba(CHIP.line, 0.75));
      c.strokeStyle = line;
      c.lineWidth = 1.2;
      stroke(c, from, Y, lerp(from, SIXTH - R - 6, ext), Y);
    }
    // the sixth station: only an outline, blinking
    if (sixth > 0) {
      const blink = 0.5 + 0.5 * Math.sin(2 * Math.PI * BLINK * (t - S1 - 1.3) - Math.PI / 2);
      const a = sixth * lerp(0.3 + 0.2 * sure, 1, blink);
      haze(c, SIXTH, Y, R * 2.6, R * 2.6, CHIP.violet, (0.1 + 0.22 * sure + 0.1 * enter) * a);
      c.save();
      c.shadowColor = rgba(CHIP.violet, 0.9);
      c.shadowBlur = (8 + 12 * sure) * f.k;
      hairline(c, a, 1.6);
      c.setLineDash([7, 8]);
      circle(c, SIXTH, Y, R * lerp(0.8, 1, sixth));
      c.stroke();
      c.restore();
    }
    if (run > 0) spark(c, rx, Y, 0.55 - 0.1 * enter, seg(run, 0, 0.05));
    c.restore();
  });
}
