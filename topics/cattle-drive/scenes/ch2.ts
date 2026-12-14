import type { Frame } from '../../../src/engine/canvas';
import { ease, lerp, mixHex, rgba, seg } from '../../../src/engine/draw';
import { glow, haze } from '../../../src/engine/house';
import { hoverInspect } from '../../../src/engine/kit';
import { circle as svgCircle, g as svgG } from '../../../src/engine/svg';
import type { Scene } from '../../../src/engine/types';
import { beast, CREW, label, mainView, rider, riderAt, type Role } from '../herd';
import { air, C, framed, shot, timesOf } from '../look';
import { overhead } from './common';

export const AH = air(3, [1250, 280], 950);

/** Where a rider's name goes: above a rider on the upper side, below one on the lower. */
const nameAt = (p: { x: number; y: number }, up: boolean): [number, number] => [p.x, p.y + (up ? -22 : 32)];

const T21 = timesOf('2.1', { 1: 1.2 });
const T22 = timesOf('2.2', { 0: 0.8, 1: 0.8, 2: 0.6 });
const T23 = timesOf('2.3', { 0: 1.0 });
const T24 = timesOf('2.4', { 0: 0.8, 1: 0.8, 2: 0.8 });
const T26 = timesOf('2.6', { 0: 2.8, 1: 1.0 });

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
        const view = mainView(f.life);
        const b = riderAt(CREW[10], view);
        // the rise the boss stands on
        haze(c, b.x, b.y, 120, 60, C.amber, 0.25 * boss);
        const { crew } = overhead(c, f, {
          wagon: wag,
          remuda: horses,
          crew: { alpha: (r) => (r.role === 'boss' ? boss : r.role === 'wrangler' ? horses : 1), lit: (r) => (r.role === 'boss' || r.role === 'wrangler' ? 0.9 : 0.35) },
        });
        label(c, 'trail boss', crew[10].x, crew[10].y - 26, boss);
        const w = riderAt({ role: 'boss', lag: 0.36, side: 2.4 }, view);
        label(c, 'chuck wagon', w.x, w.y + 34, wag);
        label(c, 'wrangler', crew[11].x, crew[11].y + 34, horses);
      }),
    ),

  // Hover-to-inspect: the overhead herd, paused. Each rider can be hovered.
  '2.5': (ctx) => {
    const { shot: s } = ctx;
    if (s.touch?.kind !== 'hover-inspect') return;
    ctx.look('house');
    ctx.cut();
    const LIFE = 30;
    const view = mainView(LIFE);
    const state = { active: -1 };
    const ROLES: Role[][] = [['point'], ['swing', 'flank'], ['drag'], ['boss'], [], ['wrangler'], ['point', 'swing', 'flank', 'drag']];
    const wagonAt = riderAt({ role: 'boss', lag: 0.36, side: 2.4 }, view);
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
      cook: [hit(wagonAt.x, wagonAt.y, 28)],
      wrangler: [hit(crew[11].x, crew[11].y, 28), hit(riderAt({ role: 'wrangler', lag: 0.86, side: -4.4 }, view).x, riderAt({ role: 'wrangler', lag: 0.86, side: -4.4 }, view).y, 50)],
      pay: [hit(PAY[0], PAY[1], 30)],
    };
    ctx.touch(
      hoverInspect(ctx, {
        items: s.touch.items.map((item) => ({ md: item.md, els: item.targets.flatMap((t) => targets[t]) })),
        card: { x: 1040, y: 24, w: 500 },
        strings: { hint: 'Point at a rider' },
        onInspect: (i) => {
          state.active = i;
          ctx.repaint();
        },
      }),
    );
  },

  // Pull back: twelve tiny lit riders around a mile of cattle. One rider chases a stray; two more slip out behind him.
  '2.6': (ctx) =>
    shot(ctx, T26, (c, f) =>
      framed(c, f, AH, 0.3, () => {
        const t = f.t;
        const back = seg(t, 0.2, T26.at[0] + 0.4, ease.io);
        const z = { s: lerp(1, 0.66, back), x: 800, y: 330 };
        const go = seg(t, T26.at[0] + 0.6, T26.at[0] + 3.2, ease.io);
        const more = seg(t, T26.at[0] + 1.8, T26.at[0] + 3.6, ease.io);
        const { view } = overhead(c, f, { zoom: z, crew: { lit: () => 0.9, alpha: (_r, i) => (i === 5 ? 0 : 1) } });
        c.save();
        c.translate(z.x, z.y);
        c.scale(z.s, z.s);
        c.translate(-z.x, -z.y);
        // the stray, and the rider who goes after it
        const stray = riderAt({ role: 'flank', lag: 0.42, side: 1 + 3.5 * go }, view);
        beast(c, stray.x, stray.y, stray.a + 0.7 * go, 1, C.beast, C.horn);
        const chaser = riderAt({ role: 'flank', lag: lerp(0.5, 0.44, go), side: 1 + 3.2 * go }, view);
        rider(c, chaser.x, chaser.y, chaser.a + 0.5 * go, 0.9);
        // two more slip out behind him
        for (const [lag, d] of [[0.56, 0], [0.62, 0.3]] as [number, number][]) {
          const p = riderAt({ role: 'flank', lag, side: 0.6 + 2.6 * Math.max(0, more - d) }, view);
          if (more > d) beast(c, p.x, p.y, p.a + 0.6 * more, 1, C.beast, C.horn);
        }
        c.restore();
      }),
    ),
};
