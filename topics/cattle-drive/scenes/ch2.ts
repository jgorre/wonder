import type { Frame } from '../../../src/engine/canvas';
import { ease, lerp, mixHex, rgba, seg, TAU, W, type Ctx } from '../../../src/engine/draw';
import { glow, haze } from '../../../src/engine/house';
import { hoverInspect } from '../../../src/engine/kit';
import { circle as svgCircle, g as svgG } from '../../../src/engine/svg';
import type { Scene } from '../../../src/engine/types';
import { horseman } from '../figures';
import { CREW, label, mainView, REMUDA_AT, rider, riderAt, WAGON_AT, type Role } from '../herd';
import { air, C, framed, shot, timesOf } from '../look';
import { HORIZON, overhead, SUN } from './common';

export const AH = air(3, [1250, 280], 950);

/** Where a rider's name goes: above a rider on the upper side, below one on the lower. */
const nameAt = (p: { x: number; y: number }, up: boolean): [number, number] => [p.x, p.y + (up ? -22 : 32)];

const T21 = timesOf('2.1', { 1: 1.2 });
const T22 = timesOf('2.2', { 0: 0.8, 1: 0.8, 2: 0.6 });
const T23 = timesOf('2.3', { 0: 1.0 });
const T24 = timesOf('2.4', { 0: 0.8, 1: 1.4, 2: 1.0 });
const T25 = timesOf('2.5', { 0: 0.6 }, 0.6, 1.6);
const T27 = timesOf('2.7', { 0: 2.4 }, 0.4, 1.6);

const A25 = air(5, SUN, 1000);

/** A coiled rope (the vaqueros' lazo), from above. */
function coil(c: Ctx, x: number, y: number, r: number, lit: number) {
  glow(c, x, y, r * 3, C.sun, 0.15 + 0.45 * lit);
  c.save();
  c.strokeStyle = mixHex(C.horn, C.hot, lit);
  c.lineWidth = 1.6;
  for (let k = 0; k < 3; k++) {
    c.beginPath();
    c.ellipse(x, y, r - k * 2.6, r * 0.8 - k * 2.2, 0.3, 0, TAU);
    c.stroke();
  }
  c.restore();
}

/** Where the group of riders for "who rode" stands, off the line in the open. */
const GROUP: [number, number][] = [[200, 520], [232, 506], [262, 528], [226, 546], [292, 512]];

/** Chapter 2: The machine */
export const ch2: Record<string, Scene> = {
  // Overhead: the herd strung out in a long, loose line. A faint scale bar: one mile.
  '2.1': (ctx) =>
    shot(ctx, T21, (c, f) =>
      framed(c, f, AH, 0.3, () => {
        overhead(c, f, { crew: false, dust: 0.25 });
        const bar = seg(f.t, T21.at[1], T21.at[1] + 1.2, ease.io);
        if (bar > 0) {
          c.strokeStyle = rgba(C.dim, 0.8);
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(300, 500);
          c.lineTo(300 + 800 * bar, 500);
          c.moveTo(300, 492);
          c.lineTo(300, 508);
          if (bar >= 1) {
            c.moveTo(1100, 492);
            c.lineTo(1100, 508);
          }
          c.stroke();
          label(c, 'one mile', 700, 530, seg(f.t, T21.at[1] + 0.8, T21.at[1] + 1.6), C.dim);
        }
      }),
    ),

  // Small glowing riders appear in their places, named as they light: point, swing, flank.
  '2.2': (ctx) =>
    shot(ctx, T22, (c, f) =>
      framed(c, f, AH, 0.3, () => {
        const t = f.t;
        const shown = (role: Role) => (role === 'point' ? seg(t, T22.at[0] + 0.3, T22.at[0] + 0.9) : role === 'swing' || role === 'flank' ? seg(t, T22.at[1] + 0.4, T22.at[1] + 1.2) : 0);
        const { crew } = overhead(c, f, { crew: { alpha: (r) => shown(r.role), lit: (r) => 0.4 + 0.6 * shown(r.role) } });
        const name = (i: number, str: string, a: number) => {
          const [x, y] = nameAt(crew[i], CREW[i].side < 0);
          label(c, str, x, y, a);
        };
        name(0, 'point', shown('point'));
        name(2, 'swing', seg(t, T22.at[2], T22.at[2] + 0.5));
        name(4, 'flank', seg(t, T22.at[2] + 0.2, T22.at[2] + 0.7));
        name(6, 'flank', seg(t, T22.at[2] + 0.3, T22.at[2] + 0.8));
      }),
    ),

  // The tail of the herd disappears into a dust cloud; two riders inside it.
  '2.3': (ctx) =>
    shot(ctx, T23, (c, f) =>
      framed(c, f, AH, 0.35, () => {
        const drag = seg(f.t, T23.at[0] + 0.3, T23.at[0] + 1.2, ease.out);
        const { crew } = overhead(c, f, { dust: 0.25 + 0.9 * drag, crew: { alpha: (r) => (r.role === 'drag' ? drag : r.role === 'boss' || r.role === 'wrangler' ? 0 : 1), lit: (r) => (r.role === 'drag' ? 0.9 : 0.35) } });
        label(c, 'drag', crew[8].x - 10, crew[8].y - 30, seg(f.t, T23.at[0] + 0.8, T23.at[0] + 1.4));
      }),
    ),

  // The boss far ahead on a rise. The wagon rolls beside the herd. A second, smaller herd of horses follows.
  '2.4': (ctx) =>
    shot(ctx, T24, (c, f) =>
      framed(c, f, AH, 0.3, () => {
        const t = f.t;
        const boss = seg(t, T24.at[0] + 0.3, T24.at[0] + 1.0, ease.out);
        const wag = seg(t, T24.at[1] + 0.3, T24.at[1] + 1.0, ease.out);
        const horses = seg(t, T24.at[2] + 0.3, T24.at[2] + 1.2, ease.out);
        const roll = seg(t, T24.at[1] + 0.6, T24.at[1] + 3.0, ease.io);
        const wagonAt = { ...WAGON_AT, lag: lerp(WAGON_AT.lag, -0.08, roll) };
        const view = mainView(f.life);
        const b = riderAt(CREW[10], view);
        // the rise the boss stands on
        haze(c, b.x, b.y, 120, 60, C.amber, 0.25 * boss);
        const { crew } = overhead(c, f, {
          wagon: wag,
          wagonAt,
          remuda: horses,
          crew: { alpha: (r) => (r.role === 'boss' ? boss : r.role === 'wrangler' ? horses : 1), lit: (r) => (r.role === 'boss' || r.role === 'wrangler' ? 0.9 : 0.35) },
        });
        label(c, 'trail boss', crew[10].x, crew[10].y - 26, boss);
        const w = riderAt(wagonAt, view);
        label(c, 'chuck wagon', w.x, w.y + 34, wag);
        label(c, 'wrangler', crew[11].x, crew[11].y + 34, horses);
      }),
    ),

  // Close on two riders side by side: slight, young, hats too big.
  '2.5': (ctx) =>
    shot(
      ctx,
      T25,
      (c, f) =>
        framed(c, f, A25, 0.3, () => {
          const sky = c.createLinearGradient(0, 0, 0, HORIZON + 100);
          sky.addColorStop(0, rgba(C.dusk, 0));
          sky.addColorStop(0.7, rgba(C.rose, 0.16));
          sky.addColorStop(1, rgba(C.amber, 0.4));
          c.fillStyle = sky;
          c.fillRect(0, 0, W, HORIZON + 100);
          glow(c, SUN[0], SUN[1] + 100, 480, C.amber, 0.4);
          glow(c, SUN[0], SUN[1] + 100, 110, C.sun, 0.8);
          const land = c.createLinearGradient(0, HORIZON + 100, 0, 640);
          land.addColorStop(0, mixHex(C.ground, C.amber, 0.22));
          land.addColorStop(1, '#0B0612');
          c.fillStyle = land;
          c.fillRect(0, HORIZON + 100, W, 900);
          haze(c, 900, HORIZON + 96, 700, 50, C.dust, 0.2);
          // slowly closer
          const near = seg(f.t, 0, T25.seconds, ease.sine);
          const s = lerp(2.5, 2.7, near);
          const walk = f.life * 2.4;
          horseman(c, 560, 600, s, '#140A14', C.sun, walk, 1.55, 0.78);
          horseman(c, 900, 590, s * 0.96, '#120912', C.sun, walk + 1.3, 1.7, 0.72);
        }),
      { cut: true },
    ),

  // Hover-to-inspect: the overhead herd, paused. Each rider can be hovered.
  '2.6': (ctx) => {
    const { shot: s } = ctx;
    if (s.touch?.kind !== 'hover-inspect') return;
    ctx.look('house');
    ctx.cut();
    const LIFE = 30;
    const view = mainView(LIFE);
    const state = { active: -1 };
    const ROLES: Role[][] = [['point'], ['swing', 'flank'], ['drag'], ['boss'], [], ['wrangler'], [], [], []];
    const wagonAt = riderAt(WAGON_AT, view);
    const ROPE: [number, number] = [wagonAt.x - 30, wagonAt.y + 4];
    const PAY: [number, number] = [1380, 500];
    const still: Frame = { t: 0, duration: 0, life: LIFE, film: LIFE, k: 1, scale: 1, reduced: false, live: false };
    ctx.paint(
      (c, f) =>
        framed(c, f, AH, 0.3, () => {
          const on = (r: { role: Role }) => state.active >= 0 && ROLES[state.active].includes(r.role);
          overhead(c, { ...still, k: f.k, scale: f.scale }, { wagon: 1, remuda: 1, pace: 0, lit: { wagon: state.active === 4 ? 1 : 0.3, remuda: state.active === 5 ? 0.6 : 0 }, crew: { lit: (r) => (on(r) ? 1 : 0.35) } });
          // the pay: a coin of light
          const pay = state.active === 6 ? 1 : 0.4;
          glow(c, PAY[0], PAY[1], 50, C.sun, 0.35 + 0.4 * pay);
          c.fillStyle = mixHex(C.amber, C.hot, pay);
          c.beginPath();
          c.arc(PAY[0], PAY[1], 16, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#2A1420';
          c.font = '700 20px sans-serif';
          c.textAlign = 'center';
          c.fillText('$', PAY[0], PAY[1] + 7);
          label(c, 'pay', PAY[0], PAY[1] + 42, 0.8, C.dim, 13);
          // who rode: a group of riders, off in the open
          const group = state.active === 7 ? 1 : 0.35;
          GROUP.forEach(([gx, gy], i) => rider(c, gx, gy, -0.2 + i * 0.15, group, 1.05, [C.rider, C.amber, C.rose, '#F0C98A', C.sun][i]));
          label(c, 'who rode', 246, 612, 0.8, C.dim, 13);
          // where it came from: a coiled rope on the wagon
          coil(c, ROPE[0], ROPE[1], 9, state.active === 8 ? 1 : 0.3);
        }),
      { seconds: 1.2, ambient: true },
    );
    ctx.cue(0, 0.3);
    // invisible targets over the picture
    const layer = svgG(ctx.svg);
    const hit = (x: number, y: number, r = 22) => {
      const e = svgCircle(layer, x, y, r, { fill: 'transparent' });
      e.style.pointerEvents = 'all';
      return e;
    };
    const crew = CREW.map((r) => riderAt(r, view));
    const targets: Record<string, Element[]> = {
      point: crew.filter((_, i) => CREW[i].role === 'point').map((p) => hit(p.x, p.y)),
      swingflank: crew.filter((_, i) => CREW[i].role === 'swing' || CREW[i].role === 'flank').map((p) => hit(p.x, p.y)),
      drag: crew.filter((_, i) => CREW[i].role === 'drag').map((p) => hit(p.x, p.y)),
      boss: [hit(crew[10].x, crew[10].y, 28)],
      cook: [hit(wagonAt.x + 6, wagonAt.y, 18)],
      wrangler: [hit(crew[11].x, crew[11].y, 28), hit(riderAt(REMUDA_AT, view).x, riderAt(REMUDA_AT, view).y, 50)],
      pay: [hit(PAY[0], PAY[1], 30)],
      riders: [hit(246, 526, 64)],
      rope: [hit(ROPE[0], ROPE[1], 14)],
    };
    ctx.touch(
      hoverInspect(ctx, {
        items: s.touch.items.map((item) => ({ md: item.md.replace(/ \([^)]*\):\*\*/, ':**'), els: item.targets.flatMap((t) => targets[t]) })),
        card: { x: 1040, y: 24, w: 500 },
        strings: { hint: 'Point at a rider, the coin or the rope' },
        onInspect: (i) => {
          state.active = i;
          ctx.repaint();
        },
      }),
    );
  },

  // Pull back: twelve tiny lit riders around a mile of cattle.
  '2.7': (ctx) =>
    shot(
      ctx,
      T27,
      (c, f) =>
        framed(c, f, AH, 0.3, () => {
          const back = seg(f.t, 0.2, T27.at[0] + 1.6, ease.io);
          overhead(c, f, { zoom: { s: lerp(1, 0.66, back), x: 800, y: 330 }, crew: { lit: () => 0.9 } });
        }),
      { cut: true },
    ),
};
