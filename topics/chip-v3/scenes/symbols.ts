/**
 * The symbols chapters 2 to 7 share: the few simple shapes that stand for a thing. Each is
 * drawn around its own origin at its own natural size; a shot places it with a transform.
 * (Chapter 1's own symbols, the chip among them, are in ch1/symbols.ts.)
 *
 * `px` is how many stage units one unit of the symbol covers right now, so a hairline can
 * stay a hairline however far the camera has zoomed.
 */
import { clamp, lerp, prng, rgba, rr, type Ctx } from '../../../src/engine/draw';
import { glow, haze, put, rrect, SANS, shade, sprite, streak } from '../../../src/engine/house';
import { CHIP } from '../look';

// ---------------------------------------------------------------- a chat bubble

/**
 * One line of the chat from 1.1: the question (yours, the brighter) or a word of the answer.
 * Origin: its middle. Returns its width.
 */
export function pill(c: Ctx, str: string, fs: number, kind: 'ask' | 'answer', a = 1, ink = 1): number {
  c.save();
  c.font = `${kind === 'ask' ? 500 : 400} ${fs}px ${SANS}`;
  const w = c.measureText(str).width + 2.4 * fs;
  const h = 1.46 * fs + 1.1 * fs;
  if (a > 0.003) {
    c.globalAlpha *= clamp(a);
    const r = 0.95 * fs;
    rrect(c, -w / 2, -h / 2, w, h, kind === 'ask' ? [r, r, r * 0.28, r] : [r * 0.28, r, r, r]);
    const fill = c.createLinearGradient(0, -h / 2, 0, h / 2);
    fill.addColorStop(0, kind === 'ask' ? '#5750D6' : '#1B1A58');
    fill.addColorStop(1, kind === 'ask' ? '#3E38AC' : '#121140');
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = rgba(CHIP.pale, kind === 'ask' ? 0.42 : 0.5);
    c.lineWidth = 1;
    c.stroke();
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillStyle = rgba(kind === 'ask' ? '#FFFFFF' : CHIP.ink, ink);
    c.fillText(str, 0, fs * 0.34);
  }
  c.restore();
  return w;
}

// ---------------------------------------------------------------- the blueprint

/** The blueprint sheet. Origin: its middle. */
export const SHEET = { w: 860, h: 430 };

/** The design drawn on it: a chip's floor plan, block by block, each block a fine texture. */
function floorplan(g: Ctx, w: number, h: number) {
  const rand = prng(52);
  const blocks: [number, number, number, number][] = [];
  const split = (x: number, y: number, bw: number, bh: number, depth: number) => {
    const big = Math.max(bw, bh);
    if (depth > 0 && (big > 190 || (big > 84 && rand() < 0.62))) {
      const cut = 0.36 + rand() * 0.28;
      if (bw >= bh) {
        split(x, y, bw * cut, bh, depth - 1);
        split(x + bw * cut, y, bw * (1 - cut), bh, depth - 1);
      } else {
        split(x, y, bw, bh * cut, depth - 1);
        split(x, y + bh * cut, bw, bh * (1 - cut), depth - 1);
      }
    } else blocks.push([x, y, bw, bh]);
  };
  const m = 26;
  split(-w / 2 + m, -h / 2 + m, w - m * 2, h - m * 2, 7);
  g.lineCap = 'butt';
  for (const [bx, by, bw, bh] of blocks) {
    const x = bx + 4;
    const y = by + 4;
    const iw = bw - 8;
    const ih = bh - 8;
    const kind = rand();
    const tone = rand() < 0.22 ? CHIP.violet : rand() < 0.5 ? CHIP.pale : CHIP.line;
    const a = 0.3 + rand() * 0.3;
    g.save();
    g.beginPath();
    g.rect(x, y, iw, ih);
    g.clip();
    g.strokeStyle = rgba(tone, a);
    g.fillStyle = rgba(tone, a * 1.1);
    g.lineWidth = 1;
    g.beginPath();
    if (kind < 0.28) {
      // rows of wiring
      for (let v = y + 2.5; v < y + ih; v += 4) {
        g.moveTo(x, v);
        g.lineTo(x + iw, v);
      }
      g.stroke();
    } else if (kind < 0.5) {
      for (let u = x + 2.5; u < x + iw; u += 4) {
        g.moveTo(u, y);
        g.lineTo(u, y + ih);
      }
      g.stroke();
    } else if (kind < 0.8) {
      // rows of identical cells
      for (let v = y + 2; v < y + ih - 2; v += 6) for (let u = x + 2; u < x + iw - 2; u += 6) g.rect(u, v, 3.4, 3.4);
      g.fill();
    } else {
      // an array: a fine grid
      for (let v = y + 0.5; v < y + ih; v += 9) {
        g.moveTo(x, v);
        g.lineTo(x + iw, v);
      }
      for (let u = x + 0.5; u < x + iw; u += 9) {
        g.moveTo(u, y);
        g.lineTo(u, y + ih);
      }
      g.stroke();
    }
    g.restore();
    g.strokeStyle = rgba(CHIP.pale, 0.62);
    g.lineWidth = 1;
    g.strokeRect(x + 0.5, y + 0.5, iw - 1, ih - 1);
  }
}

/**
 * The blueprint: paper of a deeper blue, faintly ruled. `unrolled` opens it from its left edge
 * (the roll rides the open edge); `drawn` fades the design in; `lit` is how brightly it glows.
 */
export function sheet(c: Ctx, k: number, o: { unrolled?: number; drawn?: number; lit?: number; px?: number } = {}) {
  const { w, h } = SHEET;
  const open = clamp(o.unrolled ?? 1);
  const drawn = clamp(o.drawn ?? 0);
  const lit = o.lit ?? 1;
  const px = o.px ?? 1;
  const edge = -w / 2 + w * open;
  if (open > 0.002) {
    haze(c, -w / 2 + (w * open) / 2, 0, w * 0.75 * open + 60, h * 0.95, CHIP.blue, 0.1 * lit * (0.5 + 0.5 * drawn));
    shade(c, -w / 2 + (w * open) / 2, 14, w * 0.62 * open, h * 0.7, CHIP.bg0, 0.6);
    c.save();
    c.beginPath();
    c.rect(-w / 2 - 4, -h / 2 - 4, w * open + 4, h + 8);
    c.clip();
    const paper = c.createLinearGradient(0, -h / 2, 0, h / 2);
    paper.addColorStop(0, '#191A6A');
    paper.addColorStop(1, '#0E0F46');
    c.fillStyle = paper;
    rr(c, -w / 2, -h / 2, w, h, 6);
    c.fill();
    // the ruling of the paper: fine squares, a heavier line every fifth
    const step = w / 40;
    for (const [every, a] of [[1, 0.05], [5, 0.1]]) {
      c.strokeStyle = rgba(CHIP.pale, a);
      c.lineWidth = Math.max(1 / px, 0.75);
      c.beginPath();
      for (let i = every; i < 40; i += every) {
        c.moveTo(-w / 2 + i * step, -h / 2);
        c.lineTo(-w / 2 + i * step, h / 2);
      }
      for (let j = every; j * step < h; j += every) {
        c.moveTo(-w / 2, -h / 2 + j * step);
        c.lineTo(w / 2, -h / 2 + j * step);
      }
      c.stroke();
    }
    if (drawn > 0.003) {
      c.save();
      c.globalAlpha *= drawn;
      // (painted once at the screen's sharpness, and once more for when the camera is close)
      put(c, sprite('v3-floorplan', k * (px > 1.25 ? 2 : 1), [-w / 2, -h / 2, w, h], (g) => floorplan(g, w, h)));
      c.restore();
    }
    const rim = c.createLinearGradient(0, -h / 2, 0, h / 2);
    rim.addColorStop(0, rgba(CHIP.pale, 0.85));
    rim.addColorStop(1, rgba(CHIP.line, 0.35));
    c.strokeStyle = rim;
    c.lineWidth = Math.max(1.3 / px, 1);
    rr(c, -w / 2, -h / 2, w, h, 6);
    c.stroke();
    c.restore();
  }
  if (open < 0.999) {
    // the roll, riding the open edge and thinning as the paper leaves it
    c.save();
    c.translate(edge, 0);
    c.rotate(Math.PI / 2);
    roll(c, h + 16, lerp(26, 7, open), 1 - clamp((open - 0.93) / 0.07));
    c.restore();
  }
}

/** The blueprint rolled up, lying along x. Origin: its middle. `r` is its radius. */
export function roll(c: Ctx, len: number, r: number, a = 1) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, 0, 0, len * 0.62, r * 4.5, CHIP.blue, 0.16);
  const body = c.createLinearGradient(0, -r, 0, r);
  body.addColorStop(0, '#3D3FB6');
  body.addColorStop(0.28, '#5A5EDA');
  body.addColorStop(0.6, '#23257F');
  body.addColorStop(1, '#12134C');
  c.fillStyle = body;
  rr(c, -len / 2, -r, len, r * 2, Math.min(r, 5));
  c.fill();
  c.strokeStyle = rgba(CHIP.pale, 0.7);
  c.lineWidth = 1;
  c.stroke();
  // the seam of the paper's edge, and a line of light along the top
  c.strokeStyle = rgba(CHIP.pale, 0.28);
  c.beginPath();
  c.moveTo(-len / 2 + 6, r * 0.38);
  c.lineTo(len / 2 - 6, r * 0.38);
  c.stroke();
  streak(c, 0, -r * 0.45, len * 0.46, r * 0.5, CHIP.hot, 0.5);
  c.restore();
}

// ---------------------------------------------------------------- the factory

/** A chip factory: a long hall under a saw-tooth roof, its roof lights burning. Origin: the middle of its base. */
export const FAB = { w: 460, h: 96, teeth: 6, tooth: 34 };

export function fab(c: Ctx, px: number, lit = 1, a = 1) {
  if (a <= 0.003) return;
  const F = FAB;
  const v = clamp(lit);
  c.save();
  c.globalAlpha *= clamp(a);
  haze(c, 0, 10, F.w * 0.62, 30, CHIP.violet, 0.3 * v);
  haze(c, 0, -F.h - 10, F.w * 0.6, F.h * 1.1, CHIP.blue, 0.16 * v);
  shade(c, 0, -F.h * 0.4, F.w * 0.62, F.h * 1.1, CHIP.bg0, 0.55);
  const pitch = F.w / F.teeth;
  // the hall and its roof, one outline
  c.beginPath();
  c.moveTo(-F.w / 2, 0);
  c.lineTo(-F.w / 2, -F.h);
  for (let i = 0; i < F.teeth; i++) {
    const x = -F.w / 2 + i * pitch;
    c.lineTo(x, -F.h - F.tooth);
    c.lineTo(x + pitch, -F.h);
  }
  c.lineTo(F.w / 2, 0);
  c.closePath();
  const body = c.createLinearGradient(0, -F.h - F.tooth, 0, 0);
  body.addColorStop(0, '#2A2982');
  body.addColorStop(0.5, '#1B1A5E');
  body.addColorStop(1, '#111043');
  c.fillStyle = body;
  c.fill();
  c.strokeStyle = rgba(CHIP.pale, 0.2 + 0.45 * v);
  c.lineWidth = Math.max(1.2 / px, 1);
  c.lineJoin = 'round';
  c.stroke();
  // each tooth's upright face is glass: the light of the hall gets out there
  for (let i = 0; i < F.teeth; i++) {
    const x = -F.w / 2 + i * pitch;
    const glass = c.createLinearGradient(0, -F.h - F.tooth, 0, -F.h);
    glass.addColorStop(0, rgba('#F1F0FF', 0.12 + 0.88 * v));
    glass.addColorStop(1, rgba('#8B80FF', 0.1 + 0.8 * v));
    c.fillStyle = glass;
    c.beginPath();
    c.moveTo(x + 2.5, -F.h - F.tooth + 7);
    c.lineTo(x + 8.5, -F.h - F.tooth + 12);
    c.lineTo(x + 8.5, -F.h - 2);
    c.lineTo(x + 2.5, -F.h - 2);
    c.closePath();
    c.fill();
    glow(c, x + 6, -F.h - F.tooth / 2, 30, CHIP.violet, 0.4 * v);
  }
  // one long window low on the wall
  const win = c.createLinearGradient(-F.w / 2, 0, F.w / 2, 0);
  win.addColorStop(0, rgba(CHIP.pale, 0));
  win.addColorStop(0.15, rgba(CHIP.pale, 0.08 + 0.6 * v));
  win.addColorStop(0.85, rgba(CHIP.pale, 0.08 + 0.6 * v));
  win.addColorStop(1, rgba(CHIP.pale, 0));
  c.fillStyle = win;
  c.fillRect(-F.w / 2 + 20, -F.h * 0.52, F.w - 40, 5);
  haze(c, 0, -F.h * 0.5, F.w * 0.45, 18, CHIP.pale, 0.16 * v);
  c.restore();
}
