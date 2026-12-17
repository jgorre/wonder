/** Concept 3, "Pressure lines": an engraving in light. Everything is fine lines; where the weight is great they lie close, where it lets go they open. */
import { clamp, prng, rgba, type Ctx } from '../../../../src/engine/draw';
import { heightAt } from '../../art/ground';

const BG = '#07080c', INK = '#dfe8ee', WARM = '#ff8a3c';
const bg = (c: Ctx) => { c.fillStyle = BG; c.fillRect(0, 0, 1600, 900); const g = c.createRadialGradient(800, 330, 60, 800, 330, 900); g.addColorStop(0, 'rgba(70,96,130,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 1600, 900); };
export function hero(c: Ctx) {
  bg(c); const r = prng(1);
  // the land as a stack of sections, far to near, each hiding what is behind it
  for (let i = 0; i < 92; i++) {
    const z = -7 + (i / 91) * 12.5; const s = 120 + 8 * (z + 7); const base = 400 + i * 3.4;
    c.beginPath(); c.moveTo(-10, 1000);
    for (let x = 0; x <= 1600; x += 3) { const wx = (x - 800) / s; const j = (r() - 0.5) * 0.9; c.lineTo(x, base - heightAt(wx, z) * s * 0.86 + j * 0.5); }
    c.lineTo(1610, 1000); c.fillStyle = BG; c.fill();
    const near = Math.exp(-Math.abs(z) * 0.22); c.strokeStyle = rgba(INK, 0.16 + 0.7 * near); c.lineWidth = 0.9 + near * 0.5; c.stroke();
  }
  fade(c);
}
export function inside(c: Ctx) {
  bg(c); const S = 215; const X = (x: number) => 800 + (x - 0.2) * S, Y = (h: number) => 520 - h * S;
  const mx = 0.45, my = 1.15;
  for (let k = 0; k < 120; k++) {
    // lines lie closer and closer with depth
    const d = 2.9 * (1 - Math.exp(-k * 0.0165)); c.lineWidth = 1;
    let was = false;
    for (let x = -3.9; x <= 4.3; x += 0.03) {
      const h0 = heightAt(x, 0); const y0 = h0 * Math.exp(-d * 0.4) - d;
      const dx = x - mx, dy = y0 - my, q = Math.hypot(dx, dy); const push = 0.30 * Math.exp(-q * q * 4.5); const y = y0 + (dy >= 0 ? 1 : -1) * push;
      const hot = Math.exp(-q * q * 5); const a = k === 0 ? 0.95 : 0.2 + 0.35 * clamp(1 - d / 2.6) + hot * 0.5;
      if (was) { c.strokeStyle = hot > 0.12 ? rgba(WARM, a) : rgba(INK, a); c.lineTo(X(x), Y(y)); c.stroke(); }
      c.beginPath(); c.moveTo(X(x), Y(y)); was = true;
    }
  }
  c.strokeStyle = WARM; for (let i = 0; i < 26; i++) { c.globalAlpha = 0.9 - i * 0.02; c.lineWidth = 1.1; c.beginPath(); for (let a = 0; a <= 6.3; a += 0.05) { const r = (i + 1) * 2.25 * (1 + 0.1 * Math.sin(a * 3 + i * 0.1)); c.lineTo(X(mx) + Math.cos(a) * r * 1.1, Y(my) + Math.sin(a) * r); } c.stroke(); } c.globalAlpha = 1;
  for (let i = -4; i <= 4; i++) { c.globalAlpha = 0.8; c.beginPath(); c.moveTo(X(mx) + i * 3.4, Y(my) + 58); c.bezierCurveTo(X(mx) + i * 4, Y(my) + 170, X(0.1) + i * 3, 600, X(0.08) + i * 2.4, 900); c.stroke(); } c.globalAlpha = 1;
  fade(c);
}
function fade(c: Ctx) { const g = c.createLinearGradient(0, 500, 0, 820); g.addColorStop(0, rgba(BG, 0)); g.addColorStop(1, rgba(BG, 0.92)); c.fillStyle = g; c.fillRect(0, 0, 1600, 900); }
