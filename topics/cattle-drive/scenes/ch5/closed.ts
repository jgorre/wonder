/**
 * 5.4: the end of an era. The map of Chapter 1, with herds going north along the trail as a
 * stream of lights. Then what closed it, in the order the words give it:
 *
 *  - Track grows down into Texas, to where the cattle are; then fences go up across the open
 *    country, and cut the trail short.
 *  - Kansas shuts: its border comes alight and the state is barred.
 *
 * On "brought to a close" the dotted path goes out from the north end back to its start. Then,
 * one last time, the drive itself from high up: the long line, its twelve lights, the leaders
 * lit, the camera easing back until it holds.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { TAU, clamp, ease, lerp, prng, seg, type Ctx } from '../../../../src/engine/draw';
import { glow } from '../../../../src/engine/house';
import { KANSAS, TEXAS } from '../../geo';
import type { Lens } from '../../herd/camera';
import { CATTLE } from '../../look';
import { RAILHEAD, TRAIL, at as onMap, closerBy, lookCloser, pointOn, route } from '../ch1/map';
import { mapShot } from '../ch1/s12';
import { MAP_AFTER_13 } from '../ch1/s13';
import { MILE, calm, driveTime, finish, onTrail, paintDrive, theDrive, type Seat } from '../ch2/drive';
import { GOLD } from '../ch3/s31';
import { softCut } from './cut';
import { T54 } from './when';

const at = T54.at;
type P2 = [number, number];

// ------------------------------------------------------------------ when

/**
 * The track grows through the first half of its sentence ("railroads reached deeper and deeper
 * into Texas"), the fences through the second ("barbed-wire fences cropped up"); Kansas shuts
 * on "banned them"; the trail goes out on "brought to a close".
 */
const RAILS: [number, number] = [at(1, 0.05), at(1, 0.55)];
const WIRE: [number, number] = [at(1, 0.52), at(1, 1) + 0.9];
const BAN = at(2, 0.82);
const SHUT: [number, number] = [at(3, 0.18), at(3, 0.55)];
/** The map gives way to the herd on "this brief and legendary period". */
const TO_HERD: [number, number] = [at(3, 0.55), at(3, 0.55) + 0.9];

// ------------------------------------------------------------------ the map's new marks

const kansas = KANSAS.map(([lon, lat]) => onMap(lon, lat));
const texas = TEXAS.map(([lon, lat]) => onMap(lon, lat));
const inside = (pts: P2[], x: number, y: number) => {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
/** How far up the trail Kansas begins (its southern border). */
let BORDER = TRAIL.length;
for (let d = 0; d < TRAIL.length; d += 2) {
  const p = pointOn(TRAIL, d);
  if (inside(kansas, p.x, p.y)) {
    BORDER = d;
    break;
  }
}
/** The southern border itself, west to east. */
const SOUTH: P2[] = [onMap(-102.05, 37.0), onMap(-94.62, 37.0)];

/**
 * Track into Texas. One line comes down from Kansas through the Indian Territory to the Red
 * River, and on by Dallas, Waco and Austin to San Antonio; one comes in from the east to
 * Dallas and Fort Worth and goes on west.
 */
const LINES = [
  route([
    [-95.68, 39.05],
    [-95.26, 37.34],
    [-95.4, 35.6],
    [-96.54, 33.76],
    [-96.8, 32.78],
    [-97.15, 31.55],
    [-97.74, 30.27],
    [-98.49, 29.42],
  ]),
  route([
    [-94.05, 33.43],
    [-95.3, 32.6],
    [-96.8, 32.78],
    [-97.33, 32.75],
    [-98.6, 32.5],
    [-99.73, 32.45],
  ]),
];

/**
 * Fences: wire run along the edges of one piece of land after another, until the open country
 * is a net. The country is Texas and the land the trail crosses north of it, as far as the
 * Kansas line. Each run of wire is a line between two corners, and goes up at its own moment.
 */
const OPEN: P2[] = [onMap(-100, 37), onMap(-94.62, 37), onMap(-94.45, 33.55), onMap(-100, 34.4)];
interface Run {
  a: P2;
  b: P2;
  len: number;
  when: number;
}
const RUNS: Run[] = [];
{
  const rand = prng(1874);
  const xs = [...texas, ...OPEN].map((p) => p[0]);
  const ys = [...texas, ...OPEN].map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const CELL = 19;
  const cols = Math.ceil((Math.max(...xs) - x0) / CELL) + 1;
  const rows = Math.ceil((Math.max(...ys) - y0) / CELL) + 1;
  const node: P2[][] = [];
  for (let j = 0; j <= rows; j++) {
    node.push([]);
    for (let i = 0; i <= cols; i++) node[j].push([x0 + i * CELL + (rand() - 0.5) * 9, y0 + j * CELL + (rand() - 0.5) * 9]);
  }
  // (it spreads from a few places at once)
  const seeds: P2[] = [onMap(-97.3, 32.8), onMap(-99.5, 30.2), onMap(-97.6, 35.6), onMap(-100.8, 33.6)];
  const add = (a: P2, b: P2) => {
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    if (!(inside(texas, mx, my) || inside(OPEN, mx, my)) || rand() < 0.2) return;
    const far = Math.min(...seeds.map(([sx, sy]) => Math.hypot(mx - sx, my - sy)));
    RUNS.push({ a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]), when: clamp(0.03 + far / 150 + rand() * 0.16, 0, 0.84) });
  };
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      if (i < cols) add(node[j][i], node[j][i + 1]);
      if (j < rows) add(node[j][i], node[j + 1][i]);
    }
}

/** Every run of wire that is up yet, as two paths: the wire, and its barbs (a small cross every little way). */
function wire(c: Ctx, wired: number, hair: number) {
  c.save();
  c.beginPath();
  for (const pts of [texas, OPEN]) {
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }
  c.clip();
  for (const barbs of [false, true]) {
    c.beginPath();
    for (const q of RUNS) {
      const grown = seg(wired, q.when, q.when + 0.16, ease.out);
      if (grown <= 0) continue;
      const dx = (q.b[0] - q.a[0]) / q.len;
      const dy = (q.b[1] - q.a[1]) / q.len;
      if (!barbs) {
        c.moveTo(q.a[0], q.a[1]);
        c.lineTo(q.a[0] + dx * q.len * grown, q.a[1] + dy * q.len * grown);
        continue;
      }
      for (let d = 3; d < q.len * grown; d += 4.6) {
        const x = q.a[0] + dx * d;
        const y = q.a[1] + dy * d;
        c.moveTo(x - dy * 1.3 - dx * 0.8, y + dx * 1.3 - dy * 0.8);
        c.lineTo(x + dy * 1.3 + dx * 0.8, y - dx * 1.3 + dy * 0.8);
      }
    }
    c.strokeStyle = barbs ? 'rgba(255,226,190,0.5)' : 'rgba(255,226,190,0.62)';
    c.lineWidth = hair * (barbs ? 0.8 : 1);
    c.stroke();
  }
  c.restore();
}

function paintMapOf(c: Ctx, f: Frame) {
  const { t } = f;
  const z = lerp(1, 1.06, seg(t, 0, TO_HERD[1], calm));
  const zoom = closerBy(1) * z;
  const hair = Math.max(1, 1.2 / f.scale) * zoom ** -0.7;
  const banned = seg(t, BAN, BAN + 1.2, ease.out);
  const rails = seg(t, RAILS[0], RAILS[1], ease.io);
  const wired = seg(t, WIRE[0], WIRE[1]);
  const shut = seg(t, SHUT[0], SHUT[1], ease.io);
  /** How far up the trail a herd can still go: all the way; then less, as the wire cuts it; no further than the Kansas line; then nowhere. */
  const fenced = lerp(TRAIL.length, 0.45 * TRAIL.length, seg(t, WIRE[0] + 0.6, WIRE[1], ease.io));
  const barred = lerp(TRAIL.length, BORDER - 4, seg(t, BAN, BAN + 1.6, ease.io));
  const open = lerp(Math.min(fenced, barred), 0, shut);
  mapShot(
    c,
    f,
    { ...MAP_AFTER_13, show: 1, trail: 0, zoom },
    (g) => {
      // Kansas, shut: barred across, and its southern border alight
      if (banned > 0) {
        g.save();
        g.beginPath();
        kansas.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.fillStyle = `rgba(232,120,74,${0.16 * banned})`;
        g.fill();
        g.clip();
        g.strokeStyle = `rgba(255,170,120,${0.34 * banned})`;
        g.lineWidth = hair;
        g.beginPath();
        const [x0, y0] = kansas[0];
        for (let d = -260; d < 260; d += 6.5) {
          g.moveTo(x0 + d - 80, y0 + 80);
          g.lineTo(x0 + d + 80, y0 - 80);
        }
        g.stroke();
        g.restore();
        const grown = seg(t, BAN, BAN + 0.9, ease.out);
        g.strokeStyle = `rgba(255,214,170,${0.95 * banned})`;
        g.lineWidth = hair * 2.4;
        g.beginPath();
        g.moveTo(lerp(RAILHEAD[0], SOUTH[0][0], grown), SOUTH[0][1]);
        g.lineTo(lerp(RAILHEAD[0], SOUTH[1][0], grown), SOUTH[1][1]);
        g.stroke();
        const p = pointOn(TRAIL, BORDER);
        glow(g, p.x, p.y, 26, CATTLE.ember, 0.6 * banned * (1 - shut));
      }
      // the track into Texas
      if (rails > 0)
        LINES.forEach((line, k) => {
          const upto = seg(rails, k * 0.18, 0.82 + k * 0.18) * line.length;
          if (upto <= 0) return;
          g.strokeStyle = 'rgba(255,236,206,0.9)';
          g.lineWidth = hair * 1.15;
          g.beginPath();
          for (let d = 0; d <= upto; d += 2) {
            const p = pointOn(line, d);
            if (d) g.lineTo(p.x, p.y);
            else g.moveTo(p.x, p.y);
          }
          g.stroke();
          g.strokeStyle = 'rgba(255,236,206,0.55)';
          g.lineWidth = hair;
          g.beginPath();
          for (let d = 4; d <= upto; d += 5.5) {
            const p = pointOn(line, d);
            g.moveTo(p.x - Math.sin(p.a) * 2.6, p.y + Math.cos(p.a) * 2.6);
            g.lineTo(p.x + Math.sin(p.a) * 2.6, p.y - Math.cos(p.a) * 2.6);
          }
          g.stroke();
          const head = pointOn(line, upto);
          const laying = 1 - seg(upto / line.length, 0.94, 1);
          glow(g, head.x, head.y, 24, CATTLE.gold, 0.8 * laying);
          glow(g, head.x, head.y, 8, CATTLE.hot, laying);
        });
      // the wire
      if (wired > 0) wire(g, wired, hair);
      // the trail: its dots, as far as it is still open
      g.save();
      for (const [r, color, k] of [[3.9, CATTLE.bg0, 0.6], [1.9, CATTLE.gold, 1]] as const) {
        g.fillStyle = color;
        for (let d = 0; d <= TRAIL.length; d += 8) {
          const p = pointOn(TRAIL, d);
          const a = k * (0.16 * (1 - shut) + 0.84 * clamp((open - d) / 26));
          if (a <= 0.004) continue;
          g.globalAlpha = a;
          g.beginPath();
          g.arc(p.x, p.y, r, 0, TAU);
          g.fill();
        }
      }
      g.restore();
      // the herds on it: lights going north, one behind another, for as long as there is a way
      const GAP = 34;
      const pace = 9;
      for (let i = Math.floor((f.life * pace - TRAIL.length) / GAP); i * GAP < f.life * pace; i++) {
        const d = f.life * pace - i * GAP;
        if (d < 0 || d > TRAIL.length) continue;
        const p = pointOn(TRAIL, d);
        // (one that comes to where the trail is shut goes out there)
        const a = clamp((open - d) / 14) * clamp(d / 12) * clamp((TRAIL.length - d) / 10) * (0.75 + 0.25 * Math.sin(i * 12.9));
        if (a <= 0.004) continue;
        glow(g, p.x, p.y, 15, CATTLE.gold, 0.7 * a);
        glow(g, p.x, p.y, 5, CATTLE.hot, a);
      }
    },
    undefined,
    (g) => {
      lookCloser(g, 1);
      g.translate(RAILHEAD[0], RAILHEAD[1] - 20);
      g.scale(z, z);
      g.translate(-RAILHEAD[0], -(RAILHEAD[1] - 20));
    },
  );
}

// ------------------------------------------------------------------ the drive, once more

/** Near enough the front to see who leads; then all of it, with land all round. */
const NEAR: Seat = { back: 2300, side: 60, S: 0.128, py: 340 };
const WIDE: Seat = { back: MILE * 0.44, side: 380, S: 0.066, py: 342 };

function paintHerdOnce(c: Ctx, f: Frame): Lens {
  const { t } = f;
  const d = theDrive();
  const u = seg(t, TO_HERD[0], T54.seconds - 0.2, calm);
  const seat: Seat = { back: lerp(NEAR.back, WIDE.back, u), side: lerp(NEAR.side, WIDE.side, u), S: Math.exp(lerp(Math.log(NEAR.S), Math.log(WIDE.S), u)), py: lerp(NEAR.py!, WIDE.py!, u) };
  const time = driveTime(f);
  for (const b of d.leaders) b.light = GOLD;
  const L = paintDrive(c, f, { time, seat, cast: () => [1, 1], wagon: 1, spares: 1, dust: 1 });
  for (const b of d.leaders) b.light = 0;
  // the leaders' light, as it is seen from high up: one soft gold light at the head of the line
  const [hx, hy] = onTrail(L, time, 130);
  const high = 1 - clamp((L.S - 0.085) / 0.09);
  glow(c, hx, hy, 26 + 210 * L.S, '#FFBE5C', 0.12 + 0.12 * high);
  glow(c, hx, hy, 8, '#FFE7B4', 0.55 * high);
  finish(c, f, L);
  return L;
}

export function paint54(c: Ctx, f: Frame) {
  softCut(
    c,
    f,
    seg(f.t, TO_HERD[0], TO_HERD[1]),
    (g) => paintMapOf(g, f),
    (g) => void paintHerdOnce(g, f),
  );
}
export const REHEARSE54 = [0.5, T54.seconds - 6, T54.seconds - 1];
