/** Diorama 5.3: drag to build a chip. A model tower of wiring, one storey at a time. */
import { clamp, ease, lerp, prng, rgba, seg, type Ctx } from '../canvas';
import { BUILD_QUIET_FROM, BUILD_TOTAL, buildPullBack, buildState, LAYERS, LOOP_LABELS, SWITCHES, WIRES } from '../shots';
import type { Painter } from '../types';
import { backdrop, ball, box, D, fog, plate, pool, pt, ROUND, tones, tooth, type Iso } from './kit';

const CW = 120; // the chip, along x
const CD = 90; // and along y
const LH = 2.2; // one storey
const WH = 1.45; // a wire's own height
const PHASE_COLOR = [D.mint, D.butter, D.coral, D.cream];
/**
 * Storeys alternate butter and coral on their sides, but every top is butter. Seen from above,
 * the newest storey is most of what you see: if tops alternated, the whole chip would blink
 * between two colours several times a second while it is being built.
 */
const STOREY_TONES = [tones(D.butter), { top: '#FFC95C', left: tones(D.coral).left, right: tones(D.coral).right }];

/** The wires of one storey, as boxes. Even storeys run along the chip, odd ones across it. */
function wiresOf(i: number): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  if (i % 2 === 0) {
    for (const lane of [5, 34, 63]) for (const w of WIRES[i]) out.push([w.x * CW, lane, Math.max(4, w.w * CW), 22]);
  } else {
    for (const w of WIRES[i]) {
      const n = Math.max(1, Math.round((w.w * CW) / 9));
      for (let k = 0; k < n; k++) out.push([w.x * CW + k * 9, 5, 5.2, CD - 10]);
    }
  }
  return out.filter(([x, , w]) => x + w <= CW + 0.5);
}
const STOREYS = Array.from({ length: LAYERS }, (_, i) => wiresOf(i));

export const build: Painter = (c, env) => {
  const t = env.t;
  const st = buildState(env.p);
  const intro = seg(t, 0.15, 1.2, ease.out);
  backdrop(c, env, st.finished ? 0.16 * st.finale : 0);

  // Camera: the whole chip always fits; it sinks and shrinks a little as the tower rises.
  const grow = buildPullBack(st.height);
  const s = lerp(3.7, 2.85, grow);
  const iso0: Iso = { ox: 0, oy: 0, s };
  const [mx, my] = pt(iso0, CW / 2, CD / 2, 0);
  const iso: Iso = { ox: 800 - mx, oy: lerp(372, 462, grow) - my + (1 - intro) * 40, s };
  c.save();
  c.globalAlpha = intro;

  // ---- the table, the silicon and its switches
  const [gx, gy] = pt(iso, CW / 2 + 20, CD / 2, -9);
  pool(c, gx, gy + 6 * s, 150 * s, 80 * s, D.shade, 0.42);
  if (st.finished) pool(c, gx, gy, 230 * s, 120 * s, '#FFF1BF', 0.6 * st.finale);
  box(c, iso, 0, 0, -9, CW, CD, 9, D.slate, 1.2);
  plate(c, iso, 2, 2, 0, CW - 4, CD - 4, '#5B57B4');
  for (const [i, sx] of SWITCHES.entries()) {
    for (const lane of [12, 41, 70]) {
      const on = 0.5 + 0.5 * Math.sin(t * (1.1 + (i % 4) * 0.35) + i * 2.1 + lane);
      box(c, iso, sx * CW - 1.1, lane, 0, 2.2, 8, 0.9, on > 0.5 ? D.butter : '#E9B44F', 0.3);
    }
  }

  // ---- finished storeys
  const done = st.finished ? LAYERS : st.done;
  for (let i = 0; i < done; i++) {
    const z = i * LH + 0.9;
    for (const [x, y, w, d] of STOREYS[i]) box(c, iso, x, y, z, w, d, WH, STOREY_TONES[i % 2], 0.35);
  }
  // signals running over the top storey: small pale beads
  if (done > 0) {
    const top = done - 1;
    const r2 = prng(7);
    const z = top * LH + 0.9 + WH;
    for (const [x, y, w, d] of STOREYS[top]) {
      const u = (t * (0.3 + r2() * 0.4) + r2()) % 1;
      const along = top % 2 === 0;
      const [bx, by] = along ? pt(iso, x + w * u, y + d / 2, z + 0.6) : pt(iso, x + w / 2, y + d * u, z + 0.6);
      ball(c, bx, by, 1.5 * s * Math.sin(Math.PI * u), D.cream);
    }
  }

  // ---- the storey being made
  const quiet = st.layer >= BUILD_QUIET_FROM;
  if (!st.finished && env.p > 0 && quiet) {
    // past the first storeys: wiring simply grows across
    const i = st.layer;
    const front = lerp(0, CW, (st.phase + st.f) / 4);
    const z = i * LH + 0.9;
    for (const [x, y, w, d] of STOREYS[i]) if (x + w / 2 <= front) box(c, iso, x, y, z, w, d, WH, STOREY_TONES[i % 2], 0.35);
  }
  if (!st.finished && env.p > 0 && !quiet) {
    const i = st.layer;
    const { phase, f } = st;
    const z = i * LH + 0.9;
    const sweep = lerp(-12, CW + 12, f);
    const wires = STOREYS[i];
    const final = STOREY_TONES[i % 2];

    // deposit: a soft mint sheet rolled over everything. Etch takes it away again.
    const filmEnd = phase === 0 ? clamp(sweep, 0, CW) : CW;
    const film = phase < 2 ? 1 : phase === 2 ? 1 - ease.io(f) : 0;
    if (film > 0.02 && filmEnd > 0.5) {
      c.save();
      c.globalAlpha = intro * film;
      box(c, iso, 0, 0, z, filmEnd, CD, WH * 0.8, D.mint, 0.3);
      c.restore();
    }
    // the pattern: marked by light, left standing by the etch, washed to its true colour
    for (const [x, y, w, d] of wires) {
      const cx = x + w / 2;
      if (phase === 1 && cx > sweep) continue;
      if (phase === 0) continue;
      if (phase === 1) plate(c, iso, x, y, z + WH * 0.8 + 0.02, w, d, '#FFF7DA', 0.3);
      else box(c, iso, x, y, z, w, d, WH, phase === 3 && cx < sweep ? final : '#FFF1C9', 0.35);
    }

    if (phase === 0) {
      // the roller: a mint cylinder lying across the chip
      const [a1, b1] = pt(iso, sweep, 0, z + 5);
      const [a2, b2] = pt(iso, sweep, CD, z + 5);
      c.lineCap = 'round';
      c.strokeStyle = '#3FB894';
      c.lineWidth = 9 * s;
      c.beginPath();
      c.moveTo(a1, b1);
      c.lineTo(a2, b2);
      c.stroke();
      c.strokeStyle = D.mint;
      c.lineWidth = 6.4 * s;
      c.beginPath();
      c.moveTo(a1 - 0.8 * s, b1 - 1.2 * s);
      c.lineTo(a2 - 0.8 * s, b2 - 1.2 * s);
      c.stroke();
    } else if (phase === 1) {
      // the lamp: a bar across the chip, with a curtain of light under it
      const lz = z + 26;
      const [p1x, p1y] = pt(iso, sweep, 0, lz);
      const [p2x, p2y] = pt(iso, sweep, CD, lz);
      const [p3x, p3y] = pt(iso, sweep, CD, z + WH);
      const [p4x, p4y] = pt(iso, sweep, 0, z + WH);
      const g = c.createLinearGradient(0, p1y, 0, p4y);
      g.addColorStop(0, rgba('#FFF3C0', 0.2));
      g.addColorStop(1, rgba('#FFF3C0', 0.75));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(p1x, p1y);
      c.lineTo(p2x, p2y);
      c.lineTo(p3x, p3y);
      c.lineTo(p4x, p4y);
      c.closePath();
      c.fill();
      box(c, iso, sweep - 5, -4, lz, 10, CD + 8, 7, D.cream, 1.5);
      box(c, iso, sweep - 3, -4, lz - 1.6, 6, CD + 8, 1.6, D.butter, 0.5);
    } else if (phase === 2) {
      // etch: what the light did not mark lifts off as soft puffs
      const r3 = prng(i * 29 + 5);
      for (let n = 0; n < 34; n++) {
        const x = r3() * CW;
        const y = r3() * CD;
        const u = clamp(f * 1.5 - r3() * 0.5);
        const size = (1.2 + r3() * 1.8) * s;
        if (u <= 0 || u >= 1) continue;
        const [bx, by] = pt(iso, x, y, z + 2 + u * (16 + r3() * 16));
        ball(c, bx, by, size * (1 - u * 0.7), n % 3 ? D.mint : D.coral);
      }
    } else {
      // clean: a wiper passes and leaves the colour true
      box(c, iso, sweep - 2, -5, z + WH, 4, CD + 10, 9, D.cream, 1);
      box(c, iso, sweep - 3.5, -5, z + WH + 9, 7, CD + 10, 3, D.sky, 1);
    }
  }
  c.restore();

  // ---- the loop, as a row of tags that light up in turn
  const fast = quiet ? 1 : 0;
  const started = env.p > 0;
  c.font = `800 25px ${ROUND}`;
  c.textBaseline = 'middle';
  const widths = LOOP_LABELS.map((n) => c.measureText(n).width + 44);
  const gap = 34;
  let x = 800 - (widths.reduce((a, b) => a + b, 0) + gap * 4) / 2;
  LOOP_LABELS.forEach((name, n) => {
    const isRepeat = n === 4;
    const on = started && !st.finished && (isRepeat ? fast > 0.5 || (st.layer >= 1 && st.phase === 0 && st.f < 0.6) : fast <= 0.5 && st.phase === n);
    const w = widths[n];
    const lift = on ? -4 : 0;
    c.globalAlpha = intro;
    c.fillStyle = rgba(D.shade, on ? 0.4 : 0.22);
    c.beginPath();
    c.roundRect(x, 30 + 6, w, 48, 24);
    c.fill();
    c.fillStyle = on ? (isRepeat ? D.coral : PHASE_COLOR[n]) : rgba('#FFFFFF', 0.2);
    c.beginPath();
    c.roundRect(x, 30 + lift, w, 48, 24);
    c.fill();
    c.fillStyle = on ? D.indigo : D.cream;
    c.textAlign = 'center';
    c.fillText(name, x + w / 2, 55.5 + lift);
    if (n < 4) dotArrow(c, x + w + gap / 2, 54);
    x += w + gap;
  });
  c.globalAlpha = 1;

  // ---- weeks passing
  if (st.week > 0) {
    c.fillStyle = rgba(D.shade, 0.3);
    c.beginPath();
    c.roundRect(1396, 30 + 6, 150, 62, 31);
    c.fill();
    c.fillStyle = D.cream;
    c.beginPath();
    c.roundRect(1396, 30, 150, 62, 31);
    c.fill();
    c.fillStyle = D.slate;
    c.font = `800 19px ${ROUND}`;
    c.textAlign = 'left';
    c.fillText('week', 1418, 62.5);
    c.fillStyle = D.indigo;
    c.font = `900 36px ${ROUND}`;
    c.textAlign = 'right';
    c.fillText(String(st.week), 1524, 63);
  }
  if (st.finished) {
    const a = seg(st.finale, 0.1, 0.7, ease.out);
    c.globalAlpha = a;
    c.font = `900 27px ${ROUND}`;
    const w = c.measureText(BUILD_TOTAL).width + 52;
    c.fillStyle = rgba(D.shade, 0.35);
    c.beginPath();
    c.roundRect(800 - w / 2, 98 + 6, w, 50, 25);
    c.fill();
    c.fillStyle = D.butter;
    c.beginPath();
    c.roundRect(800 - w / 2, 98 + (1 - a) * 10, w, 50, 25);
    c.fill();
    c.fillStyle = D.indigo;
    c.textAlign = 'center';
    c.fillText(BUILD_TOTAL, 800, 124.5 + (1 - a) * 10);
    c.globalAlpha = 1;
  }
  fog(c, 640, 720);
  tooth(c, env);
};

function dotArrow(c: Ctx, x: number, y: number) {
  c.fillStyle = rgba('#FFFFFF', 0.55);
  for (const dx of [-8, 0, 8]) {
    c.beginPath();
    c.arc(x + dx, y, dx === 8 ? 3.4 : 2.2, 0, Math.PI * 2);
    c.fill();
  }
}
