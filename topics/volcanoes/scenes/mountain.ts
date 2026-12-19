/**
 * volcanoes: the mountain. One symbol, drawn about the middle of its foot (0, 0), up being
 * negative: a clean cone with a cap of snow, whose north side (the right) can swell, break
 * free and slide away, and whose inside can be seen as light.
 *
 * Used by Chapter 1 (the mystery), 4.2 (the same slide, understood) and 4.4 (far away).
 */
import { clamp, ease, hexMix, lerp, rgba, seg, TAU, type Ctx } from '../../../src/engine/draw';
import { glow, haze } from '../../../src/engine/house-kit';
import { COLD, V } from '../look';

/** Half its width at the foot, and its height. */
export const MT = { w: 380, h: 300 };

const TIP = 0.06;
const NORM = (1 - TIP) ** 1.55;
/** The cone's height at `u` (-1 at its left foot, 0 at the summit, 1 at its right foot). */
const cone = (u: number) => (MT.h * Math.max(0, 1 - Math.sqrt(u * u + TIP * TIP)) ** 1.55) / NORM;
/** The swelling of the north side. */
const lump = (u: number) => MT.h * 0.2 * Math.exp(-(((u - 0.37) / 0.19) ** 2));
/** What the slide takes: from just past the summit to near the foot. */
const UA = -0.07;
const UB = 0.82;
const scoop = (u: number) => {
  if (u <= UA || u >= UB) return 0;
  const w = (u - UA) / (UB - UA);
  return MT.h * 0.3 * Math.sin(Math.PI * w) ** 0.9 * (1 - 0.35 * w);
};
/** The mountain once its side has gone. */
const scar = (u: number) => cone(u) - scoop(u);

/** Where the magma under the swelling meets the open air once the side has gone: the blast comes out here. */
export const VENT: [number, number] = [0.31 * MT.w, -scar(0.31) - 6];

// ---------------------------------------------------------------- the way the side slides

type Pt = [number, number];
/** The slip path: down the scar, down what is left of the slope, and out along the ground. */
const PATH: Pt[] = (() => {
  const pts: Pt[] = [];
  for (let i = 0; i <= 80; i++) {
    const u = lerp(UA, UB, i / 80);
    pts.push([u * MT.w, -scar(u)]);
  }
  for (let i = 1; i <= 16; i++) {
    const u = lerp(UB, 1, i / 16);
    pts.push([u * MT.w, -cone(u)]);
  }
  for (let i = 1; i <= 60; i++) pts.push([MT.w + i * 20, 0]);
  return pts;
})();
const PATH_S: number[] = (() => {
  const s = [0];
  for (let i = 1; i < PATH.length; i++) s.push(s[i - 1] + Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]));
  return s;
})();
/** The length of the scar itself. */
const SCAR_LEN = PATH_S[80];
function along(s: number): Pt {
  s = clamp(s, 0, PATH_S[PATH_S.length - 1] - 0.01);
  let i = 1;
  while (PATH_S[i] < s) i++;
  const k = (s - PATH_S[i - 1]) / (PATH_S[i] - PATH_S[i - 1]);
  return [lerp(PATH[i - 1][0], PATH[i][0], k), lerp(PATH[i - 1][1], PATH[i][1], k)];
}
/** The side that slides: for each sample, how far down the scar it sits and how thick the rock is there. */
const PIECE = Array.from({ length: 61 }, (_, i) => {
  const u = lerp(UA, UB, i / 60);
  return { u, s: PATH_S[Math.round((i / 60) * 80)] };
});

export interface MountainNow {
  /** 0..1: how far the north side has swollen. */
  bulge?: number;
  /** 0..1: how far the side has slid away. */
  slide?: number;
  /** 0..1: the line it breaks along, drawn from the top down. */
  crack?: number;
  /** 0..1: how far the rock lets what is inside show. */
  xray?: number;
  /** 0..1: how brightly the magma inside glows (0: none there). */
  heat?: number;
  /** 0..1: how far the magma has risen from below. */
  rise?: number;
  /** 0..1: the snow. */
  snow?: number;
  /** 0..1: the whole of it. */
  a?: number;
  /** Stage units to one of its own: keeps hairlines hairlines when it is drawn small. */
  px?: number;
  /** The film's clock, for the slow breath of the magma. */
  film?: number;
}

/** The mountain's outline before anything has slid, as a path. */
function whole(c: Ctx, bulge: number) {
  c.beginPath();
  c.moveTo(-MT.w - 2, 0);
  for (let i = 0; i <= 160; i++) {
    const u = -1 + i / 80;
    c.lineTo(u * MT.w, -(cone(u) + bulge * lump(u)));
  }
  c.lineTo(MT.w + 2, 0);
  c.closePath();
}
/** The mountain without its north side. */
function body(c: Ctx) {
  c.beginPath();
  c.moveTo(-MT.w - 2, 0);
  for (let i = 0; i <= 160; i++) {
    const u = -1 + i / 80;
    c.lineTo(u * MT.w, -scar(u));
  }
  c.lineTo(MT.w + 2, 0);
  c.closePath();
}

/** Where the top of the sliding side is, sample by sample, and the ground under it. */
function pieceAt(bulge: number, slide: number): { top: Pt[]; foot: Pt[] } {
  const go = ease.io(clamp(slide));
  const blend = seg(slide, 0, 0.16, ease.io);
  const stretch = 1 + 0.45 * go;
  const top: Pt[] = [];
  const foot: Pt[] = [];
  for (const { u, s } of PIECE) {
    const thick = cone(u) + bulge * lump(u) - scar(u);
    const s1 = s * stretch + go * SCAR_LEN * 0.74;
    const p = along(s1);
    const a = along(s1 - 22);
    const b = along(s1 + 22);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // (as it runs out it spreads and settles into low hummocks)
    const n = (thick / stretch) * (1 + 0.16 * go * Math.sin(s * 0.047 + 1)) * lerp(1, 0.62, go);
    const moved: Pt = [p[0] + ((b[1] - a[1]) / len) * n, p[1] - ((b[0] - a[0]) / len) * n];
    const was: Pt = [u * MT.w, -(scar(u) + thick)];
    top.push([lerp(was[0], moved[0], blend), lerp(was[1], moved[1], blend)]);
    foot.push(blend < 1 ? [lerp(u * MT.w, p[0], blend), lerp(-scar(u), p[1], blend)] : p);
  }
  return { top, foot };
}

/** The snow: a skin on the upper slopes, thicker towards the summit, with a toothed lower edge. */
const SNOW_LINE = 0.56;
const skin = (u: number, h: number) => {
  const above = h / MT.h - SNOW_LINE;
  if (above <= 0) return 0;
  const tooth = 0.62 + 0.38 * Math.abs(((u * 9.5 + 40) % 1) * 2 - 1);
  return Math.min(above * MT.h * 0.8, 20) * tooth + above * MT.h * 0.13;
};

/** The magma inside: a pipe from below and a pocket under the north side. */
function magma(c: Ctx, o: Required<Pick<MountainNow, 'heat' | 'rise' | 'bulge'>>, film: number) {
  const breath = 0.92 + 0.08 * Math.sin(film * 1.1);
  const level = lerp(170, -0.62 * MT.h, ease.io(clamp(o.rise)));
  const px = 0.2 * MT.w;
  const py = -0.4 * MT.h;
  const grown = 0.55 + 0.45 * clamp(o.bulge);
  c.save();
  c.beginPath();
  c.rect(-MT.w, level, MT.w * 2, 400);
  c.clip();
  // the pipe and the pocket, as one flat shape of heat
  const shape = (k: number) => {
    c.beginPath();
    c.moveTo(-10 * k, 170);
    c.bezierCurveTo(-12 * k, 60, -6 * k + 10, -30, px - 30 * k, py + 26);
    c.lineTo(px + 22 * k, py + 30);
    c.bezierCurveTo(26 * k + 14, -10, 12 * k, 60, 10 * k, 170);
    c.closePath();
    c.fill();
    c.beginPath();
    c.ellipse(px + 4, py, 66 * grown * k, 40 * grown * k, -0.55, 0, TAU);
    c.fill();
  };
  const g = c.createLinearGradient(0, 170, 0, py - 40);
  g.addColorStop(0, rgba('#D8471A', 0));
  g.addColorStop(0.3, rgba('#D8471A', 0.75 * o.heat));
  g.addColorStop(1, rgba(V.halo, o.heat));
  c.fillStyle = g;
  shape(1);
  c.fillStyle = rgba(V.pale, 0.85 * o.heat * breath);
  shape(0.5);
  c.restore();
  // its light on the rock around it
  const top = Math.max(level, py);
  glow(c, px + 4, top, 150 * grown, V.halo, 0.5 * o.heat * breath);
  glow(c, px + 4, top, 60 * grown, V.pale, 0.55 * o.heat * breath * seg(o.rise, 0.6, 1));
  haze(c, 0, lerp(level, 60, 0.5), 60, 160, V.halo, 0.22 * o.heat);
}

/** Draw the mountain. */
export function mountain(c: Ctx, now: MountainNow = {}) {
  const o = { bulge: 0, slide: 0, crack: 0, xray: 0, heat: 0, rise: 1, snow: 1, a: 1, px: 1, film: 0, ...now };
  if (o.a <= 0.003) return;
  const solid = lerp(1, 0.5, clamp(o.xray));
  const rock = () => {
    const g = c.createLinearGradient(0, -MT.h, 0, 0);
    g.addColorStop(0, rgba(hexMix(V.mid, V.hi, 0.7), solid));
    g.addColorStop(0.35, rgba(hexMix(V.body, V.mid, 0.9), solid));
    g.addColorStop(1, rgba(hexMix(V.bg1, V.body, 0.8), solid));
    return g;
  };
  const rim = (a: number, w = 1.4) => {
    c.strokeStyle = rgba(V.line, a);
    c.lineWidth = w / o.px;
    c.lineJoin = 'round';
    c.lineCap = 'round';
  };
  c.save();
  c.globalAlpha *= clamp(o.a);

  const slid = o.slide > 0;
  const piece = slid ? pieceAt(o.bulge, o.slide) : null;

  // the rock
  c.fillStyle = rock();
  if (slid) body(c);
  else whole(c, o.bulge);
  c.fill();
  if (piece) {
    c.beginPath();
    piece.top.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    for (let i = piece.foot.length - 1; i >= 0; i--) c.lineTo(piece.foot[i][0], piece.foot[i][1]);
    c.closePath();
    // (the side that fell loses the light as it goes down)
    c.fillStyle = rgba(hexMix(V.body, V.mid, 0.75), solid);
    c.fill();
  }

  // the magma, inside the mountain's outline
  if (o.heat > 0.003) {
    c.save();
    whole(c, o.bulge);
    c.rect(-MT.w, 0, MT.w * 2, 200);
    c.clip();
    magma(c, o, o.film);
    c.restore();
  }

  // the snow
  if (o.snow > 0.003) {
    c.fillStyle = rgba(COLD.snow, 0.82 * o.snow);
    c.beginPath();
    const from = slid ? -1 : -1;
    const to = slid ? UA : 1;
    const pts: Pt[] = [];
    for (let i = 0; i <= 160; i++) {
      const u = lerp(from, to, i / 160);
      const h = cone(u) + (slid ? 0 : o.bulge * lump(u));
      if (skin(u, cone(u)) > 0) pts.push([u, h]);
    }
    pts.forEach(([u, h], i) => (i ? c.lineTo(u * MT.w, -h) : c.moveTo(u * MT.w, -h)));
    for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i][0] * MT.w, -pts[i][1] + skin(pts[i][0], cone(pts[i][0])));
    c.closePath();
    c.fill();
    if (piece) {
      // the snow that goes down with the side: on it for a while, then lost in the rubble
      const left = 1 - seg(o.slide, 0.25, 0.8);
      if (left > 0.003) {
        c.fillStyle = rgba(COLD.snow, 0.9 * o.snow * left);
        c.beginPath();
        const on = PIECE.map((q, i) => ({ q, i })).filter(({ q }) => skin(q.u, cone(q.u)) > 0);
        on.forEach(({ i }, k) => (k ? c.lineTo(piece.top[i][0], piece.top[i][1]) : c.moveTo(piece.top[i][0], piece.top[i][1])));
        for (let k = on.length - 1; k >= 0; k--) {
          const { q, i } = on[k];
          const thick = cone(q.u) + o.bulge * lump(q.u) - scar(q.u);
          const d = Math.min(1, skin(q.u, cone(q.u)) / Math.max(thick, 1));
          c.lineTo(lerp(piece.top[i][0], piece.foot[i][0], d), lerp(piece.top[i][1], piece.foot[i][1], d));
        }
        c.closePath();
        c.fill();
      }
    }
    // the faint light it catches
    haze(c, -8, -MT.h * 0.86, 150, 70, COLD.pale, 0.06 * o.snow);
  }

  // the lit edge
  rim(0.8);
  c.beginPath();
  if (slid) {
    for (let i = 0; i <= 160; i++) {
      const u = -1 + i / 80;
      const y = -scar(u);
      if (i) c.lineTo(u * MT.w, y);
      else c.moveTo(u * MT.w, y);
    }
  } else {
    for (let i = 0; i <= 160; i++) {
      const u = -1 + i / 80;
      const y = -(cone(u) + o.bulge * lump(u));
      if (i) c.lineTo(u * MT.w, y);
      else c.moveTo(u * MT.w, y);
    }
  }
  c.stroke();
  if (piece) {
    rim(0.6);
    c.beginPath();
    piece.top.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  }
  // the line it breaks along
  if (!slid && o.crack > 0.003) {
    const n = Math.round(80 * clamp(o.crack));
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.shadowColor = rgba(COLD.pale, 0.9);
    c.shadowBlur = 10;
    rim(0.9, 1.6);
    c.strokeStyle = rgba(COLD.snow, 0.9);
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const [x, y] = PATH[i];
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
    c.restore();
  }
  c.restore();
}

/** The mountain's outline before anything happened, as points from its left foot to its right: for a line of light to draw. */
export function outline(bulge = 0): Pt[] {
  return Array.from({ length: 81 }, (_, i) => {
    const u = -1 + i / 40;
    return [u * MT.w, -(cone(u) + bulge * lump(u))] as Pt;
  });
}

/** The ground: one level line, bright under the subject and lost towards the edges, with the dark of the earth below it. */
export function ground(c: Ctx, x: number, y: number, reach = 900, a = 1) {
  if (a <= 0.003) return;
  c.save();
  // (the earth: darkest far from the subject, so it has no edge)
  c.save();
  c.beginPath();
  c.rect(x - reach, y, reach * 2, 170);
  c.clip();
  c.translate(x, y);
  c.scale(reach, 170);
  const below = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  below.addColorStop(0, rgba(V.body, 0.55 * a));
  below.addColorStop(0.6, rgba(V.body, 0.3 * a));
  below.addColorStop(1, rgba(V.body, 0));
  c.fillStyle = below;
  c.fillRect(-1, 0, 2, 1);
  c.restore();
  const g = c.createLinearGradient(x - reach, 0, x + reach, 0);
  g.addColorStop(0, rgba(V.line, 0));
  g.addColorStop(0.3, rgba(V.line, 0.5 * a));
  g.addColorStop(0.7, rgba(V.line, 0.5 * a));
  g.addColorStop(1, rgba(V.line, 0));
  c.strokeStyle = g;
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(x - reach, y);
  c.lineTo(x + reach, y);
  c.stroke();
  c.restore();
}

/**
 * A tremor: slow rings running out along the ground from under the mountain, about (0, 0).
 * `clock` moves them; `amount` is how strongly the ground is shaking.
 */
export function tremor(c: Ctx, clock: number, amount: number, reach = 620) {
  if (amount <= 0.003) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = 1.5;
  const EVERY = 2.6;
  for (let k = 0; k < 3; k++) {
    const u = (((clock / EVERY + k / 3) % 1) + 1) % 1;
    const a = amount * Math.sin(Math.PI * u) ** 1.2 * (1 - u) * 0.9;
    if (a <= 0.003) continue;
    c.strokeStyle = rgba(COLD.pale, a * 0.7);
    c.beginPath();
    c.ellipse(0, 8, 60 + reach * ease.out(u), (60 + reach * ease.out(u)) * 0.085, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/** One shudder: a single ring that leaves and is gone. `u` is 0..1 of its life. */
export function shudder(c: Ctx, u: number, reach = 760) {
  if (u <= 0 || u >= 1) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineWidth = 2;
  c.strokeStyle = rgba(COLD.snow, 0.8 * (1 - u) ** 1.4);
  const r = 40 + reach * ease.out(u);
  c.beginPath();
  c.ellipse(0, 8, r, r * 0.085, 0, 0, TAU);
  c.stroke();
  c.restore();
}

/** How far a shaking thing is from where it rests, in stage units: small, quick and smooth. */
export const shake = (clock: number, amount: number): [number, number] => [amount * 1.8 * Math.sin(clock * 34), amount * 1.1 * Math.sin(clock * 27 + 1.3)];
