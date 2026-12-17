/** Concept 2, "Woodblock": the mountain USGS calls the Fujiyama of America, as a print: flat inks, soft wiped skies, paper. */
import { clamp, lerp, offscreen, prng, type Ctx } from '../../../../src/engine/draw';
import { heightAt } from '../../art/ground';

const PAPER = '#e9dfc8', BLUE = '#1d3a5f', DEEP = '#12253f', MIST = '#c9cfc6', RED = '#c8452b', INK = '#141a24', SNOW = '#f3ecda', PINE = '#24443f';
function paper(c: Ctx) {
  const r = prng(3); const [cv, g] = offscreen(1600, 900); const im = g.createImageData(1600, 900);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (r() - 0.5) * 46; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  c.save(); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.8; c.drawImage(cv, 0, 0); c.restore();
  // the grain of the block
  c.save(); c.globalAlpha = 0.05; c.strokeStyle = INK; c.lineWidth = 1.2;
  for (let y = 0; y < 900; y += 7) { c.beginPath(); for (let x = 0; x <= 1600; x += 40) c.lineTo(x, y + Math.sin(x * 0.004 + y * 0.02) * 6 + Math.sin(x * 0.013 + y) * 1.5); c.stroke(); }
  c.restore();
}
const S = 190, X0 = 800;
const X = (x: number) => X0 + x * S, Y = (h: number) => 560 - h * S * 1.0;
function range(c: Ctx, z: number, base: number, k: number, fill: string) {
  c.beginPath(); c.moveTo(0, 900);
  for (let x = 0; x <= 1600; x += 6) c.lineTo(x, base - Math.max(0, heightAt((x - 800) / 130, z)) * k);
  c.lineTo(1600, 900); c.fillStyle = fill; c.fill();
}
function cone(c: Ctx, cutIn: boolean) {
  const path = () => { c.beginPath(); c.moveTo(0, 900); for (let x = -4.2; x <= 4.2; x += 0.02) c.lineTo(X(x), Y(heightAt(x, 0))); c.lineTo(1600, 900); c.closePath(); };
  c.save(); path(); const g = c.createLinearGradient(0, Y(2.2), 0, Y(0.1)); g.addColorStop(0, BLUE); g.addColorStop(1, '#5c7f92'); c.fillStyle = g; c.fill(); c.clip();
  if (!cutIn) {
    // snow comes down the gullies in long fingers
    const r = prng(12); c.fillStyle = SNOW; c.beginPath(); c.moveTo(X(-3), Y(3));
    for (let i = 0; i <= 64; i++) { const x = lerp(-2.5, 2.5, i / 64); const low = 0.75 + 0.35 * (i % 2) + r() * 0.5; c.lineTo(X(x * (i % 2 ? 1 : 1.02)), Y(Math.min(low, heightAt(x, 0) - 0.02))); }
    c.lineTo(X(3), Y(3)); c.fill();
    c.strokeStyle = BLUE; for (let i = 0; i < 90; i++) { const a = r() * 2 - 1; const s = r() * 0.5 + 0.08; c.lineWidth = 1 + r() * 2.6; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(X(a * s * 0.9), Y(2.02 - s * 1.1)); c.quadraticCurveTo(X(a * (s + 0.25)), Y(1.7 - s), X(a * (s + 0.75 + r() * 0.4)), Y(1.3 - s * 0.9 - r() * 0.3)); c.stroke(); }
  }
  c.restore(); c.save(); path(); c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(); c.restore();
}
function sky(c: Ctx) { const g = c.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, DEEP); g.addColorStop(0.22, BLUE); g.addColorStop(0.5, '#8fa7a8'); g.addColorStop(0.8, PAPER); g.addColorStop(1, '#e7c9a3'); c.fillStyle = g; c.fillRect(0, 0, 1600, 900); }
function fore(c: Ctx) {
  const r = prng(4);
  for (const [y, col, n, s] of [[560, '#4d6f6b', 90, 22], [610, PINE, 80, 34], [680, '#152b2c', 66, 54]] as const) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, 900); for (let x = 0; x <= 1600; x += 20) c.lineTo(x, y + Math.sin(x * 0.004 + y) * 18); c.lineTo(1600, 900); c.fill();
    for (let i = 0; i < n; i++) { const x = (i + r()) * (1600 / n), h = s * (0.7 + r() * 0.8), b = y + Math.sin(x * 0.004 + y) * 18 + 8; c.beginPath(); c.moveTo(x, b - h); for (let k = 1; k <= 4; k++) { c.lineTo(x + h * 0.09 * k, b - h + (h * k) / 4); c.lineTo(x + h * 0.04 * k, b - h + (h * k) / 4); } c.lineTo(x - h * 0.16, b); for (let k = 4; k >= 1; k--) c.lineTo(x - h * 0.09 * k, b - h + (h * k) / 4); c.fill(); }
    const m = c.createLinearGradient(0, y - 30, 0, y + 40); m.addColorStop(0, 'rgba(233,223,200,0)'); m.addColorStop(1, 'rgba(201,207,198,0.35)'); c.fillStyle = m; c.fillRect(0, y - 30, 1600, 70);
  }
}
export function hero(c: Ctx) {
  sky(c); c.fillStyle = RED; c.globalAlpha = 0.92; c.beginPath(); c.arc(1180, 210, 62, 0, 7); c.fill(); c.globalAlpha = 1;
  range(c, -8, 540, 90, '#9fb3ae'); range(c, -6, 560, 110, '#7f9a98'); cone(c, false); fore(c); paper(c); void MIST;
}
export function inside(c: Ctx) {
  sky(c); range(c, -8, 540, 90, '#9fb3ae'); cone(c, true);
  c.save(); c.beginPath(); c.moveTo(0, 900); for (let x = -4.2; x <= 4.2; x += 0.02) c.lineTo(X(x), Y(heightAt(x, 0)) + 3); c.lineTo(1600, 900); c.clip();
  const cols = ['#7d5b43', '#b98d62', '#5f4637', '#a3744c', '#d0ab7c', '#6f5140', '#94704f', '#4a3830'];
  for (let k = 0; k < 26; k++) { c.beginPath(); c.moveTo(0, 900); for (let x = -4.3; x <= 4.3; x += 0.04) { const d = k * 0.15 + 0.02; c.lineTo(X(x), Y(heightAt(x, 0) * clamp(1 - k * 0.03, 0.2) - d - 0.03 * Math.sin(x * 3 + k * 2))); } c.lineTo(1600, 900); c.fillStyle = cols[k % 8]; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.globalAlpha = 0.6; c.stroke(); c.globalAlpha = 1; }
  c.fillStyle = RED; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); const px = X(0.45), py = Y(1.15);
  for (let i = 0; i <= 80; i++) { const a = (i / 80) * Math.PI * 2, r = 62 + 7 * Math.sin(a * 5) + 4 * Math.sin(a * 9); c.lineTo(px + Math.cos(a) * r * 1.1, py + Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(px - 12, py + 58); c.bezierCurveTo(px - 30, py + 160, X(0.1), py + 200, X(0.05), 900); c.lineTo(X(0.05) + 34, 900); c.bezierCurveTo(X(0.1) + 34, py + 200, px + 10, py + 160, px + 16, py + 58); c.fill(); c.stroke();
  c.fillStyle = '#f0a35a'; c.beginPath(); c.ellipse(px - 6, py - 4, 34, 28, 0.4, 0, 7); c.fill(); c.restore(); paper(c);
}
