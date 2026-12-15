/**
 * The camera the herd is seen through: a crane. It looks at a point on the ground (the
 * target) from an elevation, anywhere from just above the grass (the side-on view against the
 * sun) to straight overhead (the herd as a shape on the land), and every shot of the herd is
 * one setting of it. Rising from one to the other is one continuous move.
 *
 * The ground is the plane (x, z): x runs to the right of the low view, z runs away from the
 * camera, towards the sun. Height is `h`, up.
 */
export interface Cam {
  /** The point on the ground the camera looks at. */
  tx: number;
  tz: number;
  /** Elevation, radians: 0 at ground level looking level, π/2 straight down. */
  elev: number;
  /** Stage units per world unit, at the target. */
  S: number;
  /** How strong the perspective is: 1 / the camera's distance from the target. 0 is none. */
  k: number;
  /** Where the target sits on the stage. */
  px: number;
  py: number;
}

/** A camera with its trigonometry done once per frame. */
export interface Lens extends Cam {
  se: number;
  ce: number;
}
export const lens = (cam: Cam): Lens => ({ ...cam, se: Math.sin(cam.elev), ce: Math.cos(cam.elev) });

/** A point of the world on the stage. `w` is how much nearer things are larger there (1 at the target). */
export interface Seen {
  x: number;
  y: number;
  w: number;
  /** The point as the camera has it: across, up its view, and away along it. */
  dx: number;
  yc: number;
}

/** Pass `out` to reuse an object from frame to frame. */
export function see(L: Lens, x: number, h: number, z: number, out: Seen = { x: 0, y: 0, w: 1, dx: 0, yc: 0 }): Seen {
  const dx = x - L.tx;
  const dz = z - L.tz;
  const yc = h * L.ce + dz * L.se;
  const w = 1 / Math.max(0.05, 1 + L.k * (dz * L.ce - h * L.se));
  out.x = L.px + L.S * w * dx;
  out.y = L.py - L.S * w * yc;
  out.w = w;
  out.dx = dx;
  out.yc = yc;
  return out;
}

/** How a small step (a, b, c) in the world (across, up, away) moves a point on the stage, at `p`. */
export function step(L: Lens, p: Seen, a: number, b: number, c: number): [number, number] {
  const dyc = b * L.ce + c * L.se;
  const dd = c * L.ce - b * L.se;
  const q = L.S * p.w * p.w * L.k * dd;
  return [L.S * p.w * a - q * p.dx, -L.S * p.w * dyc + q * p.yc];
}

/** Where the horizon is on the stage, or null if it is not a line the camera can see. */
export function horizon(L: Lens): number | null {
  if (L.k <= 1e-9 || L.ce < 0.02) return null;
  return L.py - (L.S / L.k) * (L.se / L.ce);
}

/** The ground under a row of the stage: how far away it is (z), and the stage units per world unit along it. */
export function groundRow(L: Lens, y: number): { z: number; s: number } | null {
  const Y = (L.py - y) / L.S;
  const den = L.se - Y * L.k * L.ce;
  if (den <= 1e-6) return null;
  const dz = Y / den;
  return { z: L.tz + dz, s: L.S / (1 + L.k * dz * L.ce) };
}

/** Mix two cameras. */
export function between(a: Cam, b: Cam, t: number): Cam {
  const m = (p: number, q: number) => p + (q - p) * t;
  return { tx: m(a.tx, b.tx), tz: m(a.tz, b.tz), elev: m(a.elev, b.elev), S: m(a.S, b.S), k: m(a.k, b.k), px: m(a.px, b.px), py: m(a.py, b.py) };
}
