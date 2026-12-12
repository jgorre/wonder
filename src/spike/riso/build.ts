/** Riso 5.3: drag to build a chip. The loop as a print run: lay a film, expose it, etch it, clean it. */
import { clamp, ease, lerp, prng, seg } from '../canvas';
import { BUILD_QUIET_FROM, BUILD_TOTAL, buildPullBack, buildState, LAYERS, LOOP_LABELS, SWITCHES, WIRES } from '../shots';
import type { Painter } from '../types';
import { print, SERIF } from './kit';

const LH = 14;
const CW = 1000;
const PX = 56;
const PY = 44;
const PW = 1488;
const PH = 512; // shorter than the other panels: the scrubber sits on the paper below it

export const build: Painter = (c, env) => {
  const t = env.t;
  const st = buildState(env.p);
  const intro = seg(t, 0.2, 1.2, ease.out);

  const pull = buildPullBack(st.height);
  const S = 3.6 * (0.9 / 3.6) ** pull;
  const BASE_Y = lerp(410, 496, pull);
  const X = (wx: number) => 800 + (wx - CW / 2) * S;
  const Y = (wy: number) => BASE_Y - wy * S;
  const vx0 = Math.max(0, CW / 2 - 760 / S);
  const vx1 = Math.min(CW, CW / 2 + 760 / S);

  const quiet = st.layer >= BUILD_QUIET_FROM;
  print(c, env, (p) => {
    const panel = (cc: CanvasRenderingContext2D) => (cc.beginPath(), cc.roundRect(PX, PY, PW, PH, 10));
    p.clipped(panel, () => {
      // ---- the silicon: solid at the top, breaking into dots below (the dots are the crystal)
      const x0 = X(0);
      const cw = CW * S;
      p.rect(x0, BASE_Y, cw, 400, { blue: 0.45 });
      p.rect(x0, BASE_Y, cw, 12 * S + 6, { blue: 1 });
      for (const sx of SWITCHES) {
        const x = X(sx * CW);
        if (x < -40 || x > 1640) continue;
        // Close up, the switches print faint; they come up to full ink as the camera pulls back.
        // (A row of bright shapes sliding sideways during the pull-back strobes at the frame's edges.)
        p.rrect(x - 6.5 * S, BASE_Y + 2 * S, 13 * S, 6 * S, 1.6 * S, { blue: 1 - pull, yellow: lerp(0.3, 1, pull) });
        p.rect(x - 2 * S, BASE_Y - 0.5, 4 * S, 2.6 * S, { blue: 1 - pull, red: lerp(0.3, 1, pull) });
      }
      if (intro < 1) p.rect(PX, PY, PW, PH * (1 - intro), {}); // the page prints from the bottom up

      if (st.finished) {
        // finished: a sunrise behind the city, in halftone
        const u = ease.out(st.finale);
        const cy = Y(0);
        p.fill((cc) => {
          cc.beginPath();
          const n = 30;
          for (let k = 0; k <= n * 2; k++) {
            const a = Math.PI + (k / (n * 2)) * Math.PI;
            const r = (k % 2 ? 200 : 292 + 26 * Math.sin(k * 1.9)) * u;
            cc.lineTo(800 + Math.cos(a) * r * 2.5, cy + Math.sin(a) * r);
          }
          cc.closePath();
        }, { yellow: 0.45 });
      }
      // ---- finished layers: red wires, like copper
      const done = st.finished ? LAYERS : st.done;
      for (let i = 0; i < done; i++) {
        const y = Y((i + 1) * LH - 2.5);
        const hgt = 9 * S;
        for (const w of WIRES[i]) {
          const x = X(w.x * CW);
          const ww = w.w * CW * S;
          if (x + ww < -10 || x > 1610) continue;
          p.rect(x + ww * 0.3, y + hgt - 0.5, Math.max(1.2, 3.2 * S), 5 * S + 1, { red: 1 });
          p.rrect(x, y, ww, hgt, Math.min(2 * S, hgt / 2), i % 3 === 2 ? { red: 1, yellow: 1 } : { red: 1 });
        }
      }
      // signals in the finished wiring: little gaps of bare paper travelling along
      if (done > 2) {
        const r2 = prng(7);
        for (let n = 0; n < 34; n++) {
          // each signal belongs to one wire for good, so adding a storey never moves the others
          const i = Math.floor(r2() * LAYERS);
          const w = WIRES[i][Math.floor(r2() * WIRES[i].length)];
          const u = (t * (0.25 + r2() * 0.4) + r2()) % 1;
          if (i >= done) continue;
          const len = Math.min(w.w * 0.5, 0.012) * CW * S;
          p.rect(X((w.x + (w.w - len / (CW * S)) * u) * CW), Y((i + 1) * LH - 5), len, 4 * S, {});
        }
      }

      // ---- the layer being made
      if (!st.finished && env.p > 0 && quiet) {
        // past the first storeys: wiring simply grows across
        const i = st.layer;
        const front = lerp(vx0, vx1, (st.phase + st.f) / 4);
        const y = Y((i + 1) * LH - 2.5);
        for (const w of WIRES[i]) {
          if ((w.x + w.w / 2) * CW > front) continue;
          const x = X(w.x * CW);
          const ww = w.w * CW * S;
          if (x + ww < -10 || x > 1610) continue;
          p.rrect(x, y, ww, 9 * S, Math.min(2 * S, 4.5 * S), i % 3 === 2 ? { red: 1, yellow: 1 } : { red: 1 });
        }
      }
      if (!st.finished && env.p > 0 && !quiet) {
        const i = st.layer;
        const { phase, f } = st;
        const yTop = Y((i + 1) * LH);
        const hgt = LH * S;
        const sweep = lerp(vx0 - 60 / S, vx1 + 60 / S, f);
        const wires = WIRES[i];
        const wy = Y((i + 1) * LH - 2.5);
        const wh = 9 * S;
        const hx = X(sweep);

        // deposit: a film of yellow, rolled on from the left. Etch thins it to nothing, dot by dot.
        const film = phase < 2 ? 1 : phase === 2 ? 1 - ease.io(f) : 0;
        if (film > 0.04) {
          const end = phase === 0 ? X(clamp(sweep, 0, CW)) : X(CW);
          p.rect(x0, yTop, end - x0, hgt, { yellow: film });
        }
        for (const w of wires) {
          const cxw = (w.x + w.w / 2) * CW;
          const x = X(w.x * CW);
          const ww = w.w * CW * S;
          if (x + ww < -10 || x > 1610) continue;
          const exposed = phase > 1 || (phase === 1 && cxw < sweep);
          if (!exposed) continue;
          const cleaned = phase === 3 && cxw < sweep;
          p.rrect(x, wy, ww, wh, Math.min(2 * S, wh / 2), cleaned ? { red: 1 } : { red: 1, yellow: 1 });
        }

        if (phase === 0) {
          // the roller
          const rr = 20;
          p.circle(hx, yTop - rr, rr, { blue: 1 });
          p.circle(hx, yTop - rr, rr * 0.45, { yellow: 1 });
          p.line(hx, yTop - rr, hx + 46, yTop - rr - 62, 7, { blue: 1 });
          p.line(hx + 30, yTop - rr - 62, hx + 66, yTop - rr - 62, 9, { red: 1 });
        } else if (phase === 1) {
          // the plate with the pattern cut out of it, and light falling through the cuts
          const plateY = yTop - 46;
          for (const w of wires) {
            const cxw = (w.x + w.w / 2) * CW;
            const near = 1 - seg(Math.abs(cxw - sweep), 0, 170 / S);
            if (near <= 0) continue;
            p.rect(X(w.x * CW), PY + 138, w.w * CW * S, yTop - PY - 138, { yellow: near > 0.5 ? 1 : 0.45 });
          }
          p.rect(PX, plateY, PW, 12, { blue: 1 });
          for (const w of wires) p.rect(X(w.x * CW), plateY, w.w * CW * S, 12, { yellow: 1 });
          // the lamp
          p.rrect(hx - 40, PY + 96, 80, 24, 6, { blue: 1 });
          p.poly([[hx - 30, PY + 120], [hx + 30, PY + 120], [hx + 46, PY + 138], [hx - 46, PY + 138]], { yellow: 1, red: 1 });
        } else if (phase === 2) {
          // etch: what the light did not touch is eaten away
          const r3 = prng(i * 29 + 5);
          for (let n = 0; n < 46; n++) {
            const wx = lerp(vx0, vx1, r3());
            const u = clamp(f * 1.5 - r3() * 0.5);
            const size = 3 + r3() * 6;
            if (u <= 0 || u >= 1) continue;
            p.circle(X(wx), yTop + hgt / 2 - u * (40 + r3() * 60), size * (1 - u * 0.6), n % 3 ? { yellow: 1 } : { red: 1 });
          }
        } else {
          // clean: a squeegee and a few sparkles
          p.rect(hx - 5, yTop - 54, 10, 54 + hgt, { blue: 1 });
          p.rrect(hx - 26, yTop - 70, 52, 20, 6, { red: 1 });
          for (let n = 0; n < 4; n++) {
            const sx = hx - 40 - n * 34;
            const sy = yTop - 16 - (n % 2) * 22;
            const sz = 9 - n * 1.4;
            p.poly([[sx, sy - sz], [sx + sz * 0.3, sy - sz * 0.3], [sx + sz, sy], [sx + sz * 0.3, sy + sz * 0.3], [sx, sy + sz], [sx - sz * 0.3, sy + sz * 0.3], [sx - sz, sy], [sx - sz * 0.3, sy - sz * 0.3]], { blue: 1 });
          }
        }
      }
    });
    p.stroke(panel, 3, { blue: 1 }, true);

    // ---- the loop, named as it happens
    const font = (active: boolean) => `${active ? 'italic 700' : 'italic 440'} 31px ${SERIF}`;
    const fast = quiet ? 1 : 0;
    const started = env.p > 0;
    const gap = 50;
    const actives = LOOP_LABELS.map((_, n) => {
      if (!started || st.finished) return false;
      if (n === 4) return fast > 0.5 || (st.layer >= 1 && st.phase === 0 && st.f < 0.6);
      return fast > 0.5 ? false : st.phase === n;
    });
    const widths = LOOP_LABELS.map((name, n) => p.measure(name, font(actives[n])));
    let x = 800 - (widths.reduce((a, b) => a + b, 0) + gap * 4) / 2;
    LOOP_LABELS.forEach((name, n) => {
      const on = actives[n];
      p.text(name, x, PY + 62, font(on), on ? { red: 1 } : { blue: 1 });
      if (on) {
        // a brush stroke under the word
        p.fill((cc) => {
          cc.beginPath();
          cc.moveTo(x - 4, PY + 74);
          cc.quadraticCurveTo(x + widths[n] / 2, PY + 68, x + widths[n] + 6, PY + 73);
          cc.quadraticCurveTo(x + widths[n] / 2, PY + 80, x - 4, PY + 79);
          cc.closePath();
        }, { yellow: 1 }, true);
      }
      if (n < 4) p.text('→', x + widths[n] + gap / 2, PY + 61, `400 24px ${SERIF}`, { blue: 1 }, 'center');
      x += widths[n] + gap;
    });

    // ---- weeks passing
    if (st.week > 0) {
      p.text('week', PX + PW - 30, PY + 44, `italic 440 22px ${SERIF}`, { blue: 1 }, 'right');
      p.text(String(st.week), PX + PW - 30, PY + 106, `700 62px ${SERIF}`, { blue: 1 }, 'right');
    }
    if (st.finished && st.finale > 0.15) {
      p.text(BUILD_TOTAL, 800, PY + 124, `italic 600 36px ${SERIF}`, { red: 1 }, 'center');
    }
  });
};
