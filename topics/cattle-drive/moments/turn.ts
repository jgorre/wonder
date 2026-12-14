/**
 * 4.5, bespoke: turn the stampede. The herd runs in a long line; the viewer drags the leaders
 * into a curve, the line bends after them and winds into a circle. If the viewer does nothing,
 * the riders turn the leaders on their own after a few seconds.
 *
 * Placeholder: a small simulation. The leaders run where they are steered (towards the pointer
 * while it is held; once let go they keep turning the same way, which closes the circle); every
 * other animal runs the leaders' own path, some distance behind. No score, nothing to fail.
 */
import type { Frame } from '../../../src/engine/canvas';
import { clamp, rgba, TAU, W, type Ctx } from '../../../src/engine/draw';
import { glow } from '../../../src/engine/house';
import { h } from '../../../src/engine/util';
import type { SceneContext, TouchHandle } from '../../../src/engine/types';
import { drawCrew, drawHerd, ground, Trail, type HerdView } from '../herd';
import { C } from '../look';

const SPEED = 200;
/** The circle the riders run the leaders into. */
const R = 150;
/** Seconds before the riders turn the leaders themselves. */
const AUTO = 4;
const LENGTH = 880;

interface Sim {
  x: number;
  y: number;
  th: number;
  t: number;
  hist: [number, number][];
  /** -1 or 1: which way the leaders are being turned, once they are. 0: not yet. */
  dir: number;
  /** How far they have turned in all. */
  turned: number;
  held: [number, number] | null;
  touched: boolean;
}

function fresh(): Sim {
  const x = 160;
  const y = 220;
  const hist: [number, number][] = [];
  for (let px = x - 1400; px <= x; px += 8) hist.push([px, y]);
  return { x, y, th: 0, t: 0, hist, dir: 0, turned: 0, held: null, touched: false };
}

function step(s: Sim, dt: number) {
  s.t += dt;
  let turn = 0;
  if (s.held) {
    const want = Math.atan2(s.held[1] - s.y, s.held[0] - s.x);
    let d = want - s.th;
    d = ((d + Math.PI) % TAU + TAU) % TAU - Math.PI;
    turn = clamp(d, -2.4 * dt, 2.4 * dt);
    if (Math.abs(turn) > 0.002) s.dir = Math.sign(turn);
  } else {
    // keep the leaders on the stage: past an edge, or after a few seconds, the riders take over
    const near = s.x > 1380 || s.y < 70 || s.y > 560 || s.x < 120;
    if (!s.dir && (s.t > AUTO || near)) s.dir = s.y > 330 ? -1 : 1;
    if (s.dir) turn = s.dir * (SPEED / R) * dt;
  }
  s.th += turn;
  s.turned += Math.abs(turn);
  s.x += Math.cos(s.th) * SPEED * dt;
  s.y += Math.sin(s.th) * SPEED * dt;
  const last = s.hist[s.hist.length - 1];
  if (Math.hypot(s.x - last[0], s.y - last[1]) > 5) {
    s.hist.push([s.x, s.y]);
    if (s.hist.length > 400) s.hist.shift();
  }
}

export function turnStampede(ctx: SceneContext): TouchHandle {
  let sim = fresh();
  let lastLife = -1;

  // the whole stage takes the drag; nothing here advances the film
  const pad = h('div', 'cd-turn-pad', ctx.overlay);
  Object.assign(pad.style, { position: 'absolute', left: '0', top: '0', width: '1600px', height: '640px', cursor: 'grab', touchAction: 'none' });
  pad.setAttribute('data-interactive', '');
  const toStage = (e: PointerEvent): [number, number] => {
    const r = pad.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 1600, ((e.clientY - r.top) / r.height) * 640];
  };
  const down = (e: PointerEvent) => {
    sim.held = toStage(e);
    sim.touched = true;
    pad.setPointerCapture(e.pointerId);
    pad.style.cursor = 'grabbing';
  };
  const move = (e: PointerEvent) => {
    if (sim.held) sim.held = toStage(e);
  };
  const up = () => {
    sim.held = null;
    pad.style.cursor = 'grab';
  };
  pad.addEventListener('pointerdown', down);
  pad.addEventListener('pointermove', move);
  pad.addEventListener('pointerup', up);
  pad.addEventListener('pointercancel', up);

  ctx.paint(
    (c: Ctx, f: Frame) => {
      if (f.live && lastLife >= 0) {
        let dt = clamp(f.life - lastLife, 0, 0.1);
        while (dt > 0) {
          const d = Math.min(dt, 1 / 60);
          step(sim, d);
          dt -= d;
        }
      }
      lastLife = f.life;
      paintTurn(c, f, sim);
    },
    { seconds: 1.2, ambient: true },
  );

  return {
    hint: 'Drag the leaders into a curve',
    nudge: (d) => {
      sim.touched = true;
      sim.dir = d === 1 ? -1 : 1;
    },
    commit: () => {
      if (sim.dir) return false;
      sim.touched = true;
      sim.dir = sim.y > 330 ? -1 : 1;
      return true;
    },
    settled: () => sim.dir !== 0,
    ready: () => sim.turned > TAU * 0.9,
    demo: (p) => {
      sim = fresh();
      const n = Math.round(p * 9 * 60);
      for (let i = 0; i < n; i++) step(sim, 1 / 60);
      ctx.repaint();
    },
    destroy: () => pad.remove(),
  };
}

function paintTurn(c: Ctx, f: Frame, sim: Sim) {
  const trail = new Trail(sim.hist);
  const view: HerdView = { trail, head: trail.total, length: LENGTH, width: 30, life: f.life, run: 1, leaders: 1 };
  ground(c, f.life, 0);
  drawHerd(c, view);
  drawCrew(c, view, { lit: (r) => (r.role === 'point' ? 1 : 0.3), alpha: (r) => (r.role === 'point' || r.role === 'swing' ? 1 : 0) });
  // the leaders can be grabbed: a soft ring until someone does
  if (!sim.touched && !sim.dir) {
    const pulse = 0.5 + 0.5 * Math.sin(f.life * 3);
    glow(c, sim.x, sim.y, 70, C.sun, 0.25 + 0.2 * pulse);
    c.strokeStyle = rgba(C.hot, 0.5 + 0.3 * pulse);
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(sim.x, sim.y, 34 + 4 * pulse, 0, TAU);
    c.stroke();
  }
  // the dust of a running herd
  for (let i = 0; i < 8; i++) {
    const p = trail.at(trail.total - (i / 7) * LENGTH);
    glow(c, p.x, p.y, 120, C.dust, 0.07);
  }
  c.fillStyle = rgba(C.night, 0.25);
  c.fillRect(0, 0, W, 900);
}
