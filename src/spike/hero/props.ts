/**
 * The small things the world is furnished with: people, trees, buildings, street lamps,
 * vehicles. Each is drawn from the mood's light through `Iso`, and each can say what shadow
 * it throws (in ground-plane metres, given the shadow's offset per metre of height).
 */
import { prng, TAU, type Ctx } from '../canvas';
import { css, mixc, norm, scl, UP, XP, YP, type Iso, type RGB, type V3 } from './iso';
import { glow } from './post';

export interface Item {
  /** Painter's depth: larger is nearer. */
  d: number;
  draw: () => void;
  /** Its cast shadow, drawn in the receiving floor's own metres. Fill and stroke styles are already set. */
  sh?: (g: Ctx, ox: number, oy: number) => void;
}

/** A repeatable random number in 0..1 from up to four integers. */
export function hash(a: number, b = 0, c = 0, d = 0): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177) ^ Math.imul(d | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const IRON: RGB = [0.16, 0.17, 0.22];
const TRUNK: RGB = [0.3, 0.2, 0.16];
const SKIN: RGB[] = [
  [0.93, 0.74, 0.6],
  [0.78, 0.56, 0.42],
  [0.55, 0.37, 0.27],
  [0.96, 0.8, 0.68],
  [0.42, 0.28, 0.22],
];
const HAIR: RGB[] = [
  [0.14, 0.1, 0.09],
  [0.32, 0.2, 0.12],
  [0.62, 0.45, 0.24],
  [0.75, 0.74, 0.76],
  [0.08, 0.08, 0.1],
  [0.5, 0.2, 0.12],
];

// ------------------------------------------------------------------ people

export interface Guy {
  x: number;
  y: number;
  z?: number;
  /** Height in metres. */
  h?: number;
  coat: RGB;
  legs?: RGB;
  hat?: 'fedora' | 'cap' | null;
  hatCol?: RGB;
  /** A long coat or a dress, to the calf. */
  long?: boolean;
  /** Heading, radians in the ground plane (0 = +x, π/2 = +y). */
  face: number;
  /** Walking phase in radians; leave out for someone standing. */
  walk?: number;
  seed: number;
  /** A case carried in one hand. */
  carry?: RGB;
  /** 0..1: one arm held out forwards (handing something over, pushing a trolley). */
  reach?: number;
}

/**
 * A person: no face, but a silhouette, a posture and a little life. Standing people shift
 * their weight and turn their heads; walking people swing arms and legs and bob.
 */
export function person(iso: Iso, p: Guy, t: number, vis = 1, extra?: RGB) {
  const g = iso.g;
  const Z = iso.cam.zoom;
  const U = iso.up;
  const s = (p.h ?? 1.72) / 1.72;
  const walking = p.walk !== undefined;
  const ph = p.walk ?? 0;
  const bob = walking ? Math.abs(Math.sin(ph)) * 0.035 * U : 0;
  const idle = walking ? 0 : Math.sin(t * 0.8 + p.seed * 1.7);
  const bx = iso.sx(p.x, p.y);
  const by = iso.sy(p.x, p.y, p.z ?? 0);
  const fx = Math.cos(p.face);
  const fy = Math.sin(p.face);
  // the heading as it looks on screen, per metre walked
  const hx = (iso.cam.ax * fx + iso.cam.bx * fy) / Z;
  const hy = (iso.cam.ay * fx + iso.cam.by * fy) / Z;
  const front = (fx * iso.cam.eye[0] + fy * iso.cam.eye[1]) / Math.hypot(iso.cam.eye[0], iso.cam.eye[1]);
  const X = (metres: number) => bx + metres * Z * s;
  const Y = (height: number) => by - height * s * U;
  const e = iso.cam.eye;
  const el = Math.hypot(e[0], e[1]);
  const rightN: V3 = [e[1] / el, -e[0] / el, 0];
  const leftN: V3 = [-rightN[0], -rightN[1], 0];
  const frontN: V3 = norm([e[0] / el, e[1] / el, 0.7]);
  const sweep = (alb: RGB, x0: number, x1: number) => {
    const gr = g.createLinearGradient(x0, 0, x1, 0);
    gr.addColorStop(0, iso.col(alb, leftN, vis, extra));
    gr.addColorStop(0.5, iso.col(alb, frontN, vis * 0.75, extra));
    gr.addColorStop(1, iso.col(alb, rightN, vis, extra));
    return gr;
  };
  const skin = SKIN[Math.floor(hash(p.seed, 3) * SKIN.length)];
  const hair = HAIR[Math.floor(hash(p.seed, 5) * HAIR.length)];
  const ratio = iso.cam.eye[2];

  // contact shadow: where the feet meet the floor
  g.save();
  g.translate(bx, by);
  g.scale(1, ratio);
  const cs = g.createRadialGradient(0, 0, 0, 0, 0, 0.42 * Z * s);
  cs.addColorStop(0, 'rgba(12,8,24,0.5)');
  cs.addColorStop(0.5, 'rgba(12,8,24,0.22)');
  cs.addColorStop(1, 'rgba(12,8,24,0)');
  g.fillStyle = cs;
  g.fillRect(-Z, -Z, 2 * Z, 2 * Z);
  g.restore();

  const lean = idle * 0.014 + (walking ? hx * 0.04 : 0);
  const hem = p.long ? 0.46 : 0.84;
  const yS = Y(1.45) - bob;
  const yH = Y(hem) - bob;
  const wS = 0.235;
  const wH = p.long ? 0.26 : 0.19;

  // legs and shoes
  const legs = p.legs ?? [0.15, 0.15, 0.21];
  const stride = walking ? Math.sin(ph) * 0.21 : 0;
  g.lineCap = 'round';
  for (const side of [-1, 1]) {
    const st = stride * side;
    const lift = walking ? Math.max(0, Math.cos(ph) * side) * 0.07 : 0;
    const footX = X(side * 0.085) + hx * st * Z * s;
    const footY = Y(lift) + hy * st * Z * s;
    g.strokeStyle = iso.col(legs, frontN, vis * 0.6, extra);
    g.lineWidth = 0.125 * Z * s;
    g.beginPath();
    g.moveTo(X(side * 0.08 + lean * 0.5), Y(0.92) - bob);
    g.lineTo(footX, footY - 0.07 * U * s);
    g.stroke();
    g.fillStyle = iso.col([0.09, 0.08, 0.1], frontN, vis * 0.5, extra);
    g.beginPath();
    g.ellipse(footX + hx * 0.05 * Z * s, footY - 0.035 * U * s, 0.085 * Z * s, 0.05 * Z * s, 0, 0, TAU);
    g.fill();
  }

  // arms behind the body first when walking away; keep it simple: draw both before the coat
  const armCol = iso.col(scl(p.coat, 0.8), frontN, vis * 0.7, extra);
  const hands: [number, number][] = [];
  for (const side of [-1, 1]) {
    const swing = walking ? -Math.sin(ph) * side * 0.15 : 0;
    const sxp = X(side * (wS - 0.015) + lean);
    const syp = yS + 0.08 * U * s;
    let hxp = X(side * (wS + 0.035) + lean * 0.4) + hx * swing * Z * s;
    let hyp = Y(0.88) - bob + hy * swing * Z * s;
    if (p.reach && side === (hx >= 0 ? 1 : -1)) {
      hxp = sxp + hx * 0.42 * p.reach * Z * s + side * 0.02 * Z;
      hyp = Y(lerpN(0.88, 1.2, p.reach)) - bob + hy * 0.42 * p.reach * Z * s;
    }
    g.strokeStyle = armCol;
    g.lineWidth = 0.1 * Z * s;
    g.beginPath();
    g.moveTo(sxp, syp);
    g.lineTo(hxp, hyp);
    g.stroke();
    hands.push([hxp, hyp]);
  }

  // the coat
  g.beginPath();
  g.moveTo(X(-wH), yH);
  g.lineTo(X(-wS + lean), yS + 0.1 * U * s);
  g.quadraticCurveTo(X(-wS + lean), yS, X(-wS * 0.5 + lean), yS - 0.025 * U * s);
  g.lineTo(X(wS * 0.5 + lean), yS - 0.025 * U * s);
  g.quadraticCurveTo(X(wS + lean), yS, X(wS + lean), yS + 0.1 * U * s);
  g.lineTo(X(wH), yH);
  g.quadraticCurveTo(X(0), yH + 0.06 * U * s, X(-wH), yH);
  g.closePath();
  g.fillStyle = sweep(p.coat, X(-wS), X(wS));
  g.fill();
  // a collar or scarf: one small accent
  g.strokeStyle = iso.col(mixc(p.coat, [1, 0.95, 0.85], 0.55), frontN, vis * 0.8, extra);
  g.lineWidth = 0.035 * Z * s;
  g.beginPath();
  g.moveTo(X(-0.07 + lean), yS + 0.01 * U);
  g.quadraticCurveTo(X(lean + hx * 0.03), yS + 0.07 * U * s, X(0.07 + lean), yS + 0.01 * U);
  g.stroke();

  // hands, and anything carried
  g.fillStyle = iso.col(skin, frontN, vis * 0.8, extra);
  for (const [x, y] of hands) {
    g.beginPath();
    g.arc(x, y, 0.048 * Z * s, 0, TAU);
    g.fill();
  }
  if (p.carry) {
    const [x, y] = hands[hx >= 0 ? 0 : 1];
    g.fillStyle = iso.col(p.carry, frontN, vis * 0.8, extra);
    g.beginPath();
    g.roundRect(x - 0.17 * Z * s, y + 0.03 * U * s, 0.34 * Z * s, 0.25 * U * s, 0.03 * Z);
    g.fill();
    g.fillStyle = iso.col([0.85, 0.65, 0.3], frontN, vis, extra);
    g.fillRect(x - 0.03 * Z * s, y + 0.03 * U * s, 0.06 * Z * s, 0.05 * U * s);
  }

  // head: a turn now and then, hair on the side away from where they look
  const turn = Math.sin(t * 0.45 + p.seed * 2.3) * 0.6 + idle * 0.25;
  const R = 0.12 * Z * s;
  const hcx = X(lean * 1.5) + (hx * 0.035 + turn * 0.014) * Z * s;
  const hcy = Y(1.615) - bob;
  g.fillStyle = iso.col(scl(skin, 0.86), frontN, vis * 0.6, extra);
  g.fillRect(hcx - 0.045 * Z * s, hcy, 0.09 * Z * s, 0.18 * U * s);
  const hg = g.createRadialGradient(hcx + iso.lx * R * 0.4, hcy + iso.ly * R * 0.4, R * 0.1, hcx, hcy, R);
  hg.addColorStop(0, iso.col(skin, iso.m.key, vis, extra));
  hg.addColorStop(1, iso.col(skin, frontN, vis * 0.35, extra));
  g.fillStyle = hg;
  g.beginPath();
  g.arc(hcx, hcy, R, 0, TAU);
  g.fill();
  g.save();
  g.beginPath();
  g.arc(hcx, hcy, R * 1.04, 0, TAU);
  g.clip();
  g.fillStyle = iso.col(hair, frontN, vis * 0.7, extra);
  const away = 0.25 + 0.55 * Math.max(0, front);
  g.beginPath();
  g.arc(hcx - (hx + turn * 0.3) * R * away * 1.3, hcy - R * (0.25 + 0.4 * Math.max(0, front)), R * 1.06, 0, TAU);
  g.fill();
  g.restore();
  if (p.hat) {
    const hc = p.hatCol ?? [0.2, 0.18, 0.2];
    g.fillStyle = iso.col(hc, frontN, vis * 0.7, extra);
    if (p.hat === 'fedora') {
      g.beginPath();
      g.ellipse(hcx, hcy - R * 0.5, R * 1.6, R * 0.62, 0, 0, TAU);
      g.fill();
      g.fillStyle = iso.col(hc, UP, vis, extra);
      g.beginPath();
      g.roundRect(hcx - R * 0.85, hcy - R * 1.45, R * 1.7, R * 1.05, R * 0.4);
      g.fill();
    } else {
      g.beginPath();
      g.ellipse(hcx + hx * R * 0.9, hcy - R * 0.45 + hy * R * 0.5, R * 0.9, R * 0.4, 0, 0, TAU);
      g.fill();
      g.fillStyle = iso.col(hc, UP, vis, extra);
      g.beginPath();
      g.ellipse(hcx, hcy - R * 0.72, R * 1.08, R * 0.6, 0, 0, TAU);
      g.fill();
    }
  }

  // rim light: the key catches one edge
  if (vis > 0.12) {
    const side = iso.lx >= 0 ? 1 : -1;
    const kc = iso.m.keyCol;
    const kmax = Math.max(kc[0], kc[1], kc[2], 0.001);
    g.strokeStyle = css([kc[0] / kmax, kc[1] / kmax, kc[2] / kmax], Math.min(0.85, vis * kmax * 0.7));
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(X(side * wH), yH);
    g.lineTo(X(side * wS + lean), yS + 0.08 * U * s);
    g.stroke();
    g.beginPath();
    g.arc(hcx, hcy, R, side > 0 ? -1.2 : Math.PI - 0.4, side > 0 ? 0.4 : Math.PI + 1.2);
    g.stroke();
  }
}
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;

export function personShadow(g: Ctx, p: Guy, ox: number, oy: number, len = 1) {
  const h = (p.h ?? 1.72) * 0.9 * len;
  g.lineWidth = 0.42;
  g.beginPath();
  g.moveTo(p.x, p.y);
  g.lineTo(p.x + ox * h, p.y + oy * h + 0.001);
  g.stroke();
}

// ------------------------------------------------------------------ trees

/**
 * A tree: a trunk and a crown of clumps. Each clump is three flat tones (shade, body, lit),
 * stepped towards the key light, so the crown reads as one mass with a lit side.
 */
export function tree(iso: Iso, x: number, y: number, z: number, h: number, r: number, leaf: RGB, t: number, seed: number, vis = 1) {
  const g = iso.g;
  const sway = Math.sin(t * 0.7 + seed) * 0.045;
  iso.cyl(x, y, z, z + h * 0.6, 0.11 + r * 0.03, TRUNK, vis, undefined, null);
  const rand = prng(seed * 31 + 7);
  const dark = iso.col(scl(leaf, 0.86), UP, 0);
  const body = iso.col(leaf, UP, vis * 0.55);
  const lit = iso.col(mixc(leaf, [leaf[0] * 1.2, leaf[1] * 1.12, leaf[2] * 0.8], 0.5), UP, vis * 1.15);
  const Z = iso.cam.zoom;
  const blobs = [
    [-0.62, -0.3, 0.64, 0.66],
    [-0.5, 0.42, 0.6, 0.7],
    [0.55, -0.4, 0.64, 0.7],
    [0, 0, 0.8, 1],
    [0.38, 0.45, 0.58, 0.62],
    [-0.08, 0.05, 1.06, 0.6],
  ];
  // towards the light on screen, and always a little up
  const ux = iso.lx * 0.75;
  const uy = iso.ly * 0.55 - 0.45;
  for (const [dx, dy, dz, rr] of blobs) {
    const R = r * rr * (0.9 + rand() * 0.18) * Z;
    const cx = iso.sx(x + (dx + sway * dz) * r, y + (dy - sway * dz) * r);
    const cy = iso.sy(x + dx * r, y + dy * r, z + h * dz);
    g.fillStyle = dark;
    g.beginPath();
    g.arc(cx, cy, R, 0, TAU);
    g.fill();
    g.fillStyle = body;
    g.beginPath();
    g.arc(cx + ux * R * 0.16, cy + uy * R * 0.16, R * 0.86, 0, TAU);
    g.fill();
    g.fillStyle = lit;
    g.beginPath();
    g.arc(cx + ux * R * 0.36, cy + uy * R * 0.36, R * 0.6, 0, TAU);
    g.fill();
  }
}
export function treeShadow(g: Ctx, x: number, y: number, h: number, r: number, ox: number, oy: number) {
  g.lineWidth = 0.32;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + ox * h * 0.62, y + oy * h * 0.62 + 0.001);
  g.stroke();
  for (const [u, rr] of [[0.66, 0.85], [0.84, 1.05], [1.06, 0.62]]) {
    g.beginPath();
    g.arc(x + ox * h * u, y + oy * h * u, r * rr, 0, TAU);
    g.fill();
  }
}

// ------------------------------------------------------------------ buildings

export interface Bld {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Ground level and height above it. */
  z: number;
  h: number;
  wall: RGB;
  roof: 'flat' | 'gx' | 'gy';
  roofCol: RGB;
  seed: number;
  floors?: number;
  /** An awning colour puts a shopfront on the ground floor. */
  shop?: RGB;
}

const GLASS: RGB = [0.2, 0.26, 0.4];
const WARM: RGB[] = [
  [1, 0.8, 0.46],
  [1, 0.68, 0.34],
  [1, 0.9, 0.66],
  [0.62, 0.8, 1],
];

export function building(iso: Iso, b: Bld, t: number) {
  const m = iso.m;
  const g = iso.g;
  const { x0, y0, x1, y1, z } = b;
  const top = z + b.h;
  iso.box(x0, y0, z, x1, y1, top, { x: b.wall, y: b.wall });
  const floors = b.floors ?? Math.max(2, Math.round(b.h / 3.1));
  const fh = b.h / floors;
  const fogLight = 1 - iso.fog * 0.55;

  const face = (o: V3, u: V3, len: number, n: V3, which: number) => {
    const cols = Math.max(1, Math.floor(len / 1.85));
    const pitch = len / cols;
    const trim = iso.col(mixc(b.wall, [1, 1, 1], 0.3), n);
    const glass = css(mixc(iso.shade(GLASS, n), iso.shade([1, 1, 1], UP), 0.12));
    iso.plane(o, u, UP, (g) => {
      // a string course above the ground floor and a cornice under the roof
      g.fillStyle = trim;
      g.fillRect(0, fh - 0.12, len, 0.14);
      g.fillRect(0, b.h - 0.3, len, 0.3);
      for (let f = 0; f < floors; f++)
        for (let i = 0; i < cols; i++) {
          const r = hash(b.seed, which, f, i);
          const shop = f === 0 && b.shop;
          const w = shop ? pitch * 0.74 : 0.86;
          const hh = shop ? fh * 0.62 : fh * 0.5;
          const a = (i + 0.5) * pitch - w / 2;
          const bb = f * fh + (shop ? 0.25 : fh * 0.3);
          const lit = r < m.windows * (shop ? 2.2 : 1);
          if (lit) {
            const c = WARM[Math.floor(hash(b.seed, which, f * 31 + i, 9) * WARM.length)];
            g.fillStyle = css(mixc(scl(c, m.windowLight * fogLight), m.haze, iso.fog * 0.3));
          } else g.fillStyle = glass;
          g.fillRect(a, bb, w, hh);
          if (lit && hash(b.seed, which, f, i + 77) < 0.4) {
            // a blind half down
            g.fillStyle = 'rgba(40,24,30,0.4)';
            g.fillRect(a, bb + hh * 0.5, w, hh * 0.5);
          }
          g.fillStyle = trim;
          g.fillRect(a - 0.07, bb - 0.09, w + 0.14, 0.09);
          if (!shop) g.fillRect(a + w / 2 - 0.025, bb, 0.05, hh);
        }
      if (b.shop) {
        // the awning: a band of colour over the shopfront, with its own shade under it
        g.fillStyle = 'rgba(10,8,30,0.28)';
        g.fillRect(0, fh * 0.62, len, fh * 0.2);
        g.fillStyle = iso.col(b.shop, norm([n[0], n[1], 0.8]));
        g.fillRect(0.15, fh * 0.78, len - 0.3, fh * 0.2);
        g.fillStyle = iso.col(mixc(b.shop, [1, 1, 1], 0.75), norm([n[0], n[1], 0.8]));
        for (let a = 0.15; a < len - 0.5; a += 0.9) g.fillRect(a, fh * 0.78, 0.45, fh * 0.2);
      }
    });
  };
  face([x1, y0, z], YP, y1 - y0, XP, 1);
  face([x0, y1, z], XP, x1 - x0, YP, 2);

  if (b.roof === 'flat') {
    iso.face([[x0, y0, top], [x1, y0, top], [x1, y1, top], [x0, y1, top]], iso.col(mixc(b.wall, [1, 1, 1], 0.2), UP));
    const inset = 0.38;
    iso.face([[x0 + inset, y0 + inset, top], [x1 - inset, y0 + inset, top], [x1 - inset, y1 - inset, top], [x0 + inset, y1 - inset, top]], iso.col(b.roofCol, UP, 0.8));
    // roof furniture
    const r1 = hash(b.seed, 41);
    const cx = x0 + (x1 - x0) * (0.3 + 0.4 * hash(b.seed, 42));
    const cy = y0 + (y1 - y0) * (0.3 + 0.4 * hash(b.seed, 43));
    if (r1 < 0.45) {
      iso.cyl(cx, cy, top, top + 1.5, 0.75, [0.5, 0.36, 0.28]);
      iso.cyl(cx, cy, top + 1.5, top + 1.62, 0.82, [0.36, 0.26, 0.22]);
    } else if (r1 < 0.8) {
      iso.box(cx - 1.1, cy - 0.8, top, cx + 1.1, cy + 0.8, top + 1.1, mixc(b.wall, [0.5, 0.5, 0.55], 0.4));
      const sk = m.windows > 0.15 && hash(b.seed, 44) < 0.7;
      iso.face([[cx - 0.8, cy - 0.5, top + 1.12], [cx + 0.8, cy - 0.5, top + 1.12], [cx + 0.8, cy + 0.5, top + 1.12], [cx - 0.8, cy + 0.5, top + 1.12]], sk ? css(mixc(scl(WARM[0], m.windowLight * fogLight), m.haze, iso.fog * 0.3)) : iso.col(GLASS, UP));
    }
    iso.box(x0 + 0.7, y0 + 0.7, top, x0 + 1.4, y0 + 1.4, top + 0.9, b.wall);
  } else {
    const gx = b.roof === 'gx';
    const run = (gx ? y1 - y0 : x1 - x0) / 2;
    const rh = run * 0.62;
    const o = 0.25; // eaves
    const lit = iso.col(b.roofCol, norm(gx ? [0, rh, run] : [rh, 0, run]));
    const back = iso.col(b.roofCol, norm(gx ? [0, -rh, run] : [-rh, 0, run]));
    if (gx) {
      const ym = (y0 + y1) / 2;
      iso.face([[x0 - o, y0 - o, top], [x1 + o, y0 - o, top], [x1 + o, ym, top + rh], [x0 - o, ym, top + rh]], back);
      iso.face([[x1, y0, top], [x1, y1, top], [x1, ym, top + rh]], iso.col(b.wall, XP));
      iso.face([[x0 - o, y1 + o, top - 0.12], [x1 + o, y1 + o, top - 0.12], [x1 + o, ym, top + rh], [x0 - o, ym, top + rh]], lit);
      iso.box(x0 + (x1 - x0) * 0.25, ym - 0.9, top + rh * 0.3, x0 + (x1 - x0) * 0.25 + 0.7, ym - 0.2, top + rh + 0.7, mixc(b.wall, [0.6, 0.4, 0.35], 0.5));
    } else {
      const xm = (x0 + x1) / 2;
      iso.face([[x0 - o, y0 - o, top], [x0 - o, y1 + o, top], [xm, y1 + o, top + rh], [xm, y0 - o, top + rh]], back);
      iso.face([[x0, y1, top], [x1, y1, top], [xm, y1, top + rh]], iso.col(b.wall, YP));
      iso.face([[x1 + o, y0 - o, top - 0.12], [x1 + o, y1 + o, top - 0.12], [xm, y1 + o, top + rh], [xm, y0 - o, top + rh]], lit);
      iso.box(xm - 0.9, y0 + (y1 - y0) * 0.3, top + rh * 0.3, xm - 0.2, y0 + (y1 - y0) * 0.3 + 0.7, top + rh + 0.7, mixc(b.wall, [0.6, 0.4, 0.35], 0.5));
    }
  }
  void g;
  void t;
}
export function boxShadow(g: Ctx, x0: number, y0: number, x1: number, y1: number, h: number, ox: number, oy: number) {
  const dx = ox * h;
  const dy = oy * h;
  g.beginPath();
  g.rect(x0, y0, x1 - x0, y1 - y0);
  g.rect(x0 + dx, y0 + dy, x1 - x0, y1 - y0);
  g.fill();
  const c = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  for (let i = 0; i < 4; i++) {
    const a = c[i];
    const b = c[(i + 1) % 4];
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.lineTo(b[0] + dx, b[1] + dy);
    g.lineTo(a[0] + dx, a[1] + dy);
    g.closePath();
    g.fill();
  }
}

// ------------------------------------------------------------------ street furniture and vehicles

export function lampPost(iso: Iso, x: number, y: number, z: number, level: number) {
  const g = iso.g;
  iso.cyl(x, y, z, z + 0.35, 0.12, IRON);
  iso.cyl(x, y, z + 0.35, z + 4.1, 0.045, IRON, 1, undefined, null);
  const lit = scl(iso.m.lampCol, 1.25);
  const body = (n: V3) => css(mixc(iso.shade([0.5, 0.55, 0.62], n), lit, level));
  iso.face([[x + 0.13, y - 0.13, z + 4.1], [x + 0.13, y + 0.13, z + 4.1], [x + 0.17, y + 0.17, z + 4.5], [x + 0.17, y - 0.17, z + 4.5]], body(XP));
  iso.face([[x - 0.13, y + 0.13, z + 4.1], [x + 0.13, y + 0.13, z + 4.1], [x + 0.17, y + 0.17, z + 4.5], [x - 0.17, y + 0.17, z + 4.5]], body(YP));
  iso.face([[x - 0.22, y - 0.22, z + 4.5], [x + 0.22, y - 0.22, z + 4.5], [x + 0.22, y + 0.22, z + 4.5], [x - 0.22, y + 0.22, z + 4.5]], iso.col(IRON, UP));
  if (level > 0.02) {
    const sx = iso.sx(x, y);
    const sy = iso.sy(x, y, z + 4.3);
    const f = 1 - iso.fog * 0.5;
    glow(g, sx, sy, 2.4 * iso.cam.zoom, iso.m.lampCol, 0.85 * level * f);
    glow(g, sx, sy, 0.7 * iso.cam.zoom, [1, 0.96, 0.84], level * f);
  }
}

/** A parked van, long side along y. `col` is its paint. */
export function van(iso: Iso, x: number, y: number, z: number, col: RGB, lights: number) {
  const g = iso.g;
  const x0 = x - 1.05;
  const x1 = x + 1.05;
  const y0 = y - 2.6;
  const y1 = y + 2.6;
  iso.box(x0 + 0.1, y0 + 0.2, z + 0.12, x1 - 0.05, y1 - 0.2, z + 0.5, [0.08, 0.08, 0.1]);
  iso.box(x0, y0, z + 0.45, x1, y1, z + 2.35, col);
  iso.plane([x1, y0, z], YP, UP, (g) => {
    g.fillStyle = iso.col([0.07, 0.07, 0.09], XP);
    for (const a of [1.0, 4.2]) {
      g.beginPath();
      g.arc(a, 0.42, 0.42, 0, TAU);
      g.fill();
    }
    g.fillStyle = iso.col([0.55, 0.56, 0.6], XP);
    for (const a of [1.0, 4.2]) {
      g.beginPath();
      g.arc(a, 0.42, 0.18, 0, TAU);
      g.fill();
    }
    // a brass band along the side and the cab window
    g.fillStyle = iso.col([0.85, 0.63, 0.27], XP);
    g.fillRect(0, 1.18, 5.2, 0.14);
    g.fillStyle = css(mixc(iso.shade(GLASS, XP), iso.shade([1, 1, 1], UP), 0.2));
    g.beginPath();
    g.roundRect(3.75, 1.5, 1.2, 0.62, 0.08);
    g.fill();
    g.fillStyle = iso.col(mixc(col, [0, 0, 0], 0.3), XP);
    g.fillRect(3.55, 0.5, 0.04, 1.8);
  });
  iso.plane([x0, y1, z], XP, UP, (g) => {
    g.fillStyle = css(mixc(iso.shade(GLASS, YP), iso.shade([1, 1, 1], UP), 0.2));
    g.beginPath();
    g.roundRect(0.2, 1.45, 1.7, 0.7, 0.08);
    g.fill();
    g.fillStyle = css(mixc(iso.shade([0.8, 0.8, 0.75], YP), [1, 0.95, 0.75], lights));
    g.fillRect(0.12, 0.72, 0.36, 0.2);
    g.fillRect(1.62, 0.72, 0.36, 0.2);
    g.fillStyle = iso.col([0.12, 0.12, 0.15], YP);
    g.fillRect(0.1, 0.45, 1.9, 0.14);
  });
  if (lights > 0.05) {
    for (const dx of [0.3, 1.8]) glow(g, iso.sx(x0 + dx, y1), iso.sy(x0 + dx, y1, z + 0.82), 0.9 * iso.cam.zoom, [1, 0.92, 0.7], 0.8 * lights);
  }
}

/** A tram running along y, centred on (x, y). Its windows are always lit a little; at night they blaze. */
export function tram(iso: Iso, x: number, y: number, z: number, lights: number) {
  const g = iso.g;
  const len = 12;
  const x0 = x - 1.25;
  const x1 = x + 1.25;
  const y0 = y - len / 2;
  const y1 = y + len / 2;
  const body: RGB = [0.72, 0.2, 0.17];
  const cream: RGB = [0.93, 0.87, 0.74];
  iso.box(x0 + 0.15, y0 + 0.4, z + 0.05, x1 - 0.1, y1 - 0.4, z + 0.45, [0.07, 0.07, 0.09]);
  iso.box(x0, y0, z + 0.4, x1, y1, z + 1.55, body);
  iso.box(x0, y0, z + 1.55, x1, y1, z + 2.95, cream);
  iso.box(x0 + 0.15, y0 + 0.3, z + 2.95, x1 - 0.15, y1 - 0.3, z + 3.2, [0.5, 0.52, 0.56]);
  const lit = css(mixc(mixc(iso.shade(GLASS, XP), iso.shade([1, 1, 1], UP), 0.2), [1, 0.86, 0.56], lights));
  iso.plane([x1, y0, z], YP, UP, (g) => {
    g.fillStyle = lit;
    for (let a = 0.5; a < len - 1; a += 1.42) {
      g.beginPath();
      g.roundRect(a, 1.7, 1.12, 0.95, 0.1);
      g.fill();
    }
    g.fillStyle = iso.col([0.85, 0.63, 0.27], XP);
    g.fillRect(0, 1.5, len, 0.07);
  });
  iso.plane([x0, y1, z], XP, UP, (g) => {
    g.fillStyle = lit;
    g.beginPath();
    g.roundRect(0.3, 1.65, 1.9, 1.0, 0.1);
    g.fill();
    g.fillStyle = css(mixc(iso.shade([0.8, 0.8, 0.75], YP), [1, 0.95, 0.75], Math.max(0.25, lights)));
    g.beginPath();
    g.arc(1.25, 0.95, 0.2, 0, TAU);
    g.fill();
  });
  // the pole to the wire
  iso.cyl(x, y - 1.5, z + 3.2, z + 4.3, 0.04, IRON, 1, undefined, null);
  if (lights > 0.05) {
    glow(g, iso.sx(x0 + 1.25, y1), iso.sy(x0 + 1.25, y1, z + 0.95), 1.6 * iso.cam.zoom, [1, 0.93, 0.72], 0.9 * lights);
    glow(g, iso.sx(x1, y), iso.sy(x1, y, z + 2.1), 5 * iso.cam.zoom, [1, 0.8, 0.5], 0.22 * lights);
  }
}

/** A parked car, long side along `along`. */
export function car(iso: Iso, x: number, y: number, z: number, col: RGB, along: 'x' | 'y') {
  const lx = along === 'x' ? 2.1 : 0.9;
  const ly = along === 'x' ? 0.9 : 2.1;
  iso.box(x - lx + 0.1, y - ly + 0.1, z + 0.08, x + lx - 0.1, y + ly - 0.1, z + 0.4, [0.07, 0.07, 0.09]);
  iso.box(x - lx, y - ly, z + 0.35, x + lx, y + ly, z + 0.95, col);
  const cx = along === 'x' ? lx * 0.55 : lx * 0.82;
  const cy = along === 'x' ? ly * 0.82 : ly * 0.55;
  const glass = mixc(GLASS, [0.6, 0.7, 0.85], 0.2);
  iso.box(x - cx, y - cy, z + 0.95, x + cx, y + cy, z + 1.42, { x: glass, y: glass, t: col });
}
