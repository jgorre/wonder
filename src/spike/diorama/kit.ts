/**
 * Direction C, "Diorama": everything is a small soft model on a tabletop, seen from one fixed
 * isometric angle. Matte colours, rounded edges, shadows tinted violet, light from the upper left.
 * No outlines and no glow: shape is told by three tones per colour and by cast shadow.
 */
import { cached, H, hexMix, mixHex, offscreen, prng, rgba, TAU, W, type Ctx } from '../canvas';
import type { Env } from '../types';

export const D = {
  bgA: '#5E6CE6',
  bgB: '#7F7AEA',
  table: '#8A93F4',
  cream: '#FFF3E2',
  coral: '#FF8A70',
  mint: '#74DDBE',
  butter: '#FFD063',
  sky: '#A9C4FF',
  indigo: '#2D2870',
  slate: '#4B479B',
  shade: '#3B2FA6',
};
export const ROUND = '"Nunito Variable", "Nunito", system-ui, sans-serif';

const C30 = Math.cos(Math.PI / 6);
const S30 = 0.5;

/** The camera: where world (0,0,0) lands on the stage, and how many stage units one world unit is. */
export interface Iso {
  ox: number;
  oy: number;
  s: number;
}
export type P2 = [number, number];

/** World to stage. x runs down-right, y runs down-left, z is up. */
export const pt = (iso: Iso, x: number, y: number, z = 0): P2 => [iso.ox + (x - y) * C30 * iso.s, iso.oy + ((x + y) * S30 - z) * iso.s];

export interface Tones {
  top: string;
  left: string;
  right: string;
}
const toneCache = new Map<string, Tones>();
/** Three tones of one colour: lit top, the left face in half light, the right face in shade. */
export function tones(base: string): Tones {
  let t = toneCache.get(base);
  if (!t) {
    t = { top: base, left: mixHex(base, D.shade, 0.2), right: mixHex(base, D.shade, 0.42) };
    toneCache.set(base, t);
  }
  return t;
}

function face(c: Ctx, pts: P2[], fill: string, round: number) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (round > 0.3) {
    c.strokeStyle = fill;
    c.lineWidth = round;
    c.lineJoin = 'round';
    c.stroke();
  }
}

/** A box with its low corner at (x,y,z). Edges are softened by `round` (world units). */
export function box(c: Ctx, iso: Iso, x: number, y: number, z: number, w: number, d: number, h: number, color: string | Tones, round = 0) {
  const t = typeof color === 'string' ? tones(color) : color;
  const r = Math.min(round * iso.s, 14);
  const a = pt(iso, x, y + d, z);
  const b = pt(iso, x + w, y + d, z);
  const e = pt(iso, x + w, y, z);
  const a2 = pt(iso, x, y + d, z + h);
  const b2 = pt(iso, x + w, y + d, z + h);
  const e2 = pt(iso, x + w, y, z + h);
  const o2 = pt(iso, x, y, z + h);
  if (h > 0) {
    face(c, [a, b, b2, a2], t.left, r);
    face(c, [b, e, e2, b2], t.right, r);
  }
  face(c, [o2, e2, b2, a2], t.top, r);
}

/** A flat shape on a horizontal plane. */
export function plate(c: Ctx, iso: Iso, x: number, y: number, z: number, w: number, d: number, fill: string, round = 0) {
  face(c, [pt(iso, x, y, z), pt(iso, x + w, y, z), pt(iso, x + w, y + d, z), pt(iso, x, y + d, z)], fill, Math.min(round * iso.s, 14));
}

/** The shadow a box throws on the floor it stands on (light from the upper left, so it falls to the right). */
export function shadow(c: Ctx, iso: Iso, x: number, y: number, z: number, w: number, d: number, h: number, alpha = 0.22) {
  const k = 0.55 * h;
  const p = [pt(iso, x, y + d, z), pt(iso, x + w, y + d, z), pt(iso, x + w + k, y + d - k * 0.25, z), pt(iso, x + w + k, y - k * 0.25, z), pt(iso, x + k, y - k * 0.25, z), pt(iso, x, y, z)];
  c.beginPath();
  p.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
  c.closePath();
  c.fillStyle = rgba(D.shade, alpha);
  c.fill();
}

/** A disc lying flat (a circle seen in isometric is an ellipse). */
export function disc(c: Ctx, iso: Iso, x: number, y: number, z: number, r: number, fill: string) {
  const [sx, sy] = pt(iso, x, y, z);
  c.beginPath();
  c.ellipse(sx, sy, r * 1.2247 * iso.s, r * 0.7071 * iso.s, 0, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}

/** An upright cylinder. */
export function cylinder(c: Ctx, iso: Iso, x: number, y: number, z: number, r: number, h: number, color: string) {
  const t = tones(color);
  const [sx, sy] = pt(iso, x, y, z);
  const rx = r * 1.2247 * iso.s;
  const ry = r * 0.7071 * iso.s;
  const hh = h * iso.s;
  const g = c.createLinearGradient(sx - rx, 0, sx + rx, 0);
  g.addColorStop(0, t.left);
  g.addColorStop(0.55, t.left);
  g.addColorStop(1, t.right);
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(sx, sy, rx, ry, 0, 0, Math.PI);
  c.lineTo(sx - rx, sy - hh);
  c.ellipse(sx, sy - hh, rx, ry, 0, Math.PI, 0, true);
  c.closePath();
  c.fill();
  c.beginPath();
  c.ellipse(sx, sy - hh, rx, ry, 0, 0, TAU);
  c.fillStyle = t.top;
  c.fill();
}

/** A matte ball with a soft terminator and a small highlight. `r` is in stage units. */
export function ball(c: Ctx, sx: number, sy: number, r: number, color: string, squashX = 1, squashY = 1, rot = 0) {
  if (r <= 0.2) return;
  c.save();
  c.translate(sx, sy);
  c.rotate(rot);
  c.scale(squashX, squashY);
  const g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
  g.addColorStop(0, mixHex(color, '#FFFFFF', 0.55));
  g.addColorStop(0.45, color);
  g.addColorStop(1, mixHex(color, D.shade, 0.5));
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.75)';
  c.beginPath();
  c.ellipse(-r * 0.36, -r * 0.42, r * 0.2, r * 0.13, -0.6, 0, TAU);
  c.fill();
  c.restore();
}

/** A soft pool of light or shade on the table (drawn with normal blending: this is paint, not glow). */
export function pool(c: Ctx, sx: number, sy: number, rx: number, ry: number, color: string, alpha: number) {
  if (alpha <= 0.004 || rx <= 0) return;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.5, rgba(color, alpha * 0.5));
  g.addColorStop(1, rgba(color, 0));
  c.save();
  c.translate(sx, sy);
  c.scale(rx, ry);
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, 1, 0, TAU);
  c.fill();
  c.restore();
}

/** Draw in the plane of a face: (u,v) in world units from `origin`, along the given world axes. */
export function onFace(c: Ctx, iso: Iso, origin: [number, number, number], axis: 'top' | 'left' | 'right', draw: () => void) {
  const [ox, oy] = pt(iso, origin[0], origin[1], origin[2]);
  const s = iso.s;
  c.save();
  // top: u = +x, v = +y. left (the face looking down-left): u = +x, v = up. right: u = -y, v = up.
  if (axis === 'top') c.transform(C30 * s, S30 * s, -C30 * s, S30 * s, ox, oy);
  else if (axis === 'left') c.transform(C30 * s, S30 * s, 0, -s, ox, oy);
  else c.transform(C30 * s, -S30 * s, 0, -s, ox, oy);
  draw();
  c.restore();
}

/** The room the models sit in: a soft periwinkle sweep, lit from above, with fine paper tooth. */
export function backdrop(c: Ctx, env: Env, light = 0) {
  const bg = cached(`dio-bg-${c.canvas.width}`, () => {
    const [cv, g] = offscreen(c.canvas.width, c.canvas.height);
    g.scale(env.k, env.k);
    const lin = g.createLinearGradient(0, 0, 0, H);
    lin.addColorStop(0, D.bgB);
    lin.addColorStop(0.55, D.bgA);
    lin.addColorStop(1, '#5560DC');
    g.fillStyle = lin;
    g.fillRect(0, 0, W, H);
    const sp = g.createRadialGradient(800, 330, 40, 800, 330, 900);
    sp.addColorStop(0, 'rgba(190,196,255,0.42)');
    sp.addColorStop(0.5, 'rgba(160,168,255,0.14)');
    sp.addColorStop(1, 'rgba(60,60,190,0.12)');
    g.fillStyle = sp;
    g.fillRect(0, 0, W, H);
    return cv;
  });
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(bg, 0, 0);
  c.restore();
  if (light > 0.004) {
    c.fillStyle = rgba('#FFF6DC', 0.5 * light);
    c.fillRect(0, 0, W, H);
  }
}

/** Fine tooth over the finished frame, so flat colour reads as matte material. */
export function tooth(c: Ctx, env: Env) {
  const tile = cached('dio-tooth', () => {
    const [cv, g] = offscreen(192, 192);
    const img = g.createImageData(192, 192);
    const rand = prng(11);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rand();
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0.5 ? 255 : 0;
      img.data[i + 3] = 9 + rand() * 9;
    }
    g.putImageData(img, 0, 0);
    return cv;
  });
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'soft-light';
  c.fillStyle = c.createPattern(tile, 'repeat')!;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
  void env;
}

/** A small rounded tag with a word in it, for labels. */
export function tag(c: Ctx, text: string, x: number, y: number, alpha: number, color = D.cream, ink = D.indigo) {
  if (alpha <= 0.01) return;
  c.save();
  c.globalAlpha *= alpha;
  c.font = `800 22px ${ROUND}`;
  const w = c.measureText(text).width + 36;
  c.fillStyle = rgba(D.shade, 0.25);
  c.beginPath();
  c.roundRect(x - w / 2 + 3, y - 20 + 5, w, 40, 20);
  c.fill();
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x - w / 2, y - 20 + (1 - alpha) * 8, w, 40, 20);
  c.fill();
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y + 1.5 + (1 - alpha) * 8);
  c.restore();
}

/** The table falls away into haze at the bottom of the frame, which is where the words and chrome sit. */
export function fog(c: Ctx, from = 548, solid = 690, color = '#5A67E2') {
  const g = c.createLinearGradient(0, from, 0, solid);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(0.55, rgba(color, 0.78));
  g.addColorStop(1, color);
  c.fillStyle = g;
  c.fillRect(0, from, W, H - from);
}

/** Mix two hex colours and get a hex colour back (so the result can be mixed or toned again). */
export const blend = hexMix;

/**
 * The shadow a box throws when the light is low: the box's footprint swept along `dir`
 * (world units of shadow per unit of height). One convex shape, so overlapping parts of
 * the same shadow never darken twice.
 */
export function longShadow(c: Ctx, iso: Iso, x: number, y: number, z: number, w: number, d: number, h: number, dir: [number, number], fill: string) {
  const dx = dir[0] * h;
  const dy = dir[1] * h;
  const pts: P2[] = [];
  for (const [px, py] of [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]) {
    pts.push(pt(iso, px, py, z), pt(iso, px + dx, py + dy, z));
  }
  const hull = convexHull(pts);
  c.beginPath();
  hull.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function convexHull(points: P2[]): P2[] {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: P2[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: P2[] = [];
  for (const q of p.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** A simple person: a peg with a ball for a head (bible: people are kept very simple). Returns the top of the head. */
export function peg(c: Ctx, iso: Iso, x: number, y: number, z: number, color: string, skin = '#FFE3C8', scale = 1): P2 {
  const r = 4.6 * scale;
  const h = 13 * scale;
  cylinder(c, iso, x, y, z, r, h, color);
  const [sx, sy] = pt(iso, x, y, z + h + r * 0.75);
  ball(c, sx, sy, r * 1.02 * iso.s, skin);
  return [sx, sy - r * iso.s];
}
