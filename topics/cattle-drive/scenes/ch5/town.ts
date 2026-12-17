/**
 * Abilene, Kansas, as the film sees everything: from above, in a low light. The railroad comes
 * in from the east and stops here. On the north side of the track are the stock pens, with a
 * chute down to the cars; beyond them, one street of false-fronted stores. South of the track
 * the ground is open, and that is where the train's shadow lies.
 *
 * It is drawn in the herd's own language (herd/render.ts). From above a thing is its top, lit
 * on the sun's side: a roof, the roof of a car, the round of a boiler. What it IS is in its
 * shadow, which is its side view laid on the ground: the stepped front of a store lying across
 * the street, a locomotive's stack and cab beside the track, a windmill's wheel turning on the
 * grass. So every thing here is drawn twice, as the animals are: once in plan (`*Top`) and
 * once from the side (`*Side`), and the side view is only ever used as a shadow, or far off
 * against the sun as a silhouette (shot 5.1).
 *
 * The ground is the herd's plane: x runs east (the way the herd has been travelling all film,
 * and the way the train leaves), z runs north (up the picture). A steer is about 100 long.
 */
import { TAU, prng, type Ctx } from '../../../../src/engine/draw';
import { haze } from '../../../../src/engine/house';
import { see, type Lens, type Seen } from '../../herd/camera';

/** The way to the light along the ground, and how long a shadow is for each unit of height. */
export interface Cast {
  bearing: number;
  stretch: number;
}

// ------------------------------------------------------------------ where things are

/** The stock pens: their corners, and the alley that runs through them from the west gate. */
export const YARD = { x0: -100, x1: 1900, z0: 260, z1: 1300, alley: [730, 830] as [number, number] };
/** Where the chute meets the car, north of the track. */
export const DOOR = 84;
/** The chute up to a car's door: where it is along the track. */
export const CHUTE = 750;
/** The track runs along z = 0, and ends here. */
export const TRACK_END = -1500;
/** The train as it stands to be loaded: where its last car's coupling is. Four cars, the tender, the engine. */
const TRAIN0 = 100;
const CAR = 440;
export const CARS = 4;
const TENDER0 = TRAIN0 + CARS * CAR;
const LOCO0 = TENDER0 + 320;
/** Where the engine's stack is, along the train. */
const STACK = LOCO0 + 440;
/** The one street: its middle, and how wide it is between the fronts. */
export const STREET = { z: 2300, half: 185, x0: -1750, x1: 2550 };

interface Building {
  /** Its south-west corner, its size on the ground, the height of its walls and how much higher its ridge is. */
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rise: number;
  /** Which way its ridge runs. */
  ridge: 'x' | 'z';
  /** A false front: which end it is on, how high, and which of the three kinds. */
  front?: { at: 'n' | 's'; h: number; kind: number };
  tone: number;
  /** How much light is in its windows at night, 0..1. */
  lamp: number;
}
const BUILDINGS: Building[] = [];
{
  const rand = prng(5150);
  for (const at of ['s', 'n'] as const) {
    let x = STREET.x0 + (at === 's' ? 0 : 90);
    while (x < STREET.x1 - 300) {
      const tall = rand() < 0.28;
      const w = 290 + rand() * 230 + (tall ? 120 : 0);
      const d = 380 + rand() * 230;
      const h = (tall ? 290 : 150) + rand() * 60;
      const rise = 46 + rand() * 34;
      BUILDINGS.push({
        x,
        z: at === 's' ? STREET.z + STREET.half : STREET.z - STREET.half - d,
        w,
        d,
        h,
        rise,
        ridge: 'z',
        front: { at, h: h + rise + 24 + rand() * 44, kind: Math.floor(rand() * 3) },
        tone: Math.floor(rand() * 3),
        lamp: rand() < 0.72 ? 0.55 + rand() * 0.45 : 0,
      });
      x += w + 22 + rand() ** 2 * 170;
    }
  }
  // the depot, beside the track; a livery barn; and houses behind the street
  BUILDINGS.push({ x: -1380, z: 150, w: 640, d: 210, h: 150, rise: 80, ridge: 'x', tone: 1, lamp: 0.5 });
  BUILDINGS.push({ x: 2700, z: 1250, w: 430, d: 330, h: 210, rise: 120, ridge: 'x', tone: 2, lamp: 0 });
  for (const [x, z, w, d] of [
    [-1250, 3250, 300, 230],
    [-420, 3400, 260, 220],
    [380, 3220, 320, 240],
    [1180, 3450, 280, 220],
    [1900, 3230, 300, 230],
    [3050, 2700, 280, 220],
    [-2250, 2650, 290, 230],
  ])
    BUILDINGS.push({ x, z, w, d, h: 140 + rand() * 40, rise: 70 + rand() * 30, ridge: rand() < 0.7 ? 'x' : 'z', tone: Math.floor(rand() * 3), lamp: rand() < 0.6 ? 0.5 : 0 });
}

/** Fences, as lines on the ground: the pens, the alley, the chute's two sides. */
const FENCES: [number, number, number, number][] = [];
{
  const { x0, x1, z0, z1, alley } = YARD;
  const add = (ax: number, az: number, bx: number, bz: number) => FENCES.push([ax, az, bx, bz]);
  add(x0, z1, x1, z1);
  add(x0, z0, CHUTE - 34, z0);
  add(CHUTE + 34, z0, x1, z0);
  add(x0, z0, x0, alley[0]);
  add(x0, alley[1], x0, z1);
  add(x1, z0, x1, z1);
  add(x0, alley[1], x1, alley[1]);
  add(x0, alley[0], 590, alley[0]);
  add(710, alley[0], x1, alley[0]);
  for (const x of [400, 900, 1400]) {
    add(x, z0, x, alley[0]);
    add(x, alley[1], x, z1);
  }
  add(CHUTE - 34, DOOR, CHUTE - 34, z0);
  add(CHUTE + 34, DOOR, CHUTE + 34, z0);
}
/** Rails where horses are tied, in the street. */
const HITCH: [number, number, number, number][] = [];
for (const b of BUILDINGS) if (b.front && b.lamp > 0.7) HITCH.push([b.x + b.w * 0.2, b.front.at === 's' ? b.z - 104 : b.z + b.d + 104, b.x + b.w * 0.2 + 190, b.front.at === 's' ? b.z - 104 : b.z + b.d + 104]);
/** The hitching rails along the street, as [x0, z, x1]: where the horses in 5.3 are tied. */
export function townHitches(): [number, number, number][] {
  return HITCH.map(([x0, z, x1]) => [x0, z, x1]);
}

/** The telegraph, along the north side of the track; the water tank; the windmill. */
const POLES: [number, number][] = [];
for (let x = TRACK_END + 300; x < 9000; x += 760) POLES.push([x, 104]);
const TANK: [number, number] = [3000, 190];
const MILL: [number, number] = [-2450, 2080];

// ------------------------------------------------------------------ how a drawing is set on the land

/** Draw in the world's own units from here on: x east, z north (up the picture). */
export function onGround(g: Ctx, L: Lens, K: number) {
  const s = K * L.S;
  g.setTransform(s, 0, 0, -s, K * (L.px - L.tx * L.S), K * (L.py + L.tz * L.S));
}
/**
 * A side view, laid on the ground as its shadow. The drawing that follows is a thing seen from
 * the side, standing on y = 0 at (x, z) with its length along (ax, az) and up being -y: it
 * lands on the ground running away from the light.
 */
function laid(g: Ctx, L: Lens, K: number, sun: Cast, x: number, z: number, ax = 1, az = 0) {
  onGround(g, L, K);
  g.transform(ax, az, Math.cos(sun.bearing) * sun.stretch, Math.sin(sun.bearing) * sun.stretch, x, z);
}

// ------------------------------------------------------------------ from the side (shadows, silhouettes)

/** A store's false front from the street: the wall, and what stands above it. */
function frontSide(g: Ctx, w: number, h: number, kind: number) {
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -h);
  if (kind === 0) {
    // a plain cornice, a little proud of the wall
    g.lineTo(-9, -h);
    g.lineTo(-9, -h - 18);
    g.lineTo(w + 9, -h - 18);
    g.lineTo(w + 9, -h);
  } else if (kind === 1) {
    // stepped
    g.lineTo(w * 0.2, -h);
    g.lineTo(w * 0.2, -h - 44);
    g.lineTo(w * 0.8, -h - 44);
    g.lineTo(w * 0.8, -h);
  } else {
    // a curved pediment
    g.lineTo(w * 0.12, -h);
    g.quadraticCurveTo(w * 0.5, -h - 104, w * 0.88, -h);
  }
  g.lineTo(w, -h);
  g.lineTo(w, 0);
  g.closePath();
  g.fill();
}
/** A gable end. */
function gableSide(g: Ctx, w: number, h: number, rise: number) {
  g.beginPath();
  g.moveTo(-8, 0);
  g.lineTo(-8, -h);
  g.lineTo(w / 2, -h - rise);
  g.lineTo(w + 8, -h);
  g.lineTo(w + 8, 0);
  g.closePath();
  g.fill();
}

/** A fence from the side, `len` long: three rails and its posts. */
function fenceSide(g: Ctx, len: number) {
  for (const y of [-22, -41, -60]) g.fillRect(0, y, len, 7);
  const n = Math.max(1, Math.round(len / 92));
  for (let i = 0; i <= n; i++) g.fillRect((i / n) * len - 4, -66, 8, 66);
}

/** A telegraph pole. */
function poleSide(g: Ctx) {
  g.fillRect(-4, -270, 8, 270);
  g.fillRect(-34, -258, 68, 7);
  g.fillRect(-26, -234, 52, 6);
  for (const x of [-30, -12, 12, 30]) g.fillRect(x - 2.5, -268, 5, 10);
}

/** The water tank: a tub on legs, a pointed roof, the spout that swings out over the track. */
function tankSide(g: Ctx) {
  for (const x of [-62, -22, 22, 62]) g.fillRect(x - 5, -150, 10, 150);
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(s * 62 - 4, -8);
    g.lineTo(s * -22 - 4, -146);
    g.lineTo(s * -22 + 4, -146);
    g.lineTo(s * 62 + 4, -8);
    g.closePath();
  }
  g.fill();
  g.fillRect(-84, -290, 168, 144);
  g.beginPath();
  g.moveTo(-96, -288);
  g.lineTo(0, -356);
  g.lineTo(96, -288);
  g.closePath();
  g.fill();
  g.fillRect(-2.5, -374, 5, 20);
  // the spout
  g.beginPath();
  g.moveTo(80, -176);
  g.lineTo(196, -120);
  g.lineTo(192, -106);
  g.lineTo(80, -156);
  g.closePath();
  g.fill();
}

/** A windmill: a lattice tower, a wheel of blades (turned by `turn`), a tail. */
function millSide(g: Ctx, turn: number) {
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(s * 58 - 4, 0);
    g.lineTo(s * 9 - 3, -420);
    g.lineTo(s * 9 + 3, -420);
    g.lineTo(s * 58 + 4, 0);
    g.closePath();
  }
  for (let i = 0; i < 4; i++) {
    const y0 = -i * 100;
    const y1 = y0 - 100;
    const w0 = 58 - (49 * i) / 4.2;
    const w1 = 58 - (49 * (i + 1)) / 4.2;
    for (const s of [-1, 1]) {
      g.moveTo(s * w0, y0);
      g.lineTo(s * w0, y0 - 6);
      g.lineTo(-s * w1, y1);
      g.lineTo(-s * w1, y1 + 6);
      g.closePath();
    }
  }
  g.fill();
  // the tail, and the wheel
  g.beginPath();
  g.moveTo(0, -426);
  g.lineTo(-120, -448);
  g.lineTo(-150, -420);
  g.lineTo(-120, -404);
  g.lineTo(0, -418);
  g.closePath();
  g.fill();
  g.save();
  g.translate(18, -422);
  g.rotate(turn);
  g.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    g.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    g.lineTo(Math.cos(a - 0.1) * 86, Math.sin(a - 0.1) * 86);
    g.lineTo(Math.cos(a + 0.2) * 86, Math.sin(a + 0.2) * 86);
    g.closePath();
  }
  g.fill();
  g.beginPath();
  g.arc(0, 0, 88, 0, TAU);
  g.arc(0, 0, 81, 0, TAU, true);
  g.fill();
  g.restore();
}

/** A cattle car from the side, its coupling at 0 and its length along +x: slatted, so the light comes through it. */
function carSide(g: Ctx) {
  // the floor, the roof, the door
  g.fillRect(12, -62, 396, 18);
  g.beginPath();
  g.moveTo(6, -176);
  g.quadraticCurveTo(210, -196, 414, -176);
  g.lineTo(414, -164);
  g.lineTo(6, -164);
  g.closePath();
  g.fill();
  g.fillRect(176, -166, 68, 106);
  // posts and slats
  for (let x = 14; x <= 400; x += 48) g.fillRect(x, -166, 7, 106);
  for (let y = -152; y <= -76; y += 22) g.fillRect(12, y, 396, 11);
  // trucks and couplings
  for (const x of [58, 104, 316, 362]) {
    g.beginPath();
    g.arc(x, -19, 19, 0, TAU);
    g.fill();
  }
  g.fillRect(40, -46, 82, 12);
  g.fillRect(298, -46, 82, 12);
  g.fillRect(-10, -56, 24, 9);
  g.fillRect(406, -56, 24, 9);
}

/** The tender: wood for the fire, piled high. */
function tenderSide(g: Ctx) {
  g.fillRect(10, -132, 280, 88);
  g.beginPath();
  g.moveTo(22, -130);
  for (let i = 0; i <= 8; i++) g.lineTo(22 + i * 30, -146 - 12 * Math.abs(Math.sin(i * 1.9)) - (i > 1 && i < 7 ? 12 : 0));
  g.lineTo(264, -130);
  g.closePath();
  g.fill();
  for (const x of [52, 98, 206, 252]) {
    g.beginPath();
    g.arc(x, -21, 21, 0, TAU);
    g.fill();
  }
  g.fillRect(34, -50, 236, 10);
  g.fillRect(-12, -58, 24, 9);
  g.fillRect(288, -58, 34, 9);
}

/** The engine: a wood-burner of the 1860s, with its great funnel of a stack. */
function locoSide(g: Ctx) {
  // the cab, with its window
  g.beginPath();
  g.rect(0, -196, 124, 134);
  g.rect(28, -178, 62, 44);
  g.fill('evenodd');
  g.fillRect(-14, -210, 152, 16);
  // the boiler, the smokebox, the frame under them
  g.beginPath();
  g.roundRect(120, -156, 372, 76, 12);
  g.fill();
  g.fillRect(118, -84, 384, 22);
  // domes and the bell
  for (const [x, w, h] of [
    [206, 42, 46],
    [316, 36, 34],
  ]) {
    g.beginPath();
    g.moveTo(x - w / 2, -152);
    g.lineTo(x - w / 2, -152 - h * 0.5);
    g.quadraticCurveTo(x, -152 - h * 1.5, x + w / 2, -152 - h * 0.5);
    g.lineTo(x + w / 2, -152);
    g.closePath();
    g.fill();
  }
  g.fillRect(366, -186, 5, 32);
  g.beginPath();
  g.arc(368, -186, 10, Math.PI, 0);
  g.fill();
  // the stack: a stem, and the funnel on it
  g.beginPath();
  g.moveTo(428, -154);
  g.lineTo(428, -196);
  g.lineTo(398, -262);
  g.lineTo(398, -276);
  g.lineTo(486, -276);
  g.lineTo(486, -262);
  g.lineTo(456, -196);
  g.lineTo(456, -154);
  g.closePath();
  g.fill();
  // the lamp, and the cowcatcher
  g.fillRect(486, -200, 34, 40);
  g.beginPath();
  g.moveTo(500, -76);
  g.lineTo(600, -6);
  g.lineTo(600, 0);
  g.lineTo(500, 0);
  g.closePath();
  g.fill();
  // the wheels: two pairs of drivers, the truck in front
  for (const [x, r] of [
    [170, 46],
    [272, 46],
    [402, 22],
    [456, 22],
  ]) {
    g.beginPath();
    g.arc(x, -r, r, 0, TAU);
    g.fill();
  }
  g.fillRect(-12, -58, 24, 9);
}

// ------------------------------------------------------------------ from above

/** Roofs: [the side the light is on, the roof as it mostly is, the side in shade], in three woods. */
const ROOF: [string, string, string][] = [
  ['#eec184', '#b87a4c', '#6c3c38'],
  ['#dfa76c', '#a06442', '#5a2e34'],
  ['#f2cf98', '#c48e5c', '#7a483c'],
];

function roofTop(g: Ctx, b: Building) {
  const [lit, mid, shade] = ROOF[b.tone];
  const e = 10;
  if (b.ridge === 'x') {
    // the north slope has the sun full on it; the south one is in its own shade
    g.fillStyle = shade;
    g.fillRect(b.x - e, b.z - e, b.w + 2 * e, b.d / 2 + e);
    g.fillStyle = lit;
    g.fillRect(b.x - e, b.z + b.d / 2, b.w + 2 * e, b.d / 2 + e);
    // shingle courses
    g.fillStyle = 'rgba(70,28,40,0.16)';
    for (let z = b.z + b.d / 2 + 18; z < b.z + b.d + e; z += 26) g.fillRect(b.x - e, z, b.w + 2 * e, 4);
    g.fillStyle = 'rgba(255,220,170,0.1)';
    for (let z = b.z - e + 14; z < b.z + b.d / 2; z += 26) g.fillRect(b.x - e, z, b.w + 2 * e, 4);
    g.fillStyle = 'rgba(255,244,216,0.85)';
    g.fillRect(b.x - e, b.z + b.d / 2 - 3, b.w + 2 * e, 6);
  } else {
    // both slopes take the light aslant: the one that faces a little towards it is the paler, the other is half in shade
    g.fillStyle = shade;
    g.fillRect(b.x - e, b.z, b.w / 2 + e, b.d);
    g.fillStyle = mid;
    g.globalAlpha = 0.55;
    g.fillRect(b.x - e, b.z, b.w / 2 + e, b.d);
    g.globalAlpha = 1;
    g.fillStyle = mid;
    g.fillRect(b.x + b.w / 2, b.z, b.w / 2 + e, b.d);
    g.fillStyle = lit;
    g.globalAlpha = 0.5;
    g.fillRect(b.x + b.w / 2, b.z, b.w / 2 + e, b.d);
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(70,28,40,0.14)';
    for (let z = b.z + 16; z < b.z + b.d; z += 26) g.fillRect(b.x - e, z, b.w + 2 * e, 4);
    // the ridge, with the light along it; the north end, in the sun
    g.fillStyle = 'rgba(255,238,204,0.6)';
    g.fillRect(b.x + b.w / 2 - 1, b.z, 5, b.d);
    g.fillStyle = 'rgba(60,24,36,0.5)';
    g.fillRect(b.x + b.w / 2 - 5, b.z, 4, b.d);
    g.fillStyle = 'rgba(255,240,210,0.8)';
    g.fillRect(b.x - e, b.z + b.d - 6, b.w + 2 * e, 6);
  }
  if (b.front) {
    // the false front, from above: the top of a wall, wider than the roof behind it, and the awning over the boardwalk
    const s = b.front.at === 's';
    const z = s ? b.z - 6 : b.z + b.d - 12;
    g.fillStyle = s ? shade : lit;
    g.fillRect(b.x + 14, s ? b.z - 66 : b.z + b.d + 8, b.w - 28, 58);
    g.fillStyle = 'rgba(70,28,40,0.2)';
    for (let x = b.x + 34; x < b.x + b.w - 20; x += 30) g.fillRect(x, s ? b.z - 66 : b.z + b.d + 8, 3, 58);
    g.fillStyle = '#4a2430';
    g.fillRect(b.x - 12, z, b.w + 24, 18);
    g.fillStyle = '#ffe9be';
    g.fillRect(b.x - 12, z + 10, b.w + 24, 8);
  }
  // a stovepipe
  g.fillStyle = '#2e1422';
  g.fillRect(b.x + b.w * 0.68, b.z + b.d * 0.3, 16, 16);
  g.fillStyle = '#ffdca4';
  g.fillRect(b.x + b.w * 0.68, b.z + b.d * 0.3 + 11, 16, 5);
}

function carTop(g: Ctx) {
  g.fillStyle = '#7c4434';
  g.fillRect(6, -70, 408, 140);
  g.fillStyle = '#b06c46';
  g.fillRect(6, -6, 408, 76);
  g.fillStyle = '#d99a62';
  g.fillRect(6, 46, 408, 24);
  // the running board along the top, and its shade
  g.fillStyle = 'rgba(50,20,30,0.5)';
  g.fillRect(10, -24, 400, 12);
  g.fillStyle = '#f0cc94';
  g.fillRect(10, -14, 400, 26);
  g.fillStyle = 'rgba(60,24,36,0.22)';
  for (let x = 40; x < 400; x += 46) g.fillRect(x, -14, 3, 26);
  g.fillStyle = '#2c1420';
  g.fillRect(-12, -6, 20, 12);
  g.fillRect(412, -6, 20, 12);
}

function tenderTop(g: Ctx) {
  g.fillStyle = '#3c1e2a';
  g.fillRect(10, -58, 280, 116);
  g.fillStyle = '#6a3a34';
  g.fillRect(10, 40, 280, 18);
  // the wood
  const r = prng(77);
  for (let i = 0; i < 38; i++) {
    const x = 26 + r() * 214;
    const z = -42 + r() * 74;
    g.fillStyle = ['#c98a54', '#a86a40', '#e6b072', '#8a5236'][i % 4];
    g.save();
    g.translate(x, z);
    g.rotate((r() - 0.5) * 0.7 + Math.PI / 2);
    g.fillRect(-22, -5, 44, 10);
    g.restore();
  }
  g.fillStyle = '#2c1420';
  g.fillRect(288, -6, 34, 12);
}

function locoTop(g: Ctx) {
  // the cowcatcher, the running boards, the boiler lying between them
  g.fillStyle = '#4a2630';
  g.beginPath();
  g.moveTo(498, -54);
  g.lineTo(600, -16);
  g.lineTo(600, 16);
  g.lineTo(498, 54);
  g.closePath();
  g.fill();
  g.fillStyle = '#5a3036';
  g.fillRect(120, -56, 380, 112);
  g.fillStyle = '#2a1420';
  g.beginPath();
  g.roundRect(118, -38, 378, 76, 16);
  g.fill();
  // (the round of it takes the light along its north side)
  g.fillStyle = '#8a5a52';
  g.beginPath();
  g.roundRect(124, 8, 366, 20, 10);
  g.fill();
  g.fillStyle = '#f4d8a8';
  g.fillRect(132, 16, 350, 5);
  // boiler bands
  g.fillStyle = '#d9a05c';
  for (const x of [170, 250, 345, 420]) g.fillRect(x, -38, 5, 76);
  // the domes (brass), the bell, the stack, the lamp
  for (const [x, r] of [
    [206, 22],
    [316, 18],
  ]) {
    g.fillStyle = '#b97a3c';
    g.beginPath();
    g.arc(x, 0, r, 0, TAU);
    g.fill();
    g.fillStyle = '#ffe0a0';
    g.beginPath();
    g.arc(x + 3, r * 0.38, r * 0.5, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#ffd890';
  g.beginPath();
  g.arc(368, 0, 9, 0, TAU);
  g.fill();
  g.fillStyle = '#4a2a34';
  g.beginPath();
  g.arc(442, 0, 45, 0, TAU);
  g.fill();
  g.fillStyle = '#b08070';
  g.beginPath();
  g.arc(442, 0, 45, 0.5, Math.PI - 0.5);
  g.arc(442, 0, 37, Math.PI - 0.5, 0.5, true);
  g.fill();
  g.fillStyle = '#12060e';
  g.beginPath();
  g.arc(442, 0, 30, 0, TAU);
  g.fill();
  g.fillStyle = '#ffe9b4';
  g.fillRect(488, -14, 30, 28);
  // the cab's roof
  g.fillStyle = '#5c3034';
  g.fillRect(-14, -66, 152, 132);
  g.fillStyle = '#9a6048';
  g.fillRect(-14, 0, 152, 66);
  g.fillStyle = '#e8bc84';
  g.fillRect(-14, 54, 152, 12);
}

// ------------------------------------------------------------------ the frame

export interface TownFrame {
  sun: Cast;
  time: number;
  /** How far east the train has gone from where it stands to be loaded (not given: there is no train). */
  train?: number;
  /** Steam and smoke from the engine, 0..1 (working hard). */
  steam?: number;
  /** Where the train was at an earlier moment (so its smoke is left where it was made). */
  trainAt?: (time: number) => number;
}

const P: Seen = { x: 0, y: 0, w: 1, dx: 0, yc: 0 };
/** What of the world the camera has, a little over: [west, east, south, north]. */
function seenBy(L: Lens, more = 900): [number, number, number, number] {
  return [L.tx - L.px / L.S - more, L.tx + (1600 - L.px) / L.S + more, L.tz - (900 - L.py) / L.S - more, L.tz + L.py / L.S + more];
}

/** What lies on the ground: bare earth where it is trodden, the track, the fences. Painted before any shadow. */
export function townGround(c: Ctx, L: Lens, o: TownFrame) {
  void o;
  const K = c.getTransform().a;
  const [W, E, S, N] = seenBy(L);
  c.save();
  onGround(c, L, K);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // trodden earth: the street, the way down to the depot and the pens, the yard itself, the herds' way in from the west
  const earth = (pts: [number, number][], wide: number, a: number) => {
    c.beginPath();
    pts.forEach(([x, z], i) => (i ? c.lineTo(x, z) : c.moveTo(x, z)));
    for (const [k, w] of [
      [0.34, 1.5],
      [0.5, 1.12],
      [0.6, 0.8],
    ]) {
      c.strokeStyle = `rgba(246,206,146,${a * k})`;
      c.lineWidth = wide * w;
      c.stroke();
    }
  };
  earth([[STREET.x0 - 500, STREET.z], [STREET.x1 + 500, STREET.z]], STREET.half * 2, 0.62);
  earth([[-420, STREET.z], [-430, 1500], [-760, 600], [-1000, 140]], 140, 0.42);
  earth([[420, STREET.z], [420, 3900]], 130, 0.3);
  earth([[-7400, 240], [-4200, 500], [-2000, 700], [YARD.x0 + 60, 780]], 230, 0.4);
  earth([[STREET.x0 - 500, STREET.z], [-2900, 1900], [-3600, 1100], [-4200, 500]], 150, 0.3);

  // (the pens: every blade of grass in them is long gone)
  for (const [grow, a] of [
    [90, 0.2],
    [40, 0.26],
    [0, 0.3],
  ]) {
    c.fillStyle = `rgba(246,206,146,${a})`;
    c.beginPath();
    c.roundRect(YARD.x0 - grow, YARD.z0 - grow * 0.4, YARD.x1 - YARD.x0 + grow * 2, YARD.z1 - YARD.z0 + grow * 1.4, grow + 30);
    c.fill();
  }
  // the track: its bed, its ties, its two rails with the sun along them
  const x0 = Math.max(TRACK_END, W);
  if (E > TRACK_END && S < 200 && N > -200) {
    c.fillStyle = 'rgba(112,60,48,0.42)';
    c.fillRect(x0 - 30, -64, E - x0 + 30, 128);
    c.fillStyle = '#5a2c2c';
    if (L.S > 0.09) for (let x = Math.ceil(x0 / 46) * 46; x < E; x += 46) c.fillRect(x - 6, -50, 12, 100);
    for (const z of [-30, 30]) {
      c.fillStyle = 'rgba(52,20,30,0.7)';
      c.fillRect(x0, z - 7, E - x0, 7);
      c.fillStyle = '#ffe9bc';
      c.fillRect(x0, z - 1, E - x0, 6);
    }
    // where it ends: a heap of ties across the rails
    c.fillStyle = '#4a2428';
    c.fillRect(TRACK_END - 26, -62, 30, 124);
    c.fillStyle = '#c08a5c';
    c.fillRect(TRACK_END - 26, 40, 30, 22);
  }
  // the depot's platform, and the boardwalks along the street
  c.fillStyle = 'rgba(244,214,160,0.7)';
  c.fillRect(-1420, 84, 720, 62);
  c.fillStyle = 'rgba(244,214,160,0.42)';
  c.fillRect(STREET.x0 - 40, STREET.z + STREET.half - 78, STREET.x1 - STREET.x0 + 80, 76);
  c.fillRect(STREET.x0 - 40, STREET.z - STREET.half + 2, STREET.x1 - STREET.x0 + 80, 76);
  // the chute: a ramp of planks up to the car's door
  c.fillStyle = '#e2b47c';
  c.fillRect(CHUTE - 30, DOOR, 60, YARD.z0 - DOOR);
  c.fillStyle = 'rgba(90,40,40,0.4)';
  for (let z = DOOR + 10; z < YARD.z0; z += 22) c.fillRect(CHUTE - 30, z, 60, 4);
  // fences: the top rail in the sun, a post every few paces
  for (const lines of [FENCES, HITCH]) {
    c.strokeStyle = '#f3d6a2';
    c.lineWidth = 8;
    c.lineCap = 'butt';
    c.beginPath();
    for (const [ax, az, bx, bz] of lines) {
      if (Math.max(ax, bx) < W || Math.min(ax, bx) > E || Math.max(az, bz) < S || Math.min(az, bz) > N) continue;
      c.moveTo(ax, az);
      c.lineTo(bx, bz);
    }
    c.stroke();
    if (L.S > 0.11) {
      c.fillStyle = '#7c4634';
      for (const [ax, az, bx, bz] of lines) {
        const len = Math.hypot(bx - ax, bz - az);
        const n = Math.max(1, Math.round(len / 92));
        for (let i = 0; i <= n; i++) c.fillRect(ax + ((bx - ax) * i) / n - 6, az + ((bz - az) * i) / n - 6, 12, 12);
      }
    }
  }
  c.restore();
}

/** Where the train's parts are along the track: [what, its coupling's x]. */
function train(o: TownFrame): ['car' | 'tender' | 'loco', number][] {
  if (o.train === undefined) return [];
  const out: ['car' | 'tender' | 'loco', number][] = [];
  for (let i = 0; i < CARS; i++) out.push(['car', TRAIN0 + i * CAR + o.train]);
  out.push(['tender', TENDER0 + o.train], ['loco', LOCO0 + o.train]);
  return out;
}

/** Every shadow the town throws: each thing's side view, laid on the ground away from the light. */
export function townShadows(g: Ctx, L: Lens, o: TownFrame) {
  const K = g.getTransform().a;
  const [W, E, S, N] = seenBy(L, 1400);
  g.fillStyle = '#000';
  for (const b of BUILDINGS) {
    if (b.x + b.w < W || b.x > E || b.z + b.d < S - 600 || b.z > N + 1200) continue;
    if (b.ridge === 'z') {
      // (a gable, from one end of the building to the other)
      for (let i = 0; i <= 4; i++) {
        laid(g, L, K, o.sun, b.x, b.z + (b.d * i) / 4);
        gableSide(g, b.w, b.h, b.rise);
      }
    } else {
      for (let i = 0; i <= 4; i++) {
        laid(g, L, K, o.sun, b.x, b.z + (b.d * i) / 4);
        g.fillRect(-8, -(b.h + b.rise * (1 - Math.abs(i - 2) / 2)), b.w + 16, b.h + b.rise * (1 - Math.abs(i - 2) / 2));
      }
    }
    if (b.front) {
      laid(g, L, K, o.sun, b.x - 12, b.front.at === 's' ? b.z : b.z + b.d);
      frontSide(g, b.w + 24, b.front.h, b.front.kind);
    }
    laid(g, L, K, o.sun, b.x + b.w * 0.68 + 8, b.z + b.d * 0.3 + 8);
    g.fillRect(-6, -(b.h + b.rise + 46), 12, b.h + b.rise + 46);
  }
  for (const lines of [FENCES, HITCH])
    for (const [ax, az, bx, bz] of lines) {
      if (Math.max(ax, bx) < W || Math.min(ax, bx) > E || Math.max(az, bz) < S || Math.min(az, bz) > N) continue;
      const len = Math.hypot(bx - ax, bz - az);
      laid(g, L, K, o.sun, ax, az, (bx - ax) / len, (bz - az) / len);
      fenceSide(g, len);
    }
  for (const [x, z] of POLES) {
    if (x < W || x > E) continue;
    laid(g, L, K, o.sun, x, z);
    poleSide(g);
  }
  laid(g, L, K, o.sun, TANK[0], TANK[1]);
  tankSide(g);
  laid(g, L, K, o.sun, MILL[0], MILL[1]);
  millSide(g, o.time * 0.9);
  // the end of the track
  laid(g, L, K, o.sun, TRACK_END - 26, 0);
  g.fillRect(0, -44, 30, 44);
  for (const [what, x] of train(o)) {
    if (x > E || x + 700 < W) continue;
    // (both sides of it throw the shadow: it is as wide as the thing is)
    for (const z of [-58, 0, 58]) {
      laid(g, L, K, o.sun, x, z);
      if (what === 'car') carSide(g);
      else if (what === 'tender') tenderSide(g);
      else locoSide(g);
    }
  }
  g.setTransform(K, 0, 0, K, 0, 0);
  // the engine's smoke throws a shadow too, a soft one
  if (o.train !== undefined) for (const s of smokeOf(o)) {
    const at = see(L, s.x - Math.cos(o.sun.bearing) * s.h * o.sun.stretch, 0, s.z - Math.sin(o.sun.bearing) * s.h * o.sun.stretch, P);
    haze(g, at.x, at.y, s.r * L.S * 1.1, s.r * L.S * 0.9, '#000000', s.a * 0.5);
  }
}

interface Smoke {
  x: number;
  z: number;
  h: number;
  r: number;
  a: number;
}
const smokes: Smoke[] = [];
/** The engine's smoke: puffs that leave the stack one after another, rise, spread and thin, and are left behind as it goes. */
function smokeOf(o: TownFrame): Smoke[] {
  const steam = o.steam ?? 0.3;
  const every = 0.62;
  const lasts = 9;
  let n = 0;
  const first = Math.floor((o.time - lasts) / every);
  for (let i = first; i * every <= o.time; i++) {
    const born = i * every;
    const age = o.time - born;
    if (age < 0 || age > lasts) continue;
    const r = prng(i * 7919 + 3);
    // (where the stack was when this puff left it: the shot's own account of the train's going is asked for by time)
    const at = STACK + (o.trainAt ? o.trainAt(born) : (o.train ?? 0));
    const s = (smokes[n++] ??= { x: 0, z: 0, h: 0, r: 0, a: 0 });
    const u = age / lasts;
    s.x = at - 44 * age + 30 * (r() - 0.5) * age ** 0.5;
    s.z = 30 * age + 36 * (r() - 0.5) * age ** 0.5;
    s.h = 290 + 150 * (1 - Math.exp(-age / 2.4));
    s.r = 34 + 64 * age ** 0.75 * (0.8 + 0.4 * r());
    s.a = (0.1 + 0.2 * steam) * Math.min(1, age * 3) * (1 - u) ** 1.4;
  }
  smokes.length = n;
  return smokes;
}

/** What stands above the ground and the animals: roofs, the train, the tank, the windmill. Painted once the herd is. */
export function townRoofs(c: Ctx, L: Lens, o: TownFrame) {
  const K = c.getTransform().a;
  const [W, E, S, N] = seenBy(L);
  c.save();
  onGround(c, L, K);
  for (const b of BUILDINGS) {
    if (b.x + b.w < W || b.x > E || b.z + b.d < S || b.z > N) continue;
    roofTop(c, b);
  }
  // the telegraph: from above a pole is its two arms
  c.fillStyle = '#f1d9aa';
  for (const [x, z] of POLES) {
    if (x < W || x > E) continue;
    c.fillRect(x - 34, z - 4, 68, 8);
  }
  // the tank: a round roof, the sun on its north side
  c.fillStyle = '#7a4638';
  c.beginPath();
  c.arc(TANK[0], TANK[1], 96, 0, TAU);
  c.fill();
  c.fillStyle = '#f0cf98';
  c.beginPath();
  c.moveTo(TANK[0], TANK[1]);
  c.arc(TANK[0], TANK[1], 96, 0.35, Math.PI - 0.6);
  c.closePath();
  c.fill();
  c.fillStyle = '#c08a58';
  c.beginPath();
  c.moveTo(TANK[0], TANK[1]);
  c.arc(TANK[0], TANK[1], 96, -0.5, 0.35);
  c.closePath();
  c.fill();
  c.fillStyle = '#3a1c2a';
  c.beginPath();
  c.arc(TANK[0], TANK[1], 7, 0, TAU);
  c.fill();
  c.fillStyle = '#8a5640';
  c.fillRect(TANK[0] - 7, TANK[1] - 190, 14, 100);
  // the windmill: its platform, its tail
  c.fillStyle = '#e9c894';
  c.fillRect(MILL[0] - 14, MILL[1] - 14, 28, 28);
  c.fillRect(MILL[0] - 150, MILL[1] - 3, 150, 6);
  c.fillStyle = '#8a5640';
  c.fillRect(MILL[0] + 14, MILL[1] - 86, 7, 172);
  for (const [what, x] of train(o)) {
    if (x > E || x + 700 < W) continue;
    c.save();
    c.translate(x, 0);
    if (what === 'car') carTop(c);
    else if (what === 'tender') tenderTop(c);
    else locoTop(c);
    c.restore();
  }
  c.restore();
  c.setTransform(K, 0, 0, K, 0, 0);
  // the smoke, with the light in it
  if (o.train !== undefined)
    for (const s of smokeOf(o)) {
      const at = see(L, s.x, s.h, s.z, P);
      haze(c, at.x - s.r * L.S * 0.15, at.y + s.r * L.S * 0.2, s.r * L.S, s.r * L.S * 0.86, '#8a5560', s.a * 0.9);
      haze(c, at.x + s.r * L.S * 0.1, at.y - s.r * L.S * 0.14, s.r * L.S * 0.8, s.r * L.S * 0.7, '#f6d6b0', s.a);
    }
}

/** The lamps of the town at night, for a shot's light map: [x, z, how far it reaches, how strong], the store fronts on the street and the depot. */
export function townLamps(): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (const b of BUILDINGS) {
    if (b.lamp <= 0) continue;
    if (!b.front) {
      out.push([b.x + b.w * 0.5, b.z - 30, 330, b.lamp * 0.8]);
      continue;
    }
    const z = b.front.at === 's' ? b.z - 120 : b.z + b.d + 120;
    out.push([b.x + b.w * 0.3, z, 420, b.lamp], [b.x + b.w * 0.74, z, 300, b.lamp * 0.8]);
  }
  return out;
}
/** Every roof's place on the ground, awning and all: [west, south, width, depth]. (At night a lamp lights the street, not the roofs over it.) */
export function townRoofsOnGround(): [number, number, number, number][] {
  return BUILDINGS.map((b) => (b.front ? [b.x - 14, b.front.at === 's' ? b.z - 70 : b.z, b.w + 28, b.d + 70] : [b.x - 12, b.z - 12, b.w + 24, b.d + 24]));
}
/** Where each lit window and door is, along the fronts: [x, z, width]. */
export function townWindows(): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (const b of BUILDINGS) {
    if (b.lamp <= 0 || !b.front) continue;
    const z = b.front.at === 's' ? b.z - 70 : b.z + b.d + 70;
    out.push([b.x + b.w * 0.3, z, 54, b.lamp], [b.x + b.w * 0.74, z, 70, b.lamp * 0.8]);
  }
  return out;
}

// ------------------------------------------------------------------ far off, against the sun (5.1)

/**
 * The town as a herd first sees it: a few dark shapes on the horizon with the sun behind them.
 * Each is its side view, standing where it stands, through the low camera. `a` is how much of
 * it there is.
 */
export function skyline(c: Ctx, L: Lens, at: { x: number; z: number }, time: number, color: string) {
  const K = c.getTransform().a;
  const stand = (x: number, z: number, draw: () => void) => {
    const s = see(L, at.x + x, 0, at.z + z, P);
    if (s.x < -400 || s.x > 2000) return;
    const k = K * L.S * s.w;
    c.setTransform(k, 0, 0, k, K * s.x, K * s.y);
    draw();
  };
  c.save();
  c.fillStyle = color;
  // (the street's north row and its south, seen end to end from the south-west: one line of fronts)
  for (const b of BUILDINGS) {
    stand(b.x, b.z, () => {
      if (b.front) frontSide(c, b.w, b.front.h, b.front.kind);
      else gableSide(c, b.w, b.h, b.ridge === 'x' ? b.rise * 0.5 : b.rise);
    });
  }
  stand(TANK[0], TANK[1], () => tankSide(c));
  stand(MILL[0], MILL[1], () => millSide(c, time * 0.9));
  for (const [x, z] of POLES) stand(x, z, () => poleSide(c));
  for (const [what, x] of train({ sun: { bearing: 0, stretch: 0 }, time, train: 0 }))
    stand(x, 0, () => {
      if (what === 'car') carSide(c);
      else if (what === 'tender') tenderSide(c);
      else locoSide(c);
    });
  c.restore();
  c.setTransform(K, 0, 0, K, 0, 0);
}
/** Where the standing engine's stack is, for a shot that wants its smoke. */
export const STACK_AT = { x: STACK, z: 0, h: 280 };
