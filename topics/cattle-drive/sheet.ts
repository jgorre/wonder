/**
 * Model sheets: the topic's figures, drawn large and small, to judge their shapes by eye.
 * Not part of the film. `npx tsx scripts/draw.ts topics/cattle-drive/sheet.ts figures`
 */
import { type Ctx } from '../../src/engine/draw';
import { glow } from '../../src/engine/house';
import { drawFigure, mounted, steer } from './figures';
import { C } from './look';

function backdrop(c: Ctx) {
  const g = c.createLinearGradient(0, 0, 0, 900);
  g.addColorStop(0, '#1A0D1E');
  g.addColorStop(0.55, '#7A3A3A');
  g.addColorStop(1, '#E8893A');
  c.fillStyle = g;
  c.fillRect(0, 0, 1600, 900);
  glow(c, 1300, 700, 700, C.sun, 0.5);
}

export function figures(c: Ctx, t: number) {
  backdrop(c);
  const look = { fill: '#140A14', rim: C.dust, rimA: 0.9, horn: C.horn, glint: 0.5 };
  // the steer: grazing, level, raised
  [-1, 0, 1].forEach((head, i) => drawFigure(c, steer({ head, tail: head * 0.6 }), 230 + i * 420, 300, 4.2, look));
  drawFigure(c, steer({ head: 0.3, horn: 1.25 }), 1420, 300, 2.6, { ...look, flip: true });
  // walking, six phases
  for (let i = 0; i < 6; i++) drawFigure(c, steer({ walk: 1, step: t + (i / 6) * Math.PI * 2, head: -0.2 }), 130 + i * 150, 480, 1.7, look);
  // small, as in the herd
  for (let i = 0; i < 14; i++) drawFigure(c, steer({ head: ((i * 7) % 5) / 2 - 1, horn: 0.8 + (i % 4) * 0.15 }), 1080 + (i % 7) * 70, 440 + Math.floor(i / 7) * 46, 0.5 + (i % 3) * 0.12, { ...look, flip: i % 3 === 0 });
  // the rider
  drawFigure(c, mounted({}), 300, 860, 3.6, look);
  drawFigure(c, mounted({ walk: 1, step: t + 1 }), 720, 860, 3.6, look);
  drawFigure(c, mounted({ head: -1, tail: 0.8 }), 1090, 860, 2.4, { ...look, flip: true });
  for (let i = 0; i < 5; i++) drawFigure(c, mounted({ walk: 1, step: t + i }), 1260 + i * 70, 860, 0.5 + i * 0.12, look);
  drawFigure(c, mounted({ loose: true, head: -0.5 }), 1420, 640, 1.8, look);
}
