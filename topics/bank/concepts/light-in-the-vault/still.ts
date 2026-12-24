/**
 * Concept 3, "Light in the vault": the vault is real, colossal and empty, all cold steel and
 * shadow, and the only thing in it is light. Money is a number that is switched on: typed
 * numerals glowing in the dark, lighting the bare shelves. A promise that is not money is the
 * same numerals, unlit. Monumental and still: scale does the work.
 *
 *   npx tsx scripts/draw.ts topics/bank/concepts/light-in-the-vault/still.ts hero topics/bank/concepts/light-in-the-vault/1.3-hero.png
 *   npx tsx scripts/draw.ts topics/bank/concepts/light-in-the-vault/still.ts signature topics/bank/concepts/light-in-the-vault/2.4-new-money.png
 */
import { TAU, clamp, lerp, offscreen, prng, type Ctx } from '../../../../src/engine/draw';
import { H, SANS, W, caption, glow, grain, soft, vignette } from '../kit';

const MINT = '186,255,238'; // the light a number gives
const SCRIM: [number, number, number] = [2, 6, 6];
const AMB = [6, 11, 13]; // steel with no light on it
const LIT = [128, 222, 208]; // steel in the number's light
const FOG = [2, 6, 7];

type V3 = [number, number, number];
interface Cam {
  cx: number;
  cy: number;
  f: number;
}
interface Light {
  p: V3;
  /** the distance at which the light has fallen to half */
  reach: number;
  power: number;
  /** how quickly the dark takes over beyond that (1 is gentle) */
  hard?: number;
}
interface Room {
  /** half the width; the walls are at x = -a and +a */
  a: number;
  /** ceiling and floor (y grows downwards; the camera is at 0) */
  yc: number;
  yf: number;
  z0: number;
  z1: number;
  /** where the dark closes in */
  fog: number;
  /** the length of one bay of shelving */
  bay: number;
}

const proj = (cam: Cam, p: V3): [number, number] => [cam.cx + (cam.f * p[0]) / p[2], cam.cy + (cam.f * p[1]) / p[2]];

/** The colour of a patch of steel at p, facing n, in the light. */
function shade(p: V3, n: V3, light: Light, room: Room, albedo = 1): string {
  const d: V3 = [light.p[0] - p[0], light.p[1] - p[1], light.p[2] - p[2]];
  const dist2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  const dist = Math.sqrt(dist2) || 1;
  const facing = Math.max(0, (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / dist);
  const fall = Math.pow((light.reach * light.reach) / (light.reach * light.reach + dist2), light.hard ?? 1);
  const I = light.power * fall * (0.12 + 0.88 * facing) * albedo;
  const fog = clamp((p[2] - room.z0) / (room.fog - room.z0));
  const k = fog * fog * 0.92;
  const ch = (i: number) => Math.round(lerp(Math.min(255, AMB[i] * albedo + LIT[i] * I), FOG[i], k));
  return `rgb(${ch(0)},${ch(1)},${ch(2)})`;
}

function quad3(c: Ctx, cam: Cam, pts: V3[], fill: string) {
  c.beginPath();
  pts.forEach((p, i) => {
    const [x, y] = proj(cam, p);
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  });
  c.closePath();
  c.fillStyle = fill;
  c.strokeStyle = fill;
  c.lineWidth = 0.9;
  c.fill();
  c.stroke();
}

const mid = (pts: V3[]): V3 => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
  pts.reduce((s, p) => s + p[2], 0) / pts.length,
];

/**
 * The hall of the vault, seen down its length: floor, ceiling, back wall, and on either side
 * bare shelves in bays, lit only by `light`. Everything is small patches of steel, each given
 * the light that reaches it, drawn from the far end towards the camera.
 */
function hall(c: Ctx, cam: Cam, room: Room, light: Light) {
  const { a, yc, yf, z0, z1 } = room;
  const NZ = 150;
  const zs: number[] = [];
  for (let i = 0; i <= NZ; i++) zs.push(z0 * Math.pow(z1 / z0, i / NZ));
  const patch = (pts: V3[], n: V3, albedo = 1) => quad3(c, cam, pts, shade(mid(pts), n, light, room, albedo));

  c.fillStyle = `rgb(${FOG.join(',')})`;
  c.fillRect(0, 0, W, H);
  // back wall
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 8; j++) {
      const x0 = lerp(-a, a, i / 12);
      const x1 = lerp(-a, a, (i + 1) / 12);
      const y0 = lerp(yc, yf, j / 8);
      const y1 = lerp(yc, yf, (j + 1) / 8);
      patch([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, -1], 0.8);
    }
  // floor (polished: it takes the light well) and ceiling
  const NX = 30;
  for (let k = NZ - 1; k >= 0; k--) {
    for (let i = 0; i < NX; i++) {
      const x0 = lerp(-a, a, i / NX);
      const x1 = lerp(-a, a, (i + 1) / NX);
      patch([[x0, yf, zs[k]], [x1, yf, zs[k]], [x1, yf, zs[k + 1]], [x0, yf, zs[k + 1]]], [0, -1, 0], 0.9);
      patch([[x0, yc, zs[k]], [x1, yc, zs[k]], [x1, yc, zs[k + 1]], [x0, yc, zs[k + 1]]], [0, 1, 0], 0.55);
    }
  }
  // the long seams of the floor plates
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.strokeStyle = 'rgba(0,0,0,0.42)';
  c.lineWidth = 1.2;
  for (const x of [-a * 0.5, 0, a * 0.5]) {
    c.beginPath();
    c.moveTo(...proj(cam, [x, yf, z0]));
    c.lineTo(...proj(cam, [x, yf, z1]));
    c.stroke();
  }
  c.restore();

  // the sides: bays of bare shelving, far to near
  const BAY = room.bay;
  const DEEP = 1.15; // how far the shelves stand out from the wall
  const boards = [-3.1, -1.95, -0.8, 0.5, 1.75];
  const NY = 22;
  const bays: number[] = [];
  for (let z = Math.ceil(z1 / BAY) * BAY; z >= z0 - BAY; z -= BAY) bays.push(z);
  for (const s of [-1, 1]) {
    for (const zb of bays) {
      const za = Math.max(z0, zb);
      const zc = Math.min(z1, zb + BAY);
      if (zc <= za) continue;
      const STEPS = 18;
      const zz = (u: number) => lerp(za, zc, u);
      // the wall behind the shelves
      for (let k = STEPS - 1; k >= 0; k--)
        for (let j = 0; j < NY; j++) {
          const y0 = lerp(yc, yf, j / NY);
          const y1 = lerp(yc, yf, (j + 1) / NY);
          patch([[s * a, y0, zz(k / STEPS)], [s * a, y0, zz((k + 1) / STEPS)], [s * a, y1, zz((k + 1) / STEPS)], [s * a, y1, zz(k / STEPS)]], [-s, 0, 0], 0.72);
        }
      // the boards: we see the underside of those above the eye, the top of those below
      const order = [...boards].sort((p, q) => Math.abs(q) - Math.abs(p));
      for (const y of order) {
        const n: V3 = y < 0 ? [0, 1, 0] : [0, -1, 0];
        const face = y < 0 ? y + 0.13 : y;
        for (let k = STEPS - 1; k >= 0; k--) {
          const zA = zz(k / STEPS);
          const zB = zz((k + 1) / STEPS);
          patch([[s * a, face, zA], [s * (a - DEEP), face, zA], [s * (a - DEEP), face, zB], [s * a, face, zB]], n, 0.85);
          patch([[s * (a - DEEP), y, zA], [s * (a - DEEP), y, zB], [s * (a - DEEP), y + 0.13, zB], [s * (a - DEEP), y + 0.13, zA]], [-s, 0, 0], 0.95);
        }
      }
      // the fin that closes the bay on the camera's side: lit if the light is on our side of it
      if (zb >= z0) {
        for (let j = 0; j < NY; j++) {
          const y0 = lerp(yc, yf, j / NY);
          const y1 = lerp(yc, yf, (j + 1) / NY);
          patch([[s * a, y0, zb], [s * (a - DEEP), y0, zb], [s * (a - DEEP), y1, zb], [s * a, y1, zb]], [0, 0, -1], 0.75);
          patch([[s * (a - DEEP), y0, zb], [s * (a - DEEP), y0, zb + 0.28], [s * (a - DEEP), y1, zb + 0.28], [s * (a - DEEP), y1, zb]], [-s, 0, 0], 0.9);
        }
      }
    }
  }
}

/** Numerals of light, typed into the air: a white-hot core, and the glow it throws. */
function litNumber(c: Ctx, text: string, x: number, y: number, size: number, cursor = false) {
  c.save();
  c.font = `300 ${size}px ${SANS}`;
  c.letterSpacing = `${size * 0.05}px`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = c.measureText(text).width;
  glow(c, x, y, w * 1.25, MINT, 0.2, 0.62);
  glow(c, x, y, w * 0.7, MINT, 0.2, 0.5);
  c.globalCompositeOperation = 'lighter';
  for (const [blur, alpha] of [[size * 0.6, 0.55], [size * 0.25, 0.7], [size * 0.09, 0.9]]) {
    c.shadowColor = `rgba(${MINT},${alpha})`;
    c.shadowBlur = blur;
    c.fillStyle = `rgba(${MINT},0.35)`;
    c.fillText(text, x, y);
  }
  c.shadowBlur = size * 0.04;
  c.shadowColor = 'rgba(255,255,255,0.9)';
  c.fillStyle = '#f4fff9';
  c.fillText(text, x, y);
  if (cursor) {
    const cx = x + w / 2 + size * 0.2;
    c.shadowColor = `rgba(${MINT},0.9)`;
    c.shadowBlur = size * 0.3;
    c.fillStyle = 'rgba(226,255,243,0.95)';
    c.fillRect(cx, y - size * 0.47, size * 0.07, size * 0.86);
    c.fillRect(cx, y - size * 0.47, size * 0.07, size * 0.86);
  }
  c.restore();
  // the long thin flare a bright thing leaves in a lens
  c.save();
  c.globalCompositeOperation = 'lighter';
  const fl = c.createLinearGradient(x - w * 1.6, 0, x + w * 1.6, 0);
  fl.addColorStop(0, `rgba(${MINT},0)`);
  fl.addColorStop(0.5, `rgba(${MINT},0.2)`);
  fl.addColorStop(1, `rgba(${MINT},0)`);
  c.fillStyle = fl;
  c.fillRect(x - w * 1.6, y - 1.2, w * 3.2, 2.4);
  c.restore();
}

/**
 * The same numerals with no light in them, standing on a shelf along the wall at x: dark glass,
 * a shape against the lit steel behind it, with a hair of light on the edges that face the
 * number. Runs from zFar (its first figure) to zNear, its feet on yBase, `h` tall.
 */
function shelfNumber(c: Ctx, cam: Cam, text: string, x: number, yBase: number, h: number, zFar: number, zNear: number) {
  const S = 240;
  const probe = offscreen(8, 8)[1];
  probe.font = `300 ${S}px ${SANS}`;
  probe.letterSpacing = `${S * 0.05}px`;
  const w = Math.ceil(probe.measureText(text).width) + 24;
  const [cv, g] = offscreen(w, S);
  g.font = probe.font;
  g.letterSpacing = probe.letterSpacing;
  g.textBaseline = 'alphabetic';
  const base = S * 0.82;
  g.fillStyle = `rgba(${MINT},1)`;
  g.fillText(text, 12 - S * 0.016, base);
  g.fillStyle = '#061011';
  g.fillText(text, 12, base);
  // the same shape in one flat tone: the sides of the figures, which have some depth to them
  const [side, sg] = offscreen(w, S);
  sg.font = probe.font;
  sg.letterSpacing = probe.letterSpacing;
  sg.textBaseline = 'alphabetic';
  sg.fillStyle = '#2c665e';
  sg.fillText(text, 12, base);
  const digit = 0.7; // the height of a figure, as a share of the type size
  const top = yBase - (h * 0.82) / digit;
  const tall = h / digit;
  // where it stands on the board
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.5)';
  c.beginPath();
  for (const [dx, z] of [[-0.1, zFar + 0.1], [-0.1, zNear - 0.1], [0.5, zNear - 0.1], [0.5, zFar + 0.1]]) c.lineTo(cam.cx + (cam.f * (x + dx)) / z, cam.cy + (cam.f * yBase) / z);
  c.fill();
  c.restore();
  const n = Math.ceil(w / 2);
  const LAYERS = 9;
  for (let l = LAYERS; l >= 0; l--) {
    const xl = x + (l / LAYERS) * 0.22;
    for (let i = 0; i < n; i++) {
      const z0 = lerp(zFar, zNear, i / n);
      const z1 = lerp(zFar, zNear, (i + 1) / n);
      const zm = (z0 + z1) / 2;
      const X0 = cam.cx + (cam.f * xl) / z0;
      const X1 = cam.cx + (cam.f * xl) / z1;
      c.drawImage(l ? side : cv, (i / n) * w, 0, w / n, S, X0, cam.cy + (cam.f * top) / zm, X1 - X0 + 0.7, (cam.f * tall) / zm);
    }
  }
}

/** What a polished floor gives back: the number again, upside down and smeared. */
function reflection(c: Ctx, text: string, x: number, y: number, size: number, floorY: number, alpha: number) {
  soft(
    c,
    size * 0.13,
    (g) => {
      g.font = `300 ${size}px ${SANS}`;
      g.letterSpacing = `${size * 0.05}px`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.translate(x, 2 * floorY - y);
      g.scale(1, -1.9);
      g.shadowColor = `rgba(${MINT},0.9)`;
      g.shadowBlur = size * 0.4;
      g.fillStyle = `rgba(${MINT},0.9)`;
      g.fillText(text, 0, 0);
      g.fillText(text, 0, 0);
    },
    alpha,
    'lighter',
  );
}

/** Dust hanging in the light. */
function dust(c: Ctx, x: number, y: number, spread: number, n: number, seed: number) {
  const rand = prng(seed);
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU;
    const d = Math.pow(rand(), 0.7) * spread;
    const r = 0.6 + Math.pow(rand(), 3) * 3.2;
    glow(c, x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d * 0.7, r * 2.4, MINT, (0.1 + rand() * 0.3) * (1 - d / spread));
  }
}

/** A person, as simple as a person can be: a small standing shape in a long coat, against the light. */
function figure(c: Ctx, x: number, feet: number, h: number) {
  c.save();
  c.fillStyle = '#010303';
  const head = h * 0.072;
  c.beginPath();
  c.ellipse(x + h * 0.005, feet - h + head * 1.1, head, head * 1.12, 0, 0, TAU);
  c.fill();
  const top = feet - h + head * 2.5;
  const sh = h * 0.125;
  c.beginPath();
  c.moveTo(x - sh * 0.3, top - head * 0.5);
  c.lineTo(x + sh * 0.32, top - head * 0.5);
  c.quadraticCurveTo(x + sh * 0.95, top + h * 0.01, x + sh, top + h * 0.09);
  c.quadraticCurveTo(x + sh * 1.12, feet - h * 0.5, x + sh * 1.02, feet - h * 0.3);
  c.lineTo(x + sh * 0.6, feet - h * 0.3);
  c.lineTo(x + sh * 0.56, feet);
  c.lineTo(x + sh * 0.1, feet);
  c.lineTo(x + sh * 0.03, feet - h * 0.28);
  c.lineTo(x - sh * 0.08, feet);
  c.lineTo(x - sh * 0.56, feet);
  c.lineTo(x - sh * 0.62, feet - h * 0.3);
  c.lineTo(x - sh * 1.02, feet - h * 0.3);
  c.quadraticCurveTo(x - sh * 1.1, feet - h * 0.5, x - sh, top + h * 0.09);
  c.quadraticCurveTo(x - sh * 0.95, top + h * 0.01, x - sh * 0.3, top - head * 0.5);
  c.closePath();
  c.fill();
  c.restore();
}

/** 1.2 to 1.3: the vault stands open, and there is no cash in it. There is only a number. */
export function hero(c: Ctx) {
  const cam: Cam = { cx: 700, cy: 404, f: 1000 };
  const room: Room = { a: 6, yc: -4.3, yf: 3, z0: 11.2, z1: 66, fog: 74, bay: 5 };
  const NUM: V3 = [0, 0.15, 25];
  const light: Light = { p: NUM, reach: 8, power: 1.15 };
  const R = 292; // the doorway
  const RI = (R * 10) / 11.3; // its far edge, through the thickness of the wall
  const size = (cam.f * 2.1) / NUM[2];
  const [nx, ny] = proj(cam, NUM);
  const floorY = cam.cy + (cam.f * room.yf) / NUM[2];

  // inside
  soft(c, 1.1, (g) => hall(g, cam, room, light));
  reflection(c, '2,000', nx, ny, size, floorY, 0.5);
  glow(c, nx, ny, 330, MINT, 0.1);
  dust(c, nx, ny, 190, 70, 5);
  litNumber(c, '2,000', nx, ny, size);

  // the wall, with the round doorway cut through it
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.arc(cam.cx, cam.cy, RI, 0, TAU, true);
  c.fillStyle = '#040808';
  c.fill('evenodd');
  c.restore();
  // the thickness of the wall: a ring of machined steel catching the light from within
  c.save();
  const ring = c.createRadialGradient(cam.cx, cam.cy, RI, cam.cx, cam.cy, R);
  ring.addColorStop(0, 'rgba(126,196,170,0.95)');
  ring.addColorStop(0.18, 'rgba(58,96,86,1)');
  ring.addColorStop(0.6, 'rgba(22,38,36,1)');
  ring.addColorStop(1, 'rgba(10,18,18,1)');
  c.beginPath();
  c.arc(cam.cx, cam.cy, R, 0, TAU);
  c.arc(cam.cx, cam.cy, RI, 0, TAU, true);
  c.fillStyle = ring;
  c.fill('evenodd');
  // brighter underfoot and overhead, where it faces the light most squarely
  c.clip('evenodd');
  glow(c, cam.cx, cam.cy + R, 200, MINT, 0.3, 0.5);
  glow(c, cam.cx, cam.cy - R, 200, MINT, 0.14, 0.5);
  c.restore();
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = `rgba(${MINT},0.5)`;
  c.lineWidth = 1.2;
  c.beginPath();
  c.arc(cam.cx, cam.cy, RI, 0, TAU);
  c.stroke();
  c.strokeStyle = `rgba(${MINT},0.28)`;
  c.beginPath();
  c.arc(cam.cx, cam.cy, R, 0, TAU);
  c.stroke();
  c.restore();

  // the wall's plates and the collar round the door
  const wallTop = c.createLinearGradient(0, 0, 0, 770);
  wallTop.addColorStop(0, 'rgba(8,14,15,0)');
  wallTop.addColorStop(1, 'rgba(14,24,24,0.5)');
  c.save();
  c.beginPath();
  c.rect(0, 0, W, 770);
  c.arc(cam.cx, cam.cy, R, 0, TAU, true);
  c.clip('evenodd');
  c.fillStyle = wallTop;
  c.fillRect(0, 0, W, 770);
  glow(c, cam.cx, cam.cy, 640, '60,110,96', 0.16);
  c.strokeStyle = 'rgba(0,0,0,0.6)';
  c.lineWidth = 2;
  for (const x of [130, 1270]) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, 770);
    c.stroke();
  }
  c.strokeStyle = 'rgba(90,140,128,0.07)';
  c.lineWidth = 1;
  for (const x of [132, 1272]) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, 770);
    c.stroke();
  }
  // collar
  const RC = 352;
  const col = c.createRadialGradient(cam.cx, cam.cy, R, cam.cx, cam.cy, RC);
  col.addColorStop(0, 'rgba(34,58,54,1)');
  col.addColorStop(0.12, 'rgba(17,30,29,1)');
  col.addColorStop(0.85, 'rgba(12,21,21,1)');
  col.addColorStop(1, 'rgba(5,9,9,1)');
  c.beginPath();
  c.arc(cam.cx, cam.cy, RC, 0, TAU);
  c.fillStyle = col;
  c.fill();
  c.strokeStyle = 'rgba(110,170,150,0.16)';
  c.beginPath();
  c.arc(cam.cx, cam.cy, RC - 1, 0, TAU);
  c.stroke();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU + 0.11;
    const bx = cam.cx + Math.cos(a) * 323;
    const by = cam.cy + Math.sin(a) * 323;
    c.fillStyle = '#060b0b';
    c.beginPath();
    c.arc(bx, by, 7, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(120,190,165,0.28)';
    c.beginPath();
    c.arc(bx - Math.cos(a) * 2.4, by - Math.sin(a) * 2.4, 5.4, 0, TAU);
    c.fill();
    c.fillStyle = '#0c1515';
    c.beginPath();
    c.arc(bx, by, 5.2, 0, TAU);
    c.fill();
  }
  c.restore();

  // the floor out here: dark, polished, with the light of the vault lying across it
  const fl = c.createLinearGradient(0, 770, 0, H);
  fl.addColorStop(0, '#060b0b');
  fl.addColorStop(1, '#020404');
  c.fillStyle = fl;
  c.fillRect(0, 770, W, 130);
  c.save();
  c.beginPath();
  c.rect(0, 770, W, 130);
  c.clip();
  glow(c, cam.cx, 778, 620, MINT, 0.34, 0.2);
  glow(c, cam.cx, 772, 300, MINT, 0.3, 0.16);
  c.restore();
  c.fillStyle = 'rgba(0,0,0,0.75)';
  c.fillRect(0, 768, W, 3);

  // the door, swung wide: a slab of steel as thick as a person is tall
  door(c, 1322, cam.cy, 404, 0.4);

  // you, at the threshold
  const feet = cam.cy + (R + RI) / 2 - 4;
  soft(
    c,
    5,
    (g) => {
      g.fillStyle = 'rgba(0,0,0,0.8)';
      g.beginPath();
      g.moveTo(cam.cx - 71, feet - 3);
      g.lineTo(cam.cx - 57, feet - 3);
      g.lineTo(cam.cx - 70, H);
      g.lineTo(cam.cx - 190, H);
      g.closePath();
      g.fill();
    },
    0.85,
  );
  figure(c, cam.cx - 64, feet - 3, 66);

  vignette(c, '0,2,2', 0.8, cam.cx, cam.cy);
  caption(c, ['What you have is a promise.'], SCRIM, '#eafff6');
  grain(c, 0.05, 9);
}

/** The vault door seen at an angle: the inner face, its rings, bolts and wheel, and its edge. */
function door(c: Ctx, x: number, y: number, R: number, k: number) {
  const thick = 58;
  c.save();
  // the edge (its thickness), away from us
  c.translate(x, y);
  const edge = c.createLinearGradient(0, -R, 0, R);
  edge.addColorStop(0, '#050909');
  edge.addColorStop(0.5, '#0d1717');
  edge.addColorStop(1, '#040707');
  c.fillStyle = edge;
  c.beginPath();
  c.ellipse(thick, 0, R * k, R, 0, 0, TAU);
  c.fill();
  c.fillRect(0, -R, thick, R * 2);
  // the face
  c.scale(k, 1);
  const face = c.createLinearGradient(-R, 0, R, 0);
  face.addColorStop(0, '#1b302d');
  face.addColorStop(0.3, '#0f1c1b');
  face.addColorStop(1, '#070d0d');
  c.fillStyle = face;
  c.beginPath();
  c.arc(0, 0, R, 0, TAU);
  c.fill();
  const ringAt = (r: number, w: number, a: number) => {
    c.strokeStyle = `rgba(0,0,0,${a})`;
    c.lineWidth = w;
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.stroke();
    c.strokeStyle = `rgba(120,190,165,${a * 0.22})`;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, r - w / 2, 0.4 * TAU, 0.62 * TAU);
    c.stroke();
  };
  ringAt(R * 0.86, 7, 0.6);
  ringAt(R * 0.6, 5, 0.5);
  ringAt(R * 0.3, 5, 0.6);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU;
    c.fillStyle = '#040808';
    c.beginPath();
    c.arc(Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93, R * 0.022, 0, TAU);
    c.fill();
  }
  // the wheel
  c.strokeStyle = '#030606';
  c.lineWidth = R * 0.035;
  c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const a = 0.3 + (i / 5) * TAU;
    c.beginPath();
    c.moveTo(Math.cos(a) * R * 0.05, Math.sin(a) * R * 0.05);
    c.lineTo(Math.cos(a) * R * 0.22, Math.sin(a) * R * 0.22);
    c.stroke();
  }
  c.beginPath();
  c.arc(0, 0, R * 0.22, 0, TAU);
  c.stroke();
  // the vault's light along the rim nearest the doorway
  c.globalCompositeOperation = 'lighter';
  for (const [w, a] of [[10, 0.1], [3, 0.35], [1.2, 0.55]]) {
    c.strokeStyle = `rgba(${MINT},${a})`;
    c.lineWidth = w / k;
    c.beginPath();
    c.arc(0, 0, R - 1, 0.36 * TAU, 0.64 * TAU);
    c.stroke();
  }
  c.restore();
  // two hinge arms back to the wall
  c.save();
  for (const hy of [y - 170, y + 170]) {
    const g = c.createLinearGradient(0, hy - 22, 0, hy + 22);
    g.addColorStop(0, '#152524');
    g.addColorStop(0.5, '#0a1212');
    g.addColorStop(1, '#030606');
    c.fillStyle = g;
    c.fillRect(1052, hy - 22, x - R * k * 0.86 - 1052, 44);
    c.fillStyle = `rgba(${MINT},0.18)`;
    c.fillRect(1052, hy - 22, x - R * k * 0.86 - 1052, 1.2);
  }
  c.restore();
}

/** 2.4: the bank types a number, and the dark hall is lit. Its twin, your promise, stays dark on the shelf. */
export function signature(c: Ctx) {
  const cam: Cam = { cx: 800, cy: 392, f: 820 };
  const room: Room = { a: 7, yc: -4.7, yf: 3, z0: 3.4, z1: 90, fog: 60, bay: 6 };
  const NUM: V3 = [-0.7, 0.2, 12.6];
  const light: Light = { p: NUM, reach: 6.2, power: 2.3, hard: 2.3 };
  const size = (cam.f * 1.8) / NUM[2];
  const [nx, ny] = proj(cam, NUM);
  const floorY = cam.cy + (cam.f * room.yf) / NUM[2];

  soft(c, 1.1, (g) => hall(g, cam, room, light));
  reflection(c, '10,000', nx, ny, size, floorY, 0.55);
  glow(c, nx, ny, 520, MINT, 0.08);
  // your promise to pay it back: the one thing on the shelves, and no light in it
  glow(c, 1375, 392, 230, MINT, 0.13, 0.6);
  shelfNumber(c, cam, '10,000', room.a - 0.62, 0.5, 1.02, 11.6, 7.3);
  dust(c, nx, ny, 300, 130, 8);
  litNumber(c, '10,000', nx, ny, size, true);

  vignette(c, '0,2,2', 0.92, nx + 60, ny);
  caption(c, ['So 10,000 dollars of new money now exists.'], SCRIM, '#eafff6');
  grain(c, 0.05, 10);
}
