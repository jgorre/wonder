/**
 * 2.5: the herd stops to be looked at. Everything and everyone on the drive is in the picture,
 * each hand ringed; pointing at one names it (and everyone who does the same job) and shows
 * what the job is.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { TAU, ease, seg, type Ctx } from '../../../../src/engine/draw';
import { glow } from '../../../../src/engine/house';
import { CATTLE } from '../../look';
import { spokenFor } from '../ch1/timing';
import { between, calm, driveTime, finish, hold, nameTag, paintDrive, ring, spot, theDrive, type Corner, type Role, type Seat } from './drive';
import { NAMES } from './s22';
import { HORSES_NEAR } from './s24';

/** "Hover over a rider to see their job." The shot lasts as long as the camera takes to draw back, slowly, from the horses to everyone. */
export const T25 = { cues: [1.0], seconds: Math.max(6, 1.0 + spokenFor('2.5')[0] + 1.6) };

/** Everyone in the picture: the drag riders at one end, the trail boss at the other. */
export const ALL: Seat = { back: 5760, side: 520, S: 0.084, py: 360 };

/** The herd comes to a stop: when it starts to, and how long it takes. */
const STOP = { at: 0.5, takes: 1.5 };
/** How many seconds the herd has been held back, `life` seconds into the shot. */
const heldBy = (life: number) => {
  const x = Math.min(STOP.takes, Math.max(0, life - STOP.at));
  return Math.max(0, life - STOP.at) - (x - (x * x) / (2 * STOP.takes));
};

/** How large the ring round each hand is: they are close together at the tail. */
const RING = 12.5;

/** Where the card sits, and the coin that stands for a hand's pay. */
export const CARD = { x: 64, y: 50, w: 500 };
export const COIN: [number, number] = [1318, 548];

/** Which hands a card is about. */
export const ABOUT: Record<string, Role[]> = { point: ['point'], swingflank: ['swing', 'flank'], drag: ['drag'], boss: ['boss'], cook: ['cook'], wrangler: ['wrangler'], pay: [] };

export interface Inspecting {
  /** What is being pointed at: the script's name for it ('point', 'swingflank', … 'pay'), or nothing yet. */
  on: string | null;
}

/** Which corner a name goes to: away from the herd, and kept inside the picture. */
const cornerFor = (x: number, side: 1 | -1): Corner => (side > 0 ? (x < 260 || x > 1400 ? 'ne' : 'nw') : x > 1340 ? 'sw' : 'se');

/**
 * `held0` is how long the herd had already been held when the shot began; `place` is told
 * where each hand is on the stage, for the shapes the viewer points at.
 */
export function paint25(c: Ctx, f: Frame, s: Inspecting, held0: number, place: (i: number, x: number, y: number) => void) {
  const { t } = f;
  const late = heldBy(f.life);
  if (f.live) hold.held = held0 + late;
  const time = driveTime(f, f.live ? 0 : late);
  const roles = s.on ? ABOUT[s.on] : null;
  const L = paintDrive(c, f, {
    time,
    seat: between(HORSES_NEAR, ALL, seg(t, 0, T25.seconds - 0.4, calm)),
    wagon: 1,
    spares: 1,
    cast: (h) => [1, !roles ? 1 : roles.includes(h.role) ? 1.35 : 0.5],
  });
  const rings = seg(t, T25.seconds - 1.7, T25.seconds - 0.6, ease.out);
  // (from the shot before: the wrangler's name goes as the camera leaves)
  const leaving = 1 - seg(t, 0.1, 1.0);
  theDrive().hands.forEach((h, i) => {
    const [x, y] = spot(L, h);
    place(i, x, y);
    if (h.role === 'wrangler' && leaving > 0) {
      c.globalAlpha = leaving;
      nameTag(c, f, x, y, NAMES.wrangler, 1, 'nw');
      c.globalAlpha = 1;
    }
    const on = !!roles && roles.includes(h.role);
    if (on) nameTag(c, f, x, y, NAMES[h.role], 1, cornerFor(x, h.side), { r: RING, hot: 1, reach: 14 });
    else ring(c, x, y, rings * (roles ? 0.5 : 0.85), RING);
  });
  // the coin: what a hand was paid
  if (rings > 0) {
    const [x, y] = COIN;
    const on = s.on === 'pay';
    // (three of Chapter 1's coins in a small pile, each with a dark edge, so it is money and not one more rider's light)
    glow(c, x, y, 40, CATTLE.gold, (on ? 0.34 : 0.16) * rings);
    c.save();
    c.globalAlpha = rings;
    for (const [dx, dy] of [[-6.5, 4.5], [6.5, 4.5], [0, -6]] as const) {
      c.fillStyle = 'rgba(92, 40, 22, 0.8)';
      c.beginPath();
      c.arc(x + dx, y + dy + 1.2, 8.6, 0, TAU);
      c.fill();
      c.fillStyle = CATTLE.gold;
      c.beginPath();
      c.arc(x + dx, y + dy, 7.8, 0, TAU);
      c.fill();
      c.fillStyle = CATTLE.hot;
      c.beginPath();
      c.arc(x + dx - 1.4, y + dy - 1.5, 4.6, 0, TAU);
      c.fill();
    }
    c.restore();
    if (on) nameTag(c, f, x, y, 'Pay', 1, 'nw', { r: 23, hot: 1, reach: 14 });
    else ring(c, x, y, rings * (roles ? 0.5 : 0.85), 23);
  }
  finish(c, f, L);
}
