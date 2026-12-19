/**
 * 4.9: how smooth. One of the mirrors, alone, catching the light. Then a map: Germany. The
 * mirror grows until it covers the country. A marker picks out its biggest bump, and a
 * close view shows how small that is.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, tag } from '../../../../src/engine/house';
import { GERMANY } from '../../parts';
import { CHIP, CX } from '../../look';
import { hairline, plan, serif, settle, size, stage, stroke, waiting } from '../kit';

export const T49 = plan('4.9', { lead: 0.4, tail: 1.9 });
const S2 = T49.cues[1];

const MAP = { x: 500, y: 320, s: 1.05, mid: [146, 200] as [number, number] };
const COVERS = 228;
const CLOSE = { x: 1150, y: 292, r: 150 };
const BUMP = { x: 574, y: 268 };
const MARKED = S2 + 3.6;
/**
 * While the shot waits, the light goes on sliding across the mirror, as it has all along; and
 * a second band of it comes in half a turn behind the first, so that there is always light
 * crossing it (one band alone leaves the mirror bare for two seconds at a time).
 */
const wait = waiting();

/**
 * The mirror, seen from in front: a disc that is all reflection. `open` is how far it is turned
 * to face us. `again`: how much there is of a second band of light, half a turn behind the first.
 */
function disc(c: Ctx, x: number, y: number, r: number, open: number, film: number, a = 1, through = 0, again = 0) {
  if (a <= 0.003 || r <= 0.5) return;
  const ry = r * open;
  c.save();
  c.globalAlpha *= a;
  glow(c, x, y, r * 1.5, CHIP.violet, 0.3);
  // its thickness, when it is tilted
  const thick = 16 * (1 - open) * Math.min(1, r / 120);
  if (thick > 0.5) {
    c.beginPath();
    c.ellipse(x, y + thick, r, ry, 0, 0, TAU);
    c.fillStyle = '#15154E';
    c.fill();
    hairline(c, 0.5, 1.1, CHIP.line);
    c.stroke();
  }
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, TAU);
  const face = c.createLinearGradient(x - r, y - ry, x + r, y + ry);
  face.addColorStop(0, rgba('#8E8AF2', 1 - 0.45 * through));
  face.addColorStop(0.5, rgba('#4B48BC', 1 - 0.55 * through));
  face.addColorStop(1, rgba('#2A2984', 1 - 0.45 * through));
  c.fillStyle = face;
  c.fill();
  // the light sliding across it
  c.save();
  c.clip();
  c.transform(1, 0, -0.5, 1, 0, 0);
  for (const [behind, much] of [[0, 1], [0.75, again]]) {
    if (much <= 0.003) continue;
    const sweep = ((film * 0.3 + behind) % 1.5) - 0.25;
    const sx = x + lerp(-r * 1.3, r * 1.3, sweep);
    const band = c.createLinearGradient(sx - r * 0.3, 0, sx + r * 0.3, 0);
    band.addColorStop(0, rgba(CHIP.hot, 0));
    band.addColorStop(0.5, rgba(CHIP.hot, (0.5 - 0.25 * through) * much));
    band.addColorStop(1, rgba(CHIP.hot, 0));
    c.fillStyle = band;
    c.fillRect(x - r * 3, y - r, r * 6, r * 2);
  }
  c.restore();
  // where the room's light sits on it, always
  c.save();
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, TAU);
  c.clip();
  const shine = c.createRadialGradient(x - r * 0.45, y - ry * 0.5, 0, x - r * 0.45, y - ry * 0.5, r * 0.9);
  shine.addColorStop(0, rgba(CHIP.hot, 0.55 * (1 - 0.6 * through)));
  shine.addColorStop(1, rgba(CHIP.hot, 0));
  c.fillStyle = shine;
  c.fillRect(x - r, y - ry, r * 2, ry * 2);
  c.restore();
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, TAU);
  hairline(c, 0.95, 2.4, CHIP.hot);
  c.stroke();
  c.restore();
}

function germany(c: Ctx, a: number) {
  if (a <= 0.003) return;
  c.beginPath();
  GERMANY.forEach(([x, y], i) => {
    const px = MAP.x + (x - MAP.mid[0]) * MAP.s;
    const py = MAP.y + (y - MAP.mid[1]) * MAP.s;
    if (i) c.lineTo(px, py);
    else c.moveTo(px, py);
  });
  c.closePath();
  c.fillStyle = rgba('#2B2A7A', 0.75 * a);
  c.fill();
  c.lineJoin = 'round';
  hairline(c, 0.9 * a, 1.6, CHIP.pale);
  c.stroke();
}

export function paint49(c: Ctx, f: Frame) {
  const { t } = f;
  const shown = seg(t, 0.1, 1.0, ease.out);
  // it turns to face us and goes to the map, small; then grows to cover the country
  const turn = seg(t, S2 - 0.5, S2 + 0.7, ease.io);
  const grow = seg(t, S2 + 1.0, S2 + 2.9, ease.io);
  const map = seg(t, S2 - 0.2, S2 + 0.7, ease.out);
  const r = lerp(lerp(230, 34, turn), COVERS, grow);
  const x = lerp(CX, MAP.x, turn);
  const y = lerp(300, MAP.y, turn);
  const marked = seg(t, MARKED, MARKED + 0.5, ease.out);
  const close = seg(t, MARKED + 0.3, MARKED + 1.1, ease.out);
  const fs = size(f, 14, 10.5);

  stage(c, f, { glow: 0.6 }, () => {
    germany(c, map);
    tag(c, 'Germany', MAP.x, MAP.y + 240, CHIP.pale, 0.8 * map * (1 - grow), 'center', fs);
    disc(c, x, y, r, lerp(0.36, 1, turn), f.film, shown, 0.75 * turn, settle(wait(f), 1.5));
    // the country still shows through the mirror, faintly: its outline
    if (grow > 0) {
      c.save();
      c.globalAlpha = 0.5 * grow;
      c.beginPath();
      GERMANY.forEach(([gx, gy], i) => {
        const px = MAP.x + (gx - MAP.mid[0]) * MAP.s;
        const py = MAP.y + (gy - MAP.mid[1]) * MAP.s;
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      });
      c.closePath();
      hairline(c, 1, 1.4, CHIP.hot);
      c.stroke();
      c.restore();
    }
    tag(c, 'a mirror as big as Germany', MAP.x, MAP.y + 262, CHIP.pale, 0.8 * grow, 'center', fs);

    // the marker, and the close view of what it marks
    if (marked > 0) {
      glow(c, BUMP.x, BUMP.y, 22, CHIP.hot, 0.8 * marked);
      c.beginPath();
      c.arc(BUMP.x, BUMP.y, 7, 0, TAU);
      hairline(c, marked, 1.6, CHIP.hot);
      c.stroke();
    }
    if (close > 0) {
      const { x: qx, y: qy, r: qr } = CLOSE;
      const R = qr * lerp(0.6, 1, close);
      // the leader: two lines from the marker to the edge of the close view
      hairline(c, 0.45 * close, 1.1, CHIP.pale);
      const ang = Math.atan2(qy - BUMP.y, qx - BUMP.x);
      for (const s of [-1, 1]) stroke(c, BUMP.x, BUMP.y, qx + R * Math.cos(ang + s * (Math.PI / 2 + 0.1)), qy + R * Math.sin(ang + s * (Math.PI / 2 + 0.1)));
      c.save();
      c.globalAlpha = close;
      c.beginPath();
      c.arc(qx, qy, R, 0, TAU);
      c.fillStyle = '#0A0A32';
      c.fill();
      c.save();
      c.clip();
      // the surface: all but flat. One bump, hardly there.
      const base = qy + 34;
      const body = c.createLinearGradient(0, base - 20, 0, qy + R);
      body.addColorStop(0, '#4B48BC');
      body.addColorStop(1, '#1B1A5A');
      c.beginPath();
      c.moveTo(qx - R, qy + R);
      for (let px = -R; px <= R; px += 2) c.lineTo(qx + px, base - 13 * Math.exp(-((px + 18) ** 2) / 340));
      c.lineTo(qx + R, qy + R);
      c.closePath();
      c.fillStyle = body;
      c.fill();
      c.beginPath();
      for (let px = -R; px <= R; px += 2) c.lineTo(qx + px, base - 13 * Math.exp(-((px + 18) ** 2) / 340));
      hairline(c, 1, 2, CHIP.hot);
      c.stroke();
      c.restore();
      // how high: a measure beside it
      const mx = qx + 34;
      hairline(c, 0.9, 1.3, CHIP.pale);
      stroke(c, mx - 8, base - 13, mx + 8, base - 13);
      stroke(c, mx - 8, base, mx + 8, base);
      stroke(c, mx, base - 13, mx, base - 46);
      c.beginPath();
      c.arc(qx, qy, R, 0, TAU);
      hairline(c, 0.9, 1.6, CHIP.pale);
      c.stroke();
      c.restore();
      const said = seg(t, MARKED + 0.9, MARKED + 1.5, ease.out);
      serif(c, 'a tenth of a millimetre', qx, qy - qr - 22, size(f, 30, 15), CHIP.hot, said * clamp(close), 'center');
      tag(c, 'its biggest bump', qx, qy + qr + 36, CHIP.pale, 0.8 * said, 'center', fs);
    }
  });
}
