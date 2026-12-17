/**
 * volcanoes: the bottle, and the pipe it turns into. One outline serves both: a soda bottle of
 * cold glass with the light behind it, and the same shape cut into rock and filled with magma,
 * its neck drawn out long to reach the surface.
 */
import { cached, clamp, lerp, offscreen, prng, rgba, type Ctx } from '../../../src/engine/draw';
import { C, light } from '../look';

export interface Shape {
  /** The middle, and the top of the lip (or the ground's surface), in stage units. */
  x: number;
  top: number;
  lip: number;
  neck: number;
  /** Where the shoulders begin and end, below the top. */
  shoulder: number;
  body: number;
  /** Half the body's width, and where the bottom is. */
  half: number;
  foot: number;
}
export const BOTTLE: Shape = { x: 800, top: 70, lip: 40, neck: 33, shoulder: 150, body: 345, half: 104, foot: 552 };
export const PIPE: Shape = { x: 800, top: 96, lip: 46, neck: 46, shoulder: 396, body: 560, half: 180, foot: 900 };
export const between = (a: Shape, b: Shape, k: number): Shape => ({
  x: lerp(a.x, b.x, k), top: lerp(a.top, b.top, k), lip: lerp(a.lip, b.lip, k), neck: lerp(a.neck, b.neck, k),
  shoulder: lerp(a.shoulder, b.shoulder, k), body: lerp(a.body, b.body, k), half: lerp(a.half, b.half, k), foot: lerp(a.foot, b.foot, k),
});

const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Half the width of the shape, `y` below its top. */
export function halfAt(s: Shape, y: number): number {
  if (y < 0) return 0;
  let w = lerp(s.neck, s.half, smooth(s.shoulder, s.body, y));
  if (y < 18) w = Math.max(w, lerp(s.lip, s.neck, smooth(9, 18, y)));
  const r = 26;
  if (y > s.foot - r) {
    const d = clamp((y - (s.foot - r)) / r);
    w -= r * (1 - Math.sqrt(1 - d * d));
  }
  return w;
}
/** The outline as a path, from `from` below the top down to the foot. */
export function outline(c: Ctx, s: Shape, from = 0) {
  c.beginPath();
  for (let y = from; y < s.foot; y += 5) c.lineTo(s.x - halfAt(s, y), s.top + y);
  c.lineTo(s.x - halfAt(s, s.foot), s.top + s.foot);
  c.lineTo(s.x + halfAt(s, s.foot), s.top + s.foot);
  for (let y = s.foot - ((s.foot - from) % 5 || 5); y >= from; y -= 5) c.lineTo(s.x + halfAt(s, y), s.top + y);
  c.lineTo(s.x + halfAt(s, from), s.top + from);
  c.closePath();
}

// ------------------------------------------------------------------ soda

export interface Soda {
  /** The liquid's surface, below the top. */
  level: number;
  /** The cap: 0 on, 1 lifted clear. */
  open: number;
  /** Seconds since the cap came off (negative: still on). */
  fizz: number;
  life: number;
  alpha?: number;
  /** How bright the light on the cap is, 0..1. */
  capLit?: number;
}

function cap(c: Ctx, s: Shape, open: number, lit: number) {
  const e = open * open * (3 - 2 * open);
  c.save();
  c.translate(s.x + e * 150, s.top + 4 - e * 150 - Math.sin(e * Math.PI) * 30);
  c.rotate(e * 0.75);
  c.globalAlpha *= 1 - clamp((open - 0.7) / 0.3);
  const w = s.lip + 7;
  const g = c.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, '#5b6f8c');
  g.addColorStop(0.28, '#dfe9f6');
  g.addColorStop(0.5, '#9fb3cf');
  g.addColorStop(1, '#3a4b66');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-w, 14);
  c.lineTo(-w + 3, -6);
  c.quadraticCurveTo(0, -14, w - 3, -6);
  c.lineTo(w, 14);
  // the crimped skirt
  for (let i = 0; i < 11; i++) {
    const x = w - ((i + 0.5) / 11) * 2 * w;
    c.lineTo(x + w / 11 / 2, 17);
    c.lineTo(x - w / 11 / 2, 14);
  }
  c.closePath();
  c.fill();
  c.strokeStyle = rgba('#0a1428', 0.5);
  c.lineWidth = 1;
  c.stroke();
  if (lit > 0.003) {
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = rgba('#dfeaff', 0.14 * lit);
    c.fill();
  }
  c.restore();
  if (lit > 0.003) light(c, s.x, s.top, 130, '#bcd4ff', 0.22 * lit * (1 - open));
}

/** A bubble: a rim of light, brighter where the light catches it. */
export function bubble(c: Ctx, x: number, y: number, r: number, a: number, rim: string, fill: string) {
  if (a <= 0.01 || r < 0.4) return;
  c.globalAlpha = a;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = Math.max(0.8, r * 0.16);
  c.strokeStyle = rim;
  c.stroke();
  if (r > 2.5) {
    c.beginPath();
    c.arc(x - r * 0.32, y - r * 0.34, r * 0.22, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.fill();
  }
}

/** The bottle of soda: cold glass, lit from behind. */
export function soda(c: Ctx, s: Shape, o: Soda) {
  const outer = s;
  const alpha = o.alpha ?? 1;
  if (alpha <= 0.003) return;
  c.save();
  c.globalAlpha = alpha;
  // the light behind, and the table
  light(c, s.x, s.top + s.foot * 0.52, 560, '#7fa8e6', 0.42);
  light(c, s.x, s.top + s.foot * 0.5, 250, '#cfe2ff', 0.3);
  const ty = s.top + s.foot - 6;
  const tg = c.createLinearGradient(0, ty, 0, ty + 160);
  tg.addColorStop(0, rgba('#2a416a', 0.55));
  tg.addColorStop(1, rgba('#0a1428', 0));
  c.fillStyle = tg;
  c.fillRect(0, ty, 1600, 160);
  c.fillStyle = rgba('#9dbbe8', 0.35);
  c.fillRect(0, ty, 1600, 1.5);
  // the glass, and the room inside it
  const inner: Shape = { ...s, lip: s.lip - 7, neck: s.neck - 5, half: s.half - 7, foot: s.foot - 16 };
  outline(c, s);
  c.fillStyle = rgba('#b9d8f2', 0.2);
  c.fill();
  light(c, s.x, s.top + s.foot + 26, 170, '#a9cdf5', 0.2);
  c.save();
  outline(c, inner);
  c.clip();
  c.fillStyle = rgba('#081326', 0.5);
  c.fillRect(s.x - s.half, s.top, s.half * 2, s.foot);
  s = inner;
  // the soda
  const fz = Math.max(0, o.fizz);
  const lvl = s.top + o.level - 14 * clamp(fz / 1.5);
  const g = c.createLinearGradient(s.x - s.half, 0, s.x + s.half, 0);
  g.addColorStop(0, rgba('#1d5f84', 0.78));
  g.addColorStop(0.22, rgba('#6fb9d8', 0.46));
  g.addColorStop(0.55, rgba('#c5ecf8', 0.36));
  g.addColorStop(0.85, rgba('#5aa6c8', 0.5));
  g.addColorStop(1, rgba('#174e70', 0.8));
  c.fillStyle = g;
  c.fillRect(s.x - s.half - 4, lvl, s.half * 2 + 8, s.foot);
  const dg = c.createLinearGradient(0, lvl, 0, s.top + s.foot);
  dg.addColorStop(0, rgba('#0a2a44', 0));
  dg.addColorStop(1, rgba('#0a2a44', 0.42));
  c.fillStyle = dg;
  c.fillRect(s.x - s.half - 4, lvl, s.half * 2 + 8, s.foot);
  if (o.fizz > 0) {
    // bubbles come out of the soda everywhere at once, and go up, growing
    const r = prng(41);
    const tall = s.foot - o.level;
    for (let i = 0; i < 190; i++) {
      const fx = r() * 2 - 1, y0 = r(), per = 1.5 + r() * 1.9, ph = r(), first = r() * r() * 1.6, sw = r() * 6.28, big = 0.6 + r() * 0.8;
      const since = fz - first;
      if (since <= 0) continue;
      const u = (since / per + ph) % 1;
      if (since < per * (1 - ph) - 0.001 && u < ph) continue;
      // (each starts somewhere of its own, deep or shallow, and rises to the top)
      const from = s.top + o.level + 30 + y0 * (tall - 44);
      const y = lerp(from, lvl + 4, u * u * 0.35 + u * 0.65);
      const rad = (1.2 + 4.6 * u) * big;
      const hw = halfAt(s, y - s.top) - rad - 4;
      const x = s.x + fx * hw + Math.sin(sw + since * 3.1) * 3 * u;
      bubble(c, x, y, rad, alpha * Math.min(1, u * 8, (1 - u) * 14) * 0.9, 'rgba(240,250,255,0.9)', 'rgba(220,240,255,0.16)');
    }
    c.globalAlpha = alpha;
  }
  // the surface
  c.fillStyle = rgba('#e4f6ff', 0.55);
  c.fillRect(s.x - s.half, lvl - 1, s.half * 2, 2.2);
  c.restore();
  // foam: it climbs the neck and stands a little over the lip
  if (o.fizz > 0.2) {
    const up = clamp((fz - 0.2) / 3.2);
    const high = lerp(0, o.level + 16, up * (2 - up));
    const r = prng(77);
    for (let i = 0; i < 120; i++) {
      const fx = r() * 2 - 1, fy = r(), rad = 3 + r() * 5.5, sw = r() * 6.28;
      if (fy * (o.level + 16) > high) continue;
      const y = lvl - fy * (o.level + 16) + Math.sin(sw + o.life * 1.3) * 1.2;
      const over = y < outer.top;
      const hw = over ? s.lip * (0.95 - 0.5 * clamp((s.top - y) / 16)) : halfAt(s, y - s.top) - rad * 0.6 - 2;
      bubble(c, s.x + fx * Math.max(2, hw), y, rad, alpha * 0.92, 'rgba(255,255,255,0.95)', 'rgba(232,244,255,0.62)');
    }
    c.globalAlpha = alpha;
  }
  // the glass's edges, and the light sliding down it
  s = outer;
  outline(c, inner);
  c.strokeStyle = rgba('#e8f3ff', 0.32);
  c.lineWidth = 1.2;
  c.stroke();
  outline(c, s);
  c.strokeStyle = rgba('#e3efff', 0.9);
  c.lineWidth = 2.6;
  c.stroke();
  c.save();
  outline(c, s);
  c.clip();
  c.strokeStyle = rgba('#06223a', 0.3);
  c.lineWidth = 9;
  c.stroke();
  // (the thick glass of its foot catches the light)
  const fg = c.createLinearGradient(0, s.top + s.foot - 16, 0, s.top + s.foot);
  fg.addColorStop(0, rgba('#e8f4ff', 0.5));
  fg.addColorStop(1, rgba('#7fb0dc', 0.12));
  c.fillStyle = fg;
  c.fillRect(s.x - s.half + 10, s.top + s.foot - 15, s.half * 2 - 20, 12);
  const hl = (x: number, y0: number, y1: number, w: number, a: number) => {
    const hg = c.createLinearGradient(0, y0, 0, y1);
    hg.addColorStop(0, rgba('#ffffff', 0));
    hg.addColorStop(0.3, rgba('#ffffff', a));
    hg.addColorStop(0.7, rgba('#ffffff', a));
    hg.addColorStop(1, rgba('#ffffff', 0));
    c.fillStyle = hg;
    c.beginPath();
    c.roundRect(x - w / 2, y0, w, y1 - y0, w / 2);
    c.fill();
  };
  hl(s.x - s.half * 0.66, s.top + s.body + 14, s.top + s.foot - 40, 9, 0.5);
  hl(s.x - s.half * 0.5, s.top + s.body + 40, s.top + s.foot - 90, 3.5, 0.4);
  hl(s.x + s.half * 0.72, s.top + s.body + 30, s.top + s.foot - 60, 4, 0.22);
  hl(s.x - s.neck * 0.5, s.top + 26, s.top + s.shoulder - 10, 4.5, 0.5);
  c.restore();
  cap(c, outer, o.open, o.capLit ?? 0);
  c.restore();
}

// ------------------------------------------------------------------ magma

/** How far below the surface the gas begins to come out, in stage units of the pipe. */
export const SATURATED = 262;

export const mottle = () =>
  cached('vol-mottle', () => {
    const n = 256;
    const [cv, g] = offscreen(n, n);
    const im = g.createImageData(n, n);
    const r = prng(12);
    const grid = (m: number) => Array.from({ length: m * m }, () => r());
    const layers = [8, 16, 32].map((m) => ({ m, v: grid(m) }));
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        let s = 0, a = 0.55;
        for (const { m, v } of layers) {
          const fx = (x / n) * m, fy = (y / n) * m;
          const i = Math.floor(fx), j = Math.floor(fy);
          const u = fx - i, w = fy - j;
          const su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w);
          const at = (p: number, q: number) => v[(q % m) * m + (p % m)];
          s += a * lerp(lerp(at(i, j), at(i + 1, j), su), lerp(at(i, j + 1), at(i + 1, j + 1), su), sw);
          a *= 0.5;
        }
        const k = Math.round(clamp(s * 1.25 - 0.12) * 255);
        const o = (y * n + x) * 4;
        im.data[o] = im.data[o + 1] = im.data[o + 2] = k;
        im.data[o + 3] = 255;
      }
    g.putImageData(im, 0, 0);
    return cv;
  });

export interface Magma {
  /** The head of the magma, below the surface (stage units). */
  head: number;
  life: number;
  alpha?: number;
  /** How much the gas shows as bubbles, 0..1 (it is there dissolved either way). */
  gas?: number;
  /** Specks of the water dissolved in it, shown for a moment: 0..1. */
  water?: number;
}

/** The pipe full of magma, up to its head. */
export function magma(c: Ctx, s: Shape, o: Magma) {
  const alpha = o.alpha ?? 1;
  if (alpha <= 0.003) return;
  const top = s.top + o.head;
  c.save();
  c.globalAlpha = alpha;
  // its light in the rock around it
  for (let y = o.head; y < 620; y += 90) light(c, s.x, s.top + y, halfAt(s, y) * 2.6 + 60, C.ember, 0.2 * alpha);
  light(c, s.x, top, 150, C.fire, 0.22 * alpha);
  c.save();
  c.beginPath();
  c.ellipse(s.x, top + 1, halfAt(s, o.head), 9, 0, Math.PI, 0);
  for (let y = o.head; y < s.foot; y += 5) c.lineTo(s.x + halfAt(s, y), s.top + y);
  for (let y = s.foot; y >= o.head; y -= 5) c.lineTo(s.x - halfAt(s, y), s.top + y);
  c.closePath();
  c.clip();
  const g = c.createLinearGradient(0, top - 10, 0, top + 560);
  g.addColorStop(0, '#ffd590');
  g.addColorStop(0.1, '#ffa040');
  g.addColorStop(0.55, '#ee6a1e');
  g.addColorStop(1, '#bf3f0e');
  c.fillStyle = g;
  c.fillRect(s.x - s.half - 10, top - 12, s.half * 2 + 20, 900);
  // slow mottling, carried upward
  c.globalCompositeOperation = 'soft-light';
  c.globalAlpha = alpha * 0.55;
  const m = mottle();
  const off = (o.life * 7) % 256;
  for (let y = top - 12 - 256 + ((off + 256) % 256); y < 900; y += 256) for (let x = s.x - 256; x < s.x + 256; x += 256) c.drawImage(m, x, y - off + off, 256, 256);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = alpha;
  // a cooler rind where it touches the rock
  c.beginPath();
  for (let y = o.head; y < s.foot; y += 5) c.lineTo(s.x + halfAt(s, y), s.top + y);
  c.moveTo(s.x - halfAt(s, o.head), top);
  for (let y = o.head; y < s.foot; y += 5) c.lineTo(s.x - halfAt(s, y), s.top + y);
  c.strokeStyle = rgba('#7a1c04', 0.5);
  c.lineWidth = 16;
  c.stroke();
  c.strokeStyle = rgba('#3a0c02', 0.55);
  c.lineWidth = 5;
  c.stroke();
  const r = prng(33);
  // the water in it, for a moment made visible
  if ((o.water ?? 0) > 0.003) {
    for (let i = 0; i < 110; i++) {
      const fx = r() * 2 - 1, y = o.head + 14 + r() * 420, ph = r() * 6.28, rad = 3 + r() * 3.6;
      const hw = halfAt(s, y) - 8;
      c.globalAlpha = alpha * o.water! * (0.55 + 0.45 * Math.sin(ph + o.life * 2.2));
      c.beginPath();
      c.arc(s.x + fx * hw, s.top + y, rad, 0, Math.PI * 2);
      c.fillStyle = '#a8dcff';
      c.fill();
    }
    c.globalAlpha = alpha;
  }
  // the gas: nothing deep down; higher, bubbles of steam, bigger the nearer the surface
  const gas = o.gas ?? 1;
  if (gas > 0.003) {
    const span = 340;
    const b = prng(34);
    for (let i = 0; i < 170; i++) {
      const fx = b() * 2 - 1, m0 = b() * span, size = 0.5 + 0.5 * b(), sw = b() * 6.28;
      const mm = (((m0 - o.life * 6) % span) + span) % span;
      const y = o.head + 5 + mm;
      if (y > SATURATED) continue;
      const k = 1 - y / SATURATED;
      const rad = (1.2 + 16 * Math.pow(k, 1.1)) * size;
      const hw = halfAt(s, y) - rad - 4;
      if (hw < 1) continue;
      bubble(c, s.x + fx * hw + Math.sin(sw + o.life * 1.7) * 1.5, s.top + y, rad, alpha * gas * Math.min(1, mm / 12, k * 12) * 0.95, 'rgba(255,246,224,0.95)', 'rgba(255,232,190,0.42)');
    }
    c.globalAlpha = alpha;
  }
  c.restore();
  // the way up that it has not yet taken: a crack in the rock
  if (o.head > 30) {
    c.save();
    c.globalAlpha = alpha * 0.5;
    c.strokeStyle = '#05080f';
    c.lineWidth = 2.2;
    c.setLineDash([]);
    c.beginPath();
    for (let y = 0; y <= o.head - 6; y += 12) c.lineTo(s.x + Math.sin(y * 0.071) * 5 + Math.sin(y * 0.23) * 2.5, s.top + y);
    c.stroke();
    c.restore();
  }
  // the head, bright
  c.beginPath();
  c.ellipse(s.x, top + 1, halfAt(s, o.head), 9, 0, Math.PI, 0);
  c.strokeStyle = rgba('#fff0c8', 0.85);
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}
