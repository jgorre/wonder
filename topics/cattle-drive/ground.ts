/**
 * The ground, and a camera that looks at it. The herd lives on a flat ground whose coordinates
 * are the stage's own, seen from straight above (herd.ts). A camera here can look at the same
 * ground from low down, towards the low sun: then there is a horizon, a sky and a sun, the
 * animals stand up as their side views, and their shadows come towards us. Raise the camera
 * until it looks straight down and the picture is exactly the overhead one. That one move,
 * from mood to explanation, is how the topic gets from the plain to the herd seen from above.
 */
import { clamp, lerp, prng, rgba, TAU, W, type Ctx } from '../../src/engine/draw';
import { glow, haze, streak } from '../../src/engine/house';
import { SUN_DIR, type Lens } from './herd';
import { C } from './look';

/** How long the lens is: stage units from the eye to the picture. Straight above, the camera is this far up. */
export const FOCAL = 900;

export interface Cam {
  /** The point on the ground the camera looks at, and where on the stage that point appears. */
  tx: number;
  ty: number;
  cx: number;
  cy: number;
  /** How far the camera is from that point, and how steeply it looks down (radians: PI / 2 is straight down). */
  dist: number;
  pitch: number;
}

/** Straight above: the ground is the stage. */
export const ABOVE: Cam = { tx: 800, ty: 320, cx: 800, cy: 320, dist: FOCAL, pitch: Math.PI / 2 };

export const mixCam = (a: Cam, b: Cam, t: number): Cam => ({
  tx: lerp(a.tx, b.tx, t),
  ty: lerp(a.ty, b.ty, t),
  cx: lerp(a.cx, b.cx, t),
  cy: lerp(a.cy, b.cy, t),
  dist: lerp(a.dist, b.dist, t),
  pitch: lerp(a.pitch, b.pitch, t),
});

export interface View extends Lens {
  cam: Cam;
  /** Where the horizon is on the stage (far above it once the camera looks down). */
  horizon: number;
  /** Where the sun is on the stage, and whether it is in front of the camera at all. */
  sun: { x: number; y: number; seen: boolean };
}

const smooth = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};
/** The sun's height above the horizon. */
const SUN_UP = (1.2 * Math.PI) / 180;

export function lensOf(cam: Cam): View {
  const sin = Math.sin(cam.pitch);
  const cos = Math.cos(cam.pitch);
  // the camera: back from its target (down the stage) and up
  const camY = cam.ty + cam.dist * cos;
  const camH = cam.dist * sin;
  const at = (x: number, y: number) => {
    const dx = x - cam.tx;
    const dy = y - camY;
    const z = Math.max(1, -dy * cos + camH * sin);
    const up = -dy * sin - camH * cos;
    return { x: cam.cx + (FOCAL * dx) / z, y: cam.cy - (FOCAL * up) / z, s: FOCAL / z, z };
  };
  const plane = (x: number, y: number): [number, number, number, number] => {
    const dx = x - cam.tx;
    const dy = y - camY;
    const z = Math.max(1, -dy * cos + camH * sin);
    const up = -dy * sin - camH * cos;
    return [FOCAL / z, 0, (FOCAL * dx * cos) / (z * z), (FOCAL * (z * sin - up * cos)) / (z * z)];
  };
  const deg = (cam.pitch * 180) / Math.PI;
  // the sun, a direction: along the ground SUN_DIR, and a little above it
  const cu = Math.cos(SUN_UP);
  const d = [SUN_DIR[0] * cu, SUN_DIR[1] * cu, Math.sin(SUN_UP)];
  const sz = -d[1] * cos - d[2] * sin;
  const su = -d[1] * sin + d[2] * cos;
  return {
    cam,
    at,
    plane,
    tall: cos,
    down: sin,
    side: 1 - smooth(30, 52, deg),
    top: smooth(34, 58, deg),
    near: cam.dist - 170,
    far: cam.dist + 300,
    horizon: cos > 0.02 ? cam.cy - (FOCAL * sin) / cos : -1e5,
    sun: { x: cam.cx + (FOCAL * d[0]) / Math.max(0.02, sz), y: cam.cy - (FOCAL * su) / Math.max(0.02, sz), seen: sz > 0.05 },
  };
}

// ---------------------------------------------------------------- sky, sun and land

/**
 * The sky and the low sun, down to the horizon; then the land, which hides the half of the sun
 * that has gone, and the light lying along it. `a` fades the whole of it (the camera has risen
 * and there is no horizon any more).
 */
export function skyAndLand(c: Ctx, L: View, life: number, a = 1) {
  const h = L.horizon;
  if (a <= 0.003 || h < -700) return;
  const { x: sx, y: sy } = L.sun;
  c.save();
  c.globalAlpha *= a;
  // dusk: dark above, rose, then amber close along the horizon
  const top = h - 400;
  const sky = c.createLinearGradient(0, top, 0, h);
  sky.addColorStop(0, rgba(C.dusk, 0));
  sky.addColorStop(0.5, rgba('#4A2148', 0.24));
  sky.addColorStop(0.8, rgba('#9C4458', 0.26));
  sky.addColorStop(0.95, rgba(C.amber, 0.36));
  sky.addColorStop(1, rgba(C.sun, 0.44));
  c.fillStyle = sky;
  c.fillRect(0, Math.max(0, top), W, Math.max(0, h - Math.max(0, top)));
  // a few long slivers of cloud, lit from under
  const rand = prng(12);
  for (let i = 0; i < 5; i++) {
    const cx = sx - 620 + rand() * 900 + Math.sin(life * 0.02 + i) * 6;
    const cy = h - 30 - rand() * 110;
    const w = 150 + rand() * 260;
    streak(c, cx, cy, w, 4 + rand() * 4, i % 2 ? C.rose : C.amber, 0.16 + rand() * 0.14);
  }
  // the sun: a wide warmth, a bright heart, and a streak along the horizon
  glow(c, sx, sy, 560, C.amber, 0.3);
  glow(c, sx, sy, 230, C.sun, 0.36);
  glow(c, sx, sy, 80, C.sun, 0.6);
  // its disc, wavering where the hot air lies along the ground
  c.fillStyle = C.hot;
  const R = 23;
  for (let row = -R; row < R; row += 1.5) {
    const yy = sy + row;
    if (yy > h) break;
    const half = Math.sqrt(R * R - row * row);
    const low = clamp(1 - (h - yy) / 18);
    const wob = Math.sin(yy * 0.8 + life * 2.2) * 2.2 * low * low;
    c.fillRect(sx - half + wob, yy, half * 2, 1.8);
  }
  glow(c, sx, sy, 44, C.hot, 0.7);
  streak(c, sx, h - 1, 640, 4.5, C.sun, 0.4);
  streak(c, sx, h - 1, 240, 3, C.hot, 0.5);

  // the land: dark, with the last light lying along it under the sun
  const land = c.createLinearGradient(0, h, 0, h + 420);
  land.addColorStop(0, '#241018');
  land.addColorStop(0.1, '#180B15');
  land.addColorStop(1, '#0B0612');
  c.fillStyle = land;
  c.fillRect(0, h, W, 900 - h);
  haze(c, sx, h + 4, 760, 100, C.amber, 0.2);
  haze(c, sx, h + 2, 400, 28, C.sun, 0.3);
  // the horizon itself: a hairline, brightest under the sun
  const line = c.createLinearGradient(sx - 900, 0, sx + 700, 0);
  line.addColorStop(0, rgba(C.amber, 0));
  line.addColorStop(0.56, rgba(C.hot, 0.85));
  line.addColorStop(1, rgba(C.amber, 0.05));
  c.fillStyle = line;
  c.fillRect(0, h - 0.6, W, 1.3);
  c.restore();
}

/** Tufts of grass on the ground, each catching the light, each with a small shadow. They hold the ground in place as the camera moves. */
const TUFTS = (() => {
  const r = prng(31);
  return Array.from({ length: 150 }, () => ({ x: -500 + r() * 2600, y: -1500 + r() * 2500, s: 0.6 + r() * 0.9 }));
})();
export function tufts(c: Ctx, L: View, a = 1) {
  if (a <= 0.003) return;
  c.save();
  c.lineCap = 'round';
  for (const t of TUFTS) {
    const p = L.at(t.x, t.y);
    if (p.x < -20 || p.x > W + 20 || p.y > 700 || p.y < L.horizon + 3) continue;
    const k = p.s * t.s;
    const fadeFar = clamp((p.y - L.horizon - 3) / 40) * clamp((3.2 - p.s) / 1.2);
    if (fadeFar <= 0) continue;
    c.strokeStyle = rgba(C.shadow, 0.4 * a * fadeFar);
    c.lineWidth = Math.max(0.8, 1.3 * k);
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(p.x - SUN_DIR[0] * 9 * k, p.y - SUN_DIR[1] * 9 * k * L.down);
    c.stroke();
    c.strokeStyle = rgba(C.dust, 0.22 * a * fadeFar);
    c.lineWidth = Math.max(0.7, 0.9 * k);
    c.beginPath();
    c.moveTo(p.x - 1.6 * k, p.y);
    c.lineTo(p.x - 2.2 * k, p.y - 3.4 * k * Math.max(0.25, L.tall));
    c.moveTo(p.x + 0.4 * k, p.y);
    c.lineTo(p.x + 1.2 * k, p.y - 4.2 * k * Math.max(0.25, L.tall));
    c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------- dust

const PUFFS = (() => {
  const r = prng(53);
  return Array.from({ length: 26 }, () => ({ u: r(), v: r() * 2 - 1, h: r(), w: 0.6 + r() * 0.9, ph: r() * TAU, warm: r() }));
})();

/**
 * Dust hanging over a stretch of ground, lit from behind by the low sun: soft, slow, and
 * brightest towards the light. (x0..x1, y) is the stretch; `amount` 0..1.
 */
export function dustOver(c: Ctx, L: View | undefined, life: number, x0: number, x1: number, y: number, depth: number, amount: number) {
  if (amount <= 0.003) return;
  for (const p of PUFFS) {
    // each drifts slowly down the stretch and comes round again, fading at both ends
    const u = (p.u + life * 0.006 * p.w) % 1;
    const gx = lerp(x0, x1, u);
    const gy = y + p.v * depth;
    const q = L ? L.at(gx, gy) : { x: gx, y: gy, s: 1 };
    const tall = L ? L.tall : 0;
    const rise = (14 + p.h * 60) * q.s * tall;
    const rx = (110 + 150 * p.w) * q.s;
    const ry = rx * lerp(0.42, 0.2 + 0.25 * p.h, tall);
    const ends = Math.sin(Math.PI * u) ** 0.6;
    const breathe = 0.8 + 0.2 * Math.sin(life * 0.13 + p.ph);
    haze(c, q.x, q.y - rise, rx, ry, p.warm < 0.6 ? C.dust : C.amber, 0.085 * amount * ends * breathe);
  }
}
