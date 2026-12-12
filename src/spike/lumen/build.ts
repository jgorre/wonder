/** Lumen 5.3: drag to build a chip. Each layer runs the loop; the stack rises into a city at night. */
import { circle, clamp, ease, lerp, prng, rgba, rr, seg, TAU, type Ctx } from '../canvas';
import { BUILD_QUIET_FROM, BUILD_TOTAL, buildPullBack, buildState, LAYERS, LOOP_LABELS, SWITCHES, WIRES } from '../shots';
import type { Painter } from '../types';
import { backdrop, glow, grain, L, MONO, SANS, streak } from './kit';

const LH = 14; // one layer, in chip units
const CW = 1000; // the chip's width, in chip units
const PHASE_COLOR = [L.cyan, L.violet, L.rose, '#FFFFFF'];

export const build: Painter = (c, env) => {
  const t = env.t;
  const st = buildState(env.p);
  const intro = seg(t, 0.2, 1.3, ease.out);
  backdrop(c, env, '#19144A', 0.5, 0.5);

  // Camera: close on the first layers, pulling back as the stack grows, base line fixed.
  const pull = buildPullBack(st.height);
  const S = 3.6 * (0.9 / 3.6) ** pull;
  // The base line starts high, with the wafer's own thickness under it, and sinks as the camera pulls back.
  const BASE_Y = lerp(412, 530, pull);
  const X = (wx: number) => 800 + (wx - CW / 2) * S;
  const Y = (wy: number) => BASE_Y - wy * S;
  const vx0 = Math.max(0, CW / 2 - 830 / S);
  const vx1 = Math.min(CW, CW / 2 + 830 / S);

  c.save();
  c.globalAlpha = intro;

  // ---- the silicon, and the switches along its top
  const slabH = 600 - BASE_Y;
  const slab = c.createLinearGradient(0, BASE_Y, 0, BASE_Y + slabH);
  slab.addColorStop(0, '#332E86');
  slab.addColorStop(0.35, '#1E1A5A');
  slab.addColorStop(1, rgba('#0E0B2A', 0));
  c.fillStyle = slab;
  c.fillRect(X(0), BASE_Y, CW * S, slabH);
  if (S > 1.4) {
    // the crystal: silicon atoms in perfect rows
    const a = seg(S, 1.4, 2.6) * 0.5;
    const pitch = 8.5 * S;
    for (let row = 1; BASE_Y + row * pitch < 600; row++) {
      const fade = 1 - (row * pitch) / slabH;
      c.fillStyle = rgba('#8F88EA', a * fade);
      const off = (row % 2) * pitch * 0.5;
      for (let x = (X(0) % pitch) + off - pitch; x < 1610; x += pitch) {
        if (x < X(0) || x > X(CW)) continue;
        circle(c, x, BASE_Y + row * pitch + 6 * S, 1.5);
        c.fill();
      }
    }
  }
  for (const [i, sx] of SWITCHES.entries()) {
    const x = X(sx * CW);
    if (x < -40 || x > 1640) continue;
    // Close up, the switches are dim pads; they brighten as the camera pulls back. A row of bright
    // lamps sliding sideways during the pull-back would strobe at the edges of the frame.
    const on = (0.55 + 0.45 * Math.sin(t * (1.1 + (i % 4) * 0.35) + i * 2.1)) * lerp(0.3, 1, pull);
    c.fillStyle = rgba(L.amber, 0.25 + 0.75 * on);
    rr(c, x - 6.5 * S, BASE_Y + 2.2 * S, 13 * S, 5.5 * S, 1.6 * S);
    c.fill();
    c.fillStyle = rgba('#FFE3A8', 0.25 + 0.55 * pull);
    c.fillRect(x - 2 * S, BASE_Y, 4 * S, 2.4 * S);
    glow(c, x, BASE_Y + 5 * S, 16 * S, L.amber, 0.45 * on);
  }
  c.fillStyle = rgba('#9B94F5', 0.8);
  c.fillRect(X(0), BASE_Y - 0.8, CW * S, 1.6);

  // ---- finished layers
  const done = st.finished ? LAYERS : st.done;
  if (done > 0) glow(c, 800, Y((done * LH) / 2), 420 + done * 16, L.amber, 0.1 + 0.012 * done);
  const rand = prng(99);
  for (let i = 0; i < done; i++) {
    const y = Y((i + 1) * LH - 2.5);
    const hgt = 9 * S;
    const k = i / LAYERS;
    const fillA = `rgb(${Math.round(lerp(255, 255, k))},${Math.round(lerp(176, 214, k))},${Math.round(lerp(58, 130, k))})`;
    for (const w of WIRES[i]) {
      const x = X(w.x * CW);
      const ww = w.w * CW * S;
      const tw = 0.86 + 0.14 * Math.sin(t * (0.5 + rand() * 1.2) + rand() * TAU);
      if (x + ww < -10 || x > 1610) continue;
      // via down to the layer below
      c.fillStyle = rgba('#C98A2E', 0.85);
      c.fillRect(x + ww * 0.3, y + hgt, Math.max(1, 3.2 * S), 5 * S);
      c.globalAlpha = intro * tw;
      c.fillStyle = fillA;
      rr(c, x, y, ww, hgt, Math.min(2.2 * S, hgt / 2));
      c.fill();
      c.fillStyle = rgba('#FFF4DA', 0.75);
      c.fillRect(x + 1, y, Math.max(0, ww - 2), Math.max(0.8, 1.3 * S));
      c.globalAlpha = intro;
    }
  }
  // lights moving through the finished wiring: the city is alive
  if (done > 2) {
    const r2 = prng(7);
    for (let n = 0; n < 40; n++) {
      // each light belongs to one wire for good, so adding a storey never moves the others
      const i = Math.floor(r2() * LAYERS);
      const w = WIRES[i][Math.floor(r2() * WIRES[i].length)];
      const u = (t * (0.25 + r2() * 0.4) + r2()) % 1;
      if (i >= done) continue;
      glow(c, X((w.x + w.w * u) * CW), Y((i + 1) * LH - 7), 10 + 5 * S, '#FFF1CE', 0.8 * Math.sin(Math.PI * u));
    }
  }

  // ---- the layer being made
  const quiet = st.layer >= BUILD_QUIET_FROM;
  if (!st.finished && env.p > 0 && quiet) {
    // past the first storeys: wiring simply grows across, with one small light at the growing end
    const i = st.layer;
    const front = lerp(vx0, vx1, (st.phase + st.f) / 4);
    const y = Y((i + 1) * LH - 2.5);
    for (const w of WIRES[i]) {
      if ((w.x + w.w / 2) * CW > front) continue;
      const x = X(w.x * CW);
      const ww = w.w * CW * S;
      if (x + ww < -10 || x > 1610) continue;
      c.fillStyle = '#FFD27A';
      rr(c, x, y, ww, 9 * S, Math.min(2.2 * S, 4.5 * S));
      c.fill();
    }
  }
  if (!st.finished && env.p > 0 && !quiet) {
    const i = st.layer;
    const { phase, f } = st;
    const yTop = Y((i + 1) * LH);
    const hgt = LH * S;
    const sweep = lerp(vx0 - 60 / S, vx1 + 60 / S, f); // where the tool is, in chip units
    const filmEnd = phase === 0 ? sweep : CW;
    const wires = WIRES[i];
    const wy = Y((i + 1) * LH - 2.5);
    const wh = 9 * S;

    // the film (deposit): a sheet over everything, laid down from the left
    const filmA = phase < 2 ? 1 : phase === 2 ? 1 - ease.out(f) : 0;
    if (filmA > 0.01) {
      const x0 = X(0);
      const x1 = X(clamp(filmEnd, 0, CW));
      c.fillStyle = rgba(L.cyan, 0.3 * filmA);
      c.fillRect(x0, yTop, x1 - x0, hgt);
      c.fillStyle = rgba('#D4F8FF', 0.8 * filmA);
      c.fillRect(x0, yTop, x1 - x0, Math.max(1, 1.4 * S));
    }
    // the pattern in the film: exposed by the light (print), kept by the etch, cleaned to gold
    for (const w of wires) {
      const cxw = (w.x + w.w / 2) * CW;
      const x = X(w.x * CW);
      const ww = w.w * CW * S;
      if (x + ww < -10 || x > 1610) continue;
      let a = 0;
      let color = '#E3DAFF';
      if (phase === 1) a = cxw < sweep ? 1 : 0;
      else if (phase === 2) {
        a = 1;
        color = f < 0.5 ? '#E3DAFF' : '#FFC98A';
      } else if (phase === 3) {
        a = 1;
        color = cxw < sweep ? '#FFD27A' : '#FFC98A';
      }
      if (a <= 0) continue;
      c.fillStyle = color;
      rr(c, x, wy, ww, wh, Math.min(2.2 * S, wh / 2));
      c.fill();
      if (phase === 1) glow(c, x + ww / 2, wy + wh / 2, ww * 0.9 + 14, L.violet, 0.5 * (1 - seg(sweep - cxw, 0, 260 / S)));
    }

    const hx = X(sweep);
    if (phase === 0) {
      // deposit: a head passes over, raining material
      toolHead(c, hx, yTop - 30, L.cyan);
      const r3 = prng(i * 17 + 3);
      for (let n = 0; n < 16; n++) {
        const u = (t * 2.2 + r3()) % 1;
        glow(c, hx - 30 + r3() * 60, yTop - 22 + u * 24, 5, '#D4F8FF', 0.9 * (1 - u));
      }
      glow(c, hx, yTop, 70, L.cyan, 0.5);
    } else if (phase === 1) {
      // print: light comes down through a patterned plate and lands only where the wires will be
      const plateY = yTop - 44;
      c.fillStyle = '#0D0B28';
      c.fillRect(X(vx0) - 20, plateY, (vx1 - vx0) * S + 40, 9);
      c.fillStyle = rgba('#BFA8FF', 0.9);
      for (const w of wires) c.fillRect(X(w.x * CW), plateY, w.w * CW * S, 9); // the openings
      c.strokeStyle = rgba('#7A74DA', 0.8);
      c.lineWidth = 1.2;
      c.strokeRect(X(vx0) - 20, plateY, (vx1 - vx0) * S + 40, 9);
      // the curtain of light, where the scan is now
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const w of wires) {
        const cxw = (w.x + w.w / 2) * CW;
        const near = 1 - seg(Math.abs(cxw - sweep), 0, 150 / S);
        if (near <= 0) continue;
        const x = X(w.x * CW);
        const ww = w.w * CW * S;
        const g = c.createLinearGradient(0, 120, 0, yTop + hgt);
        g.addColorStop(0, rgba(L.violet, 0));
        g.addColorStop(0.6, rgba('#B79CFF', 0.5 * near));
        g.addColorStop(1, rgba('#EFE8FF', 0.9 * near));
        c.fillStyle = g;
        c.fillRect(x, 120, ww, yTop + hgt - 120);
      }
      c.restore();
      streak(c, hx, yTop - 150, 150, 260, L.violet, 0.35);
      toolHead(c, hx, 132, L.violet);
    } else if (phase === 2) {
      // etch: everything the light did not touch is eaten away and drifts off
      const r3 = prng(i * 29 + 5);
      for (let n = 0; n < 60; n++) {
        const wx = lerp(vx0, vx1, r3());
        const u = clamp(f * 1.5 - r3() * 0.5);
        if (u <= 0 || u >= 1) continue;
        glow(c, X(wx), yTop + hgt / 2 - u * (40 + r3() * 50), 5 + 6 * r3(), L.rose, 0.9 * (1 - u));
      }
      streak(c, 800, yTop + hgt / 2, 900, 26, L.rose, 0.3 * Math.sin(Math.PI * f));
    } else {
      // clean: one bright rinse across
      streak(c, hx, yTop + hgt / 2 - 20, 26, 90, '#FFFFFF', 0.8);
      glow(c, hx, yTop + hgt / 2, 90, '#D4F8FF', 0.6);
      toolHead(c, hx, yTop - 30, '#FFFFFF');
    }
  }
  if (st.finished) {
    // the finished chip: one slow sweep of light, then it simply glows
    const u = st.finale;
    glow(c, 800, Y((LAYERS * LH) / 2), 700, L.amber, 0.16 * u);
    streak(c, lerp(X(0), X(CW), ease.io(u)), Y((LAYERS * LH) / 2), 60, 300, '#FFF4DA', 0.45 * Math.sin(Math.PI * u));
  }
  c.restore();

  // ---- the loop, named as it happens
  const fast = quiet ? 1 : 0;
  const names = LOOP_LABELS;
  c.font = `600 28px ${SANS}`;
  c.textBaseline = 'alphabetic';
  const gap = 46;
  const widths = names.map((n) => c.measureText(n).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + gap * (names.length - 1);
  let x = 800 - totalW / 2;
  const started = env.p > 0;
  names.forEach((name, n) => {
    const isRepeat = n === 4;
    const active = started && !st.finished && (isRepeat ? st.layer >= 1 && st.phase === 0 && st.f < 0.6 : st.phase === n);
    const level = st.finished ? 0.5 : lerp(active ? 1 : 0.3, isRepeat ? 1 : 0.78, fast * (started ? 1 : 0));
    const color = isRepeat ? L.amber : PHASE_COLOR[n];
    c.globalAlpha = intro;
    c.textAlign = 'left';
    c.fillStyle = level > 0.55 ? rgba(n === 3 ? '#FFFFFF' : color, 0.35 + 0.65 * level) : rgba('#8580C4', 0.75);
    if (level > 0.55) glow(c, x + widths[n] / 2, 76, widths[n] * 0.75, color, 0.3 * level);
    c.fillText(name, x, 86);
    if (level > 0.55) {
      c.fillStyle = rgba(color, level);
      rr(c, x, 98, widths[n], 3, 1.5);
      c.fill();
    }
    if (n < names.length - 1) {
      c.fillStyle = rgba('#6C66C8', 0.7);
      c.font = `400 22px ${SANS}`;
      c.textAlign = 'center';
      c.fillText('→', x + widths[n] + gap / 2, 84);
      c.font = `600 28px ${SANS}`;
    }
    x += widths[n] + gap;
  });
  c.globalAlpha = 1;

  // ---- weeks passing, and what it adds up to
  if (st.week > 0) {
    c.textAlign = 'right';
    c.font = `500 15px ${MONO}`;
    c.letterSpacing = '2.2px';
    c.fillStyle = rgba('#9D97D6', 0.9);
    c.fillText('WEEK', 1496, 66);
    c.letterSpacing = '0px';
    c.font = `600 46px ${SANS}`;
    c.fillStyle = L.ink;
    c.fillText(String(st.week), 1496, 112);
  }
  if (st.finished) {
    const a = seg(st.finale, 0.1, 0.7, ease.out);
    c.globalAlpha = a;
    c.textAlign = 'center';
    c.font = `500 30px ${SANS}`;
    glow(c, 800, 152, 260, L.amber, 0.3 * a);
    c.fillStyle = L.gold;
    c.fillText(BUILD_TOTAL, 800, 162 + (1 - a) * 8);
    c.globalAlpha = 1;
  }
  grain(c, env);
};

/** The tool that does a step, as a small lit head. */
function toolHead(c: Ctx, x: number, y: number, color: string) {
  c.fillStyle = '#1D1A4C';
  rr(c, x - 34, y - 14, 68, 20, 6);
  c.fill();
  c.strokeStyle = rgba('#7A74DA', 0.9);
  c.lineWidth = 1.3;
  rr(c, x - 34, y - 14, 68, 20, 6);
  c.stroke();
  c.fillStyle = rgba(color, 0.95);
  rr(c, x - 22, y + 3, 44, 3.5, 1.7);
  c.fill();
  glow(c, x, y + 6, 34, color, 0.8);
  c.fillStyle = rgba(color, 0.9);
  circle(c, x + 24, y - 4, 2.2);
  c.fill();
}
