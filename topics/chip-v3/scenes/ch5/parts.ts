/**
 * Chapter 5's shared pictures: the ring of machines a wafer goes round for every layer, one
 * layer seen from the side as it is made, and the chip's cross-section: the city of wires.
 */
import { clamp, ease, lerp, hexMix, prng, rgba, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, rrect, streak } from '../../../../src/engine/house';
import { CHIP, CX } from '../../look';
import { hairline, serif } from '../kit';
import { block, machine, pane } from '../ch4/machine';

// ---------------------------------------------------------------- the ring

export const STEPS = ['deposit', 'print', 'etch', 'clean', 'check'] as const;
export const PRINT = 1;
export const RING = { x: CX, y: 288, rx: 520, ry: 182, inner: [0.74, 0.6] as [number, number] };
const ANGLES = [-126, -54, 18, 90, 162].map((d) => (d * Math.PI) / 180);
/** Where station `i` stands. */
export const stationAt = (i: number): [number, number] => [RING.x + RING.rx * Math.cos(ANGLES[i]), RING.y + RING.ry * Math.sin(ANGLES[i])];
/** A point of the track the wafer rides, `at` in stations (1.5 is half way from print to etch). */
export function trackAt(at: number): [number, number] {
  const i = Math.floor(at);
  const ang = lerp(ANGLES[((i % 5) + 5) % 5] + Math.floor(i / 5) * TAU, ANGLES[(((i + 1) % 5) + 5) % 5] + Math.floor((i + 1) / 5) * TAU, at - i);
  return [RING.x + RING.rx * RING.inner[0] * Math.cos(ang), RING.y + RING.ry * RING.inner[1] * Math.sin(ang)];
}
/** The light machine's size as one station of the ring. */
export const SMALL = 0.3;

/**
 * How far a machine's `work` must go for the picture in its window to come round to where it
 * began (0 for a window that does not move): a whole fall of the film's specks, a whole wave of
 * the wash. A machine that is given a whole number of these while it is lit is, when it goes
 * dark again, exactly as it was.
 */
export const WORK_CYCLE = [1 / 0.35, 0, 0, TAU / 2.4, 0];

/**
 * One of the other machines: a cabinet with a window that says what it does. `work` is how far
 * what its window shows has got, for a shot that lights it slowly (without it, the window runs
 * on the film's clock at the pace of `lit`, as a station does when the wafer docks).
 */
function tool(c: Ctx, kind: number, lit: number, film: number, work?: number) {
  block(c, -96, -52, 192, 92, lit);
  block(c, -90, 40, 180, 12, lit, 3);
  block(c, 52, -74, 44, 22, lit, 4);
  pane(c, -78, -36, 112, 60, 7);
  const ink = rgba(hexMix(CHIP.line, CHIP.hot, lit), 0.6 + 0.4 * lit);
  c.save();
  c.strokeStyle = ink;
  c.fillStyle = ink;
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.translate(-22, -6);
  if (kind === 0) {
    // deposit: a film settling on the surface
    for (let i = 0; i < 9; i++) {
      const fall = ((work !== undefined ? work * 0.35 : film * 0.35 * lit) + i * 0.37) % 1;
      c.globalAlpha = 0.9 * (work !== undefined ? lerp(0.5, 1 - fall * 0.6, clamp(lit * 6)) : lit > 0 ? 1 - fall * 0.6 : 0.5);
      c.beginPath();
      c.arc(-40 + i * 10, -16 + 24 * (lit > 0 || work !== undefined ? fall : (i * 0.37) % 1), 1.8, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    c.fillRect(-44, 14, 88, 4);
  } else if (kind === 2) {
    // etch: carved to a comb
    for (let i = 0; i < 6; i++) c.fillRect(-44 + i * 16, -6, 8, 20);
    c.fillRect(-44, 14, 88, 4);
  } else if (kind === 3) {
    // clean: a wash
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      for (let x = -42; x <= 42; x += 3) c.lineTo(x, -12 + k * 12 + 4 * Math.sin(x / 7 + k + (work !== undefined ? work * 2.4 : film * 2.4 * lit)));
      c.stroke();
    }
  } else {
    // check: a look through a glass
    c.beginPath();
    c.arc(-6, 0, 15, 0, TAU);
    c.stroke();
    c.beginPath();
    c.moveTo(5, 11);
    c.lineTo(20, 24);
    c.stroke();
  }
  c.restore();
  c.fillStyle = rgba(CHIP.pale, 0.5 + 0.5 * lit);
  c.fillRect(48, 12, 30, 4);
}

/**
 * The ring: every station at its place. `a`, `lit` and `named` are per station; `print` places
 * the light machine; `work`, per station, is how far its window has got (see `tool`).
 */
export function ring(
  c: Ctx,
  o: { a: number[]; lit: number[]; named: number[]; fs: number; film: number; track?: number; print?: { x: number; y: number; s: number }; work?: (number | undefined)[] },
) {
  // the track the wafer rides
  if (o.track) {
    c.beginPath();
    c.ellipse(RING.x, RING.y, RING.rx * RING.inner[0], RING.ry * RING.inner[1], 0, 0, TAU);
    c.setLineDash([3, 9]);
    hairline(c, 0.5 * o.track, 1.4, CHIP.line);
    c.stroke();
    c.setLineDash([]);
  }
  for (let i = 0; i < 5; i++) {
    const a = o.a[i];
    if (a <= 0.003) continue;
    let [x, y] = stationAt(i);
    let s = i === PRINT ? SMALL : 1;
    if (i === PRINT && o.print) ({ x, y, s } = o.print);
    c.save();
    c.translate(x, y);
    c.globalAlpha = a;
    if (o.lit[i] > 0) glow(c, 0, 0, 170, CHIP.violet, 0.5 * o.lit[i]);
    if (i === PRINT) {
      c.scale(s, s);
      machine(c, { lit: o.lit[i], film: o.film });
    } else tool(c, i, o.lit[i], o.film, o.work?.[i]);
    c.restore();
    // (the two at the top are named above, clear of the wafer that docks beneath them)
    const below = i < 2 ? (i === PRINT ? -52 : -84) : 86;
    serif(c, STEPS[i], x, y + below, o.fs, hexMix(CHIP.dim, CHIP.hot, o.lit[i]), a * o.named[i], 'center', 460);
  }
}

// ---------------------------------------------------------------- one layer, from the side

export const FILM = '#6A52E0';
const WIRE = '#6F8BFF';
const KEPT: [number, number][] = [
  [0.04, 0.16],
  [0.24, 0.3],
  [0.38, 0.56],
  [0.64, 0.7],
  [0.8, 0.94],
];

/**
 * One layer being made, seen from the side, on a surface whose middle is (x, y).
 * `s` runs 0 to 5: a film is laid (0 to 1), the pattern is drawn on it in light (1 to 2), what
 * the pattern leaves uncovered is carved away (2 to 3), it is washed (3 to 4) and looked over (4 to 5).
 */
export function layerDemo(c: Ctx, x: number, y: number, w: number, s: number, a = 1) {
  if (a <= 0.003) return;
  const h = w * 0.085;
  const x0 = x - w / 2;
  const [dep, print, etch, clean, check] = [0, 1, 2, 3, 4].map((k) => clamp(s - k));
  c.save();
  c.globalAlpha *= a;
  // what was there before
  const under = c.createLinearGradient(0, y, 0, y + h * 1.3);
  under.addColorStop(0, '#22216A');
  under.addColorStop(1, '#0C0C38');
  c.fillStyle = under;
  c.fillRect(x0, y, w, h * 1.3);
  hairline(c, 0.6, 1.3, CHIP.line);
  c.beginPath();
  c.moveTo(x0, y);
  c.lineTo(x0 + w, y);
  c.stroke();
  // the film: everywhere at first, then only where the pattern covers it
  const fh = h * ease.out(dep);
  const body = hexMix(FILM, WIRE, clean);
  if (fh > 0.3) {
    const low = fh * (1 - ease.io(etch));
    c.fillStyle = rgba(FILM, 0.85);
    if (low > 0.3) c.fillRect(x0, y - low, w, low);
    c.fillStyle = rgba(body, 0.95);
    for (const [k0, k1] of KEPT) c.fillRect(x0 + k0 * w, y - fh, (k1 - k0) * w, fh);
    // the surface of the film catches the light
    hairline(c, 0.5 * (1 - etch), 1, CHIP.pale);
    c.beginPath();
    c.moveTo(x0, y - fh);
    c.lineTo(x0 + w, y - fh);
    c.stroke();
  }
  // the pattern, drawn in light from left to right
  if (print > 0) {
    const upTo = ease.io(print);
    const held = 1 - clean;
    for (const [k0, k1] of KEPT) {
      const k = Math.min(k1, upTo);
      if (k <= k0) continue;
      c.fillStyle = rgba(CHIP.hot, 0.95 * Math.max(held, 0.55 * check));
      c.fillRect(x0 + k0 * w, y - fh - 3, (k - k0) * w, 3);
      glow(c, x0 + ((k0 + k) / 2) * w, y - fh, (k - k0) * w * 0.7 + 10, CHIP.violet, 0.5 * held);
    }
    if (print < 1) {
      const bx = x0 + upTo * w;
      streak(c, bx, y - fh - h * 1.2, 5, h * 2.2, CHIP.hot, 0.9, 0);
      glow(c, bx, y - fh, 26, CHIP.hot, 0.8);
    }
  }
  // carving: the dust of it, while it goes
  if (etch > 0 && etch < 1) haze(c, x, y - fh * 0.6, w * 0.5, h * 0.9, CHIP.pale, 0.16 * Math.sin(Math.PI * etch));
  // the wash, and the look
  if (clean > 0 && clean < 1) {
    const wx = x0 + clean * w;
    streak(c, wx, y - fh * 0.5, 34, h * 1.6, CHIP.pale, 0.7 * Math.sin(Math.PI * clean), 0);
  }
  if (check > 0 && check < 1) {
    const sx = x0 + check * w;
    hairline(c, 0.9, 1.4, CHIP.hot);
    c.beginPath();
    c.moveTo(sx, y - fh - h * 1.4);
    c.lineTo(sx, y + 4);
    c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------- the city of wires

export const CITY = { x0: 330, x1: 1270, base: 496, n: 13, euv: 3 };
interface Wire {
  x: number;
  w: number;
  via: boolean;
}
interface Layer {
  y: number;
  h: number;
  gap: number;
  wires: Wire[];
}
/** The wire layers, bottom up: each a little thicker and coarser than the one beneath. */
export const LAYERS: Layer[] = (() => {
  const rnd = prng(73);
  const out: Layer[] = [];
  let y = CITY.base - 15;
  for (let i = 0; i < CITY.n; i++) {
    const h = 8 + 1.6 * i;
    const gap = 6 + 0.8 * i;
    const pitch = 13 * 1.17 ** i;
    y -= gap + h;
    const wires: Wire[] = [];
    let x = CITY.x0 + rnd() * pitch * 0.5;
    while (x < CITY.x1 - pitch * 0.6) {
      const w = Math.min(pitch * (1 + Math.floor(rnd() * 4)), CITY.x1 - x);
      wires.push({ x, w, via: rnd() < 0.75 });
      x += w + pitch * (0.55 + rnd() * 0.4);
    }
    out.push({ y, h, gap, wires });
  }
  return out;
})();
export const CITY_TOP = LAYERS[LAYERS.length - 1].y;

/**
 * While a shot waits on the city: light climbs it, layer after layer, from the switches to
 * the top, the way it was built, and comes round again. `w` is how long the shot has waited,
 * `top` how many layers are up; the answer is how much of that light layer `i` has (0 to 1).
 * A crest starts below the street and leaves above the roof, so no climb has a start to see;
 * and a second follows half a round behind the first, so the city is never without one.
 */
export const CLIMB = 9;
export function climbing(i: number, w: number, top = CITY.n): number {
  if (w <= 0) return 0;
  const round = (CLIMB * (top + 4)) / (CITY.n + 4);
  let most = 0;
  for (const behind of [0, 0.5]) {
    const lap = w / round - behind;
    if (lap < 0) continue;
    const crest = lerp(-2.5, top + 1.5, lap % 1);
    most = Math.max(most, Math.exp(-(((i - crest) / 1.3) ** 2)));
  }
  return most;
}

/**
 * The cross-section. `built` is how many wire layers are up (the one being made is filled from
 * the left); `euv` lights the finest few violet, `rest` lights the others blue. `light`, if
 * given, says how brightly each layer is lit just now (in place of its group's light): 1 is a
 * layer fully lit, and anything over 1 is light passing through it, which whitens its wires.
 */
export function city(c: Ctx, o: { built: number; euv?: number; rest?: number; a?: number; from?: number; light?: (i: number) => number }) {
  const a = o.a ?? 1;
  if (a <= 0.003) return;
  const euv = o.euv ?? 0;
  const rest = o.rest ?? 0;
  c.save();
  c.globalAlpha *= a;
  // the silicon, and the switches at street level
  const ground = c.createLinearGradient(0, CITY.base, 0, CITY.base + 30);
  ground.addColorStop(0, '#2B2A7A');
  ground.addColorStop(1, '#0C0C38');
  c.fillStyle = ground;
  c.fillRect(CITY.x0 - 24, CITY.base, CITY.x1 - CITY.x0 + 48, 30);
  hairline(c, 0.7, 1.3, CHIP.pale);
  c.beginPath();
  c.moveTo(CITY.x0 - 24, CITY.base);
  c.lineTo(CITY.x1 + 24, CITY.base);
  c.stroke();
  c.fillStyle = rgba(hexMix(CHIP.pale, CHIP.violet, euv), 0.85);
  for (let x = CITY.x0; x < CITY.x1 - 4; x += 10.4) c.fillRect(x, CITY.base - 12, 4.6, 12);
  // the wires
  if (euv > 0) {
    const top = LAYERS[CITY.euv - 1].y;
    haze(c, (CITY.x0 + CITY.x1) / 2, (top + CITY.base) / 2, (CITY.x1 - CITY.x0) * 0.62, (CITY.base - top) * 1.6, CHIP.violet, 0.5 * euv);
  }
  for (let i = o.from ?? 0; i < Math.min(CITY.n, Math.ceil(o.built)); i++) {
    const L = LAYERS[i];
    const amount = clamp(o.built - i);
    const fine = i < CITY.euv;
    const given = o.light ? Math.max(0, o.light(i)) : fine ? euv : rest;
    const light = clamp(given);
    const over = clamp(given - 1);
    const plain = fine ? hexMix('#5B7BFF', '#B48CFF', euv) : hexMix('#4A66E8', '#7F9BFF', rest);
    const colour = over > 0 ? hexMix(plain, CHIP.hot, 0.6 * over) : plain;
    c.save();
    if (amount < 1) {
      c.beginPath();
      c.rect(CITY.x0 - 2, L.y - 2, (CITY.x1 - CITY.x0 + 4) * amount, L.h + L.gap + 4);
      c.clip();
    }
    c.fillStyle = rgba(colour, 0.62 + 0.36 * light);
    for (const wire of L.wires) {
      rrect(c, wire.x, L.y, wire.w, L.h, Math.min(2.5, L.h / 3));
      c.fill();
      if (wire.via) c.fillRect(wire.x + wire.w * 0.18, L.y + L.h, Math.min(5 + i, wire.w * 0.4), L.gap);
    }
    // each wire's top edge, lit
    c.fillStyle = rgba(CHIP.hot, 0.3 + 0.5 * light);
    for (const wire of L.wires) c.fillRect(wire.x + 1.5, L.y, wire.w - 3, 1.2);
    c.restore();
    if (amount < 1) glow(c, CITY.x0 + (CITY.x1 - CITY.x0) * amount, L.y + L.h / 2, 30, CHIP.hot, 0.7);
  }
  c.restore();
}
