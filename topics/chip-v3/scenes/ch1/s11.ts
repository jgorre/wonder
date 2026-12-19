/**
 * 1.1: a chat on a dark canvas. The question is sent, the answer types itself out, and then
 * the whole exchange falls in on itself to one point of light.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { circle, clamp, ease, legible, lerp, rgba, seg, wrapLines, type Ctx } from '../../../../src/engine/draw';
import { camera, glow, haze, rrect, SANS } from '../../../../src/engine/house';
import { LOW } from '../../../../src/engine/atmosphere';
import { CHAT } from '../../parts';
import { airAt, chapterAir, CHIP, CX, CY, spark } from '../../look';
import type { Beat } from '../../../../src/engine/captions';
import { handover, waiting } from '../kit';
import { script, timing } from './timing';



/** Letters a second. */
const SPEED = 46;
/** When things happen, in seconds. */
const FLOW = {
  seconds: 9.9,
  cues: [0.3, 2.75, 5.5],
  beats: undefined as Beat[] | undefined,
  ask: 0.15,
  think: 1.35,
  type: 2.55,
  /** The chat falls in to a point. */
  fall: 7.7,
};
/** The same, in beats: each sentence, then what it sets off. */
const BEATS: typeof FLOW = (() => {
  const b = script('1.1');
  b.move(0.6); // the film opens on the dark
  b.say(); // "You just asked an AI a question."
  const ask = b.move(1.6); // the question is sent
  b.say(); // "A second later, it answered."
  const think = b.move(1.05); // it thinks
  const type = b.move(CHAT.answer.length / SPEED + 0.8); // and the answer writes itself
  b.say(); // "But where did the thinking actually happen?"
  const fall = b.move(2.4); // the chat falls in to a point
  return { seconds: b.now, cues: b.beats.map((s) => s.at), beats: b.beats, ask, think, type, fall };
})();
export const T11 = () => timing(FLOW, BEATS);

/**
 * While the shot waits, the point of light does again what it did when it was born: it swells
 * and settles, and each time a ripple leaves it. The swell starts and ends at rest and the
 * ripple fades to nothing, so one pulse follows another with no seam.
 */
export const PULSE = 3.8;
const wait = waiting();
/** How long 1.1 had waited when the viewer moved on: 1.2 cuts in on this point of light, and lets its pulse finish. */
export const pulse11 = handover<number>();
/** The pulse `w` seconds into the wait: how far the light has swelled (0..1), and how far its ripple has gone (0..1; 0 is none). */
export function pulseAt(w: number) {
  if (w <= 0) return { swell: 0, ring: 0 };
  const u = (w / PULSE) % 1;
  return { swell: Math.sin(Math.PI * u) ** 2, ring: seg(u, 0.4, 1, ease.out) };
}
/** How much larger the light is at the top of its swell. */
export const SWELL = 0.28;
/** The ripple that leaves it, `ring` of the way out. */
export function ripple(c: Ctx, x: number, y: number, ring: number, a = 1) {
  if (ring <= 0 || ring >= 1 || a <= 0.003) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = rgba(CHIP.pale, 0.5 * a * seg(ring, 0, 0.06) * (1 - ring) ** 1.5);
  c.lineWidth = 1.5;
  circle(c, x, y, 24 + 300 * ring);
  c.stroke();
  c.restore();
}

interface Layout {
  fs: number;
  lh: number;
  lines: string[];
  /** How many letters come before each line. */
  before: number[];
  padX: number;
  padY: number;
  aw: number;
  qw: number;
  qh: number;
  gap: number;
  left: number;
  top: number;
  r: number;
}
let laid: { key: string; l: Layout } | null = null;
/** The chat's measurements for a letter size. Everything scales from it, so it reads at any screen size. */
function layout(c: Ctx, fs: number): Layout {
  const font = `400 ${fs}px ${SANS}`;
  const key = `${fs.toFixed(1)}-${document.fonts?.check?.(font)}`;
  if (laid?.key === key) return laid.l;
  c.save();
  c.font = font;
  const lines = wrapLines(c, CHAT.answer, Math.min(1180, 21.5 * fs));
  const before: number[] = [];
  let n = 0;
  for (const line of lines) {
    before.push(n);
    n += line.length + 1;
  }
  const padX = 1.2 * fs;
  const padY = 0.85 * fs;
  const lh = 1.46 * fs;
  const aw = Math.max(...lines.map((l) => c.measureText(l).width)) + padX * 2;
  c.font = `500 ${fs}px ${SANS}`;
  const qw = c.measureText(CHAT.question).width + padX * 2;
  c.restore();
  const qh = lh + padY * 1.3;
  const gap = 0.75 * fs;
  const ah = lines.length * lh + padY * 2 - (lh - fs) * 0.4;
  const l: Layout = { fs, lh, lines, before, padX, padY, aw, qw, qh, gap, left: CX - aw / 2, top: CY - (qh + gap + ah) / 2, r: 0.95 * fs };
  laid = { key, l };
  return l;
}

/** `behind`: something of the picture before this one that is still leaving, painted behind the chat (the card's chip: see ../../tile.ts). */
export function paint11(c: Ctx, f: Frame, behind?: (c: Ctx, f: Frame) => void) {
  const { t } = f;
  const T = T11();
  const typed = T.type + CHAT.answer.length / SPEED;
  const L = layout(c, legible(27, f, 11.5));
  const fall = seg(t, T.fall, T.fall + 0.8);
  /** The point of light the chat becomes. */
  const born = seg(t, T.fall + 0.62, T.fall + 0.9, ease.out);
  const settle = seg(t, T.fall + 0.7, T.fall + 1.7, ease.out);
  const air = chapterAir(11);
  const at = airAt(f, LOW, 0.2 + 0.55 * born);

  camera(c, f.film, () => {
    air.behind(c, at);
    behind?.(c, f);

    if (fall < 1) {
      const asked = seg(t, T.ask, T.ask + 0.6, ease.out);
      // How far the answer has got: its bubble opens, then grows a line at a time as the letters arrive.
      const thinking = seg(t, T.think, T.think + 0.4, ease.out);
      const open = seg(t, T.type - 0.1, T.type + 0.4, ease.out);
      const letters = clamp((t - T.type) * SPEED, 0, CHAT.answer.length);
      let rows = 1;
      for (let i = 1; i < L.lines.length; i++) rows += seg(t, T.type + L.before[i] / SPEED - 0.12, T.type + L.before[i] / SPEED + 0.2, ease.out);
      const ay = L.top + L.qh + L.gap;
      const aw = lerp(4.4 * L.fs, L.aw, open);
      const ah = rows * L.lh + L.padY * 2 - (L.lh - L.fs) * 0.4;

      // It falls in on itself: each bubble flows to the middle, rounding and brightening as it
      // goes, until the two are one small bead of light.
      const m = ease.io(fall);
      const ink = 1 - seg(fall, 0, 0.22);
      const round = seg(m, 0, 0.55);
      const lit = seg(fall, 0.05, 0.7);
      const bead = (x: number, y: number, w: number, h: number, corners: number[]) => {
        const nw = lerp(w, 15, m);
        const nh = lerp(h, 15, m);
        const half = Math.min(nw, nh) / 2;
        rrect(c, lerp(x + w / 2, CX, m) - nw / 2, lerp(y + h / 2, CY, m) - nh / 2, nw, nh, corners.map((r) => Math.min(half, lerp(r, half, round))) as [number, number, number, number]);
        return [lerp(x, CX - nw / 2, m), lerp(y, CY - nh / 2, m)];
      };
      c.save();
      c.globalAlpha = 1 - seg(fall, 0.86, 1);
      if (fall > 0) glow(c, CX, CY, 420 * m, CHIP.violet, 0.5 * m);

      // The answer: a quiet dark bubble. Three dots while it thinks; then the letters, led by a light.
      if (thinking > 0) {
        c.save();
        c.globalAlpha *= thinking;
        const [bx, by] = bead(L.left, ay, aw, ah, [L.r * 0.28, L.r, L.r, L.r]);
        const fill = c.createLinearGradient(0, by, 0, by + ah);
        fill.addColorStop(0, '#1B1A58');
        fill.addColorStop(1, '#121140');
        c.fillStyle = fill;
        c.fill();
        if (lit > 0) {
          c.fillStyle = rgba(CHIP.pale, lit);
          c.fill();
        }
        const edge = c.createLinearGradient(0, by, 0, by + ah);
        edge.addColorStop(0, rgba(CHIP.pale, 0.5));
        edge.addColorStop(1, rgba(CHIP.line, 0.22));
        c.strokeStyle = edge;
        c.lineWidth = 1;
        c.stroke();
        const dots = 1 - seg(t, T.type - 0.15, T.type + 0.1);
        if (dots > 0)
          for (let i = 0; i < 3; i++) {
            const beat = 0.5 + 0.5 * Math.sin((t - T.think) * 6.6 - i * 1.15);
            const x = L.left + aw / 2 + (i - 1) * 0.72 * L.fs;
            const y = ay + ah / 2 - beat * 0.12 * L.fs;
            glow(c, x, y, 0.8 * L.fs, CHIP.pale, 0.5 * beat * dots);
            c.fillStyle = rgba(CHIP.pale, (0.35 + 0.65 * beat) * dots);
            circle(c, x, y, 0.15 * L.fs);
            c.fill();
          }
        if (letters > 0 && ink > 0) {
          c.clip();
          c.font = `400 ${L.fs}px ${SANS}`;
          c.textAlign = 'left';
          c.textBaseline = 'alphabetic';
          c.fillStyle = rgba(CHIP.ink, 0.96 * ink);
          const writing = 1 - seg(t, typed, typed + 0.5);
          L.lines.forEach((line, i) => {
            const n = Math.floor(letters - L.before[i]);
            if (n <= 0) return;
            const shown = line.slice(0, n);
            const y = by + L.padY + L.fs * 0.86 + i * L.lh;
            c.fillText(shown, bx + L.padX, y);
            // the light that writes: it sits on the newest letter
            if (n < line.length + 1 && writing > 0) glow(c, bx + L.padX + c.measureText(shown).width, y - L.fs * 0.3, 1.5 * L.fs, CHIP.pale, 0.55 * writing);
          });
        }
        c.restore();
      }

      // The question: yours, so it is the brighter of the two.
      if (asked > 0) {
        const qx = L.left + L.aw - L.qw;
        const qy = L.top + (1 - asked) * 16;
        c.save();
        c.globalAlpha *= asked;
        if (fall <= 0) haze(c, qx + L.qw / 2, qy + L.qh / 2, L.qw * 0.9, L.qh * 2.2, CHIP.violet, 0.2 + 0.25 * (1 - seg(t, T.ask + 0.2, T.ask + 1.4)));
        const [bx, by] = bead(qx, qy, L.qw, L.qh, [L.r, L.r, L.r * 0.28, L.r]);
        const fill = c.createLinearGradient(0, by, 0, by + L.qh);
        fill.addColorStop(0, '#5750D6');
        fill.addColorStop(1, '#3E38AC');
        c.fillStyle = fill;
        c.fill();
        if (lit > 0) {
          c.fillStyle = rgba('#FFFFFF', lit);
          c.fill();
        }
        c.strokeStyle = rgba(CHIP.pale, 0.42);
        c.lineWidth = 1;
        c.stroke();
        if (ink > 0) {
          c.clip();
          c.font = `500 ${L.fs}px ${SANS}`;
          c.textAlign = 'left';
          c.textBaseline = 'alphabetic';
          c.fillStyle = rgba('#FFFFFF', ink);
          c.fillText(CHAT.question, bx + L.padX, by + L.qh / 2 + L.fs * 0.34);
        }
        c.restore();
      }
      c.restore();
    }

    if (born > 0) {
      // one ripple leaves it, and it settles
      const ring = seg(t, T.fall + 0.75, T.fall + 2.1, ease.out);
      if (ring > 0 && ring < 1) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = rgba(CHIP.pale, 0.5 * (1 - ring) ** 1.5);
        c.lineWidth = 1.5;
        circle(c, CX, CY, 24 + 300 * ring);
        c.stroke();
        c.restore();
      }
      // and, while the shot waits, again and again
      const w = wait(f);
      pulse11.leave(f, w);
      const again = pulseAt(w);
      ripple(c, CX, CY, again.ring);
      spark(c, CX, CY, (1 + 1.1 * (1 - settle)) * (1 + SWELL * again.swell), born);
    }
    air.over(c, at);
  });
  air.grain(c, at);
}
