/**
 * volcanoes: two pools of magma, side by side. In the runny one the bubbles rise, slip out at
 * the top and are gone. In the sticky one there are far more of them, and they hang where
 * they are.
 */
import { clamp, lerp, prng, rgba, type Ctx } from '../../../src/engine/draw';
import { C, light } from '../look';
import { bubble, mottle } from './bottle';

export interface Pool {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where the magma's surface is, below the top of the window. */
  air: number;
}

function window_(c: Ctx, p: Pool, a: number, stops: [number, string][], glow: string, inside: () => void) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha = a;
  light(c, p.x + p.w / 2, p.y + p.h * 0.6, p.w * 0.95, glow, 0.2 * a);
  c.beginPath();
  c.roundRect(p.x, p.y, p.w, p.h, 26);
  c.fillStyle = '#060a14';
  c.fill();
  c.save();
  c.clip();
  const top = p.y + p.air;
  const g = c.createLinearGradient(0, top, 0, p.y + p.h);
  for (const [at, col] of stops) g.addColorStop(at, col);
  c.fillStyle = g;
  c.fillRect(p.x, top, p.w, p.h);
  inside();
  // the magma's light on the air above it
  const ag = c.createLinearGradient(0, top - p.air, 0, top);
  ag.addColorStop(0, rgba(glow, 0));
  ag.addColorStop(1, rgba(glow, 0.3));
  c.globalAlpha = a;
  c.fillStyle = ag;
  c.fillRect(p.x, p.y, p.w, p.air);
  c.restore();
  c.beginPath();
  c.roundRect(p.x, p.y, p.w, p.h, 26);
  c.strokeStyle = rgba('#8ea6c6', 0.5);
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}

/** Runny magma: a few bubbles rise, reach the top, and burst. `t` is the film's clock. */
export function runny(c: Ctx, p: Pool, t: number, a: number) {
  window_(c, p, a, [[0, '#ffd48a'], [0.08, '#ffab45'], [1, '#f07a22']], C.fire, () => {
    const top = p.y + p.air;
    // it is moving: a slow drift through the whole of it
    c.globalCompositeOperation = 'soft-light';
    c.globalAlpha = a * 0.6;
    const off = (t * 26) % 256;
    for (let x = p.x - 256 + off; x < p.x + p.w; x += 256) for (let y = top; y < p.y + p.h; y += 256) c.drawImage(mottle(), x, y, 256, 256);
    c.globalCompositeOperation = 'source-over';
    const r = prng(61);
    for (let i = 0; i < 13; i++) {
      const fx = 0.06 + 0.88 * r(), per = 2.6 + 1.8 * r(), ph = r(), deep = 0.45 + 0.55 * r(), big = 9 + 9 * r();
      const u = (t / per + ph) % 1;
      const rise = clamp(u / 0.86);
      const x = p.x + fx * p.w + Math.sin(u * 9 + i) * 5 + rise * 16;
      const y = lerp(top + deep * (p.h - p.air - 20), top + 2, rise * rise * 0.45 + rise * 0.55);
      const rad = big * (0.55 + 0.45 * rise);
      if (u < 0.86) bubble(c, x, y, rad, a * Math.min(1, u * 9) * 0.95, 'rgba(255,248,228,0.95)', 'rgba(255,238,200,0.4)');
      else {
        // it bursts: a ring that opens and is gone
        const k = (u - 0.86) / 0.14;
        c.globalAlpha = a * (1 - k) * 0.8;
        c.beginPath();
        c.ellipse(x, top + 1, rad * (1 + 1.6 * k), rad * 0.34 * (1 + k), 0, 0, Math.PI * 2);
        c.strokeStyle = '#fff3d6';
        c.lineWidth = 2;
        c.stroke();
      }
    }
    c.globalAlpha = a;
    c.fillStyle = rgba('#fff0c8', 0.85);
    c.fillRect(p.x, top - 1, p.w, 2.2);
  });
}

/** Sticky magma: crowded with bubbles, and they are stuck. */
export function sticky(c: Ctx, p: Pool, t: number, a: number) {
  window_(c, p, a, [[0, '#f79a4a'], [0.08, '#e8641c'], [1, '#b8400f']], C.ember, () => {
    const top = p.y + p.air;
    c.globalCompositeOperation = 'soft-light';
    c.globalAlpha = a * 0.6;
    for (let x = p.x; x < p.x + p.w; x += 256) for (let y = top; y < p.y + p.h; y += 256) c.drawImage(mottle(), x, y, 256, 256);
    c.globalCompositeOperation = 'source-over';
    const r = prng(62);
    const tall = p.h - p.air;
    for (let i = 0; i < 380; i++) {
      const fx = r(), fy = r(), big = 3.2 + 5.4 * r() * r(), ph = r() * 6.28;
      // (they do go up: so slowly that you would not see it)
      const y = top + 8 + ((((fy * tall - t * 0.5) % (tall - 14)) + (tall - 14)) % (tall - 14));
      const x = p.x + 8 + fx * (p.w - 16) + Math.sin(ph + t * 0.5) * 0.8;
      bubble(c, x, y, big, a * 0.9 * Math.min(1, (y - top) / 12), 'rgba(255,240,214,0.9)', 'rgba(255,226,184,0.34)');
    }
    c.globalAlpha = a;
    c.fillStyle = rgba('#ffd9a8', 0.8);
    c.fillRect(p.x, top - 1, p.w, 2.2);
  });
}
