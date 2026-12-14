/**
 * Side-on figures: a longhorn, a rider on a horse, and a standing person. Silhouettes only,
 * with light on their edges: no faces (art direction: people kept simple and abstract).
 */
import { rgba, TAU, type Ctx } from '../../src/engine/draw';

/** A longhorn from the side, facing right, standing on y. `fat` 0..1 fills it out; `step` swings its legs. */
export function longhorn(c: Ctx, x: number, y: number, s: number, fill: string, rim: string, fat = 0.5, step = 0, horn = '#F2DCC0') {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const bh = 13 + 14 * fat; // body height
  const by = -26 - bh / 2;
  // legs
  c.strokeStyle = fill;
  c.lineWidth = 3.2;
  c.lineCap = 'round';
  const legs: [number, number][] = [[-17, 1], [-11, -1], [13, -1], [19, 1]];
  for (const [lx, dir] of legs) {
    c.beginPath();
    c.moveTo(lx, by + bh / 2 - 2);
    c.lineTo(lx + Math.sin(step) * 3 * dir, 0);
    c.stroke();
  }
  // body
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(0, by, 27 + 2 * fat, bh / 2 + 1, 0, 0, TAU);
  c.fill();
  // neck and head
  c.beginPath();
  c.moveTo(20, by - 4);
  c.quadraticCurveTo(30, by - 8, 34, by - 2);
  c.lineTo(36, by + 8);
  c.quadraticCurveTo(28, by + 8, 20, by + 6);
  c.fill();
  c.beginPath();
  c.ellipse(37, by + 4, 4.5, 6, 0.3, 0, TAU);
  c.fill();
  // tail
  c.strokeStyle = fill;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-27, by - 2);
  c.quadraticCurveTo(-31, by + 8, -29, by + 16);
  c.stroke();
  // the long horns, wide and turned up at the tips
  c.strokeStyle = horn;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(20, by - 12);
  c.quadraticCurveTo(28, by - 1, 37, by - 2);
  c.quadraticCurveTo(46, by - 1, 54, by - 12);
  c.stroke();
  // the low sun on its back
  c.strokeStyle = rgba(rim, 0.8);
  c.lineWidth = 1.4;
  c.beginPath();
  c.ellipse(0, by, 27 + 2 * fat, bh / 2 + 1, 0, Math.PI * 1.15, Math.PI * 1.85);
  c.stroke();
  c.restore();
}

/** A rider on a horse, from the side, facing right. `hat` scales the hat; `slight` narrows the rider. */
export function horseman(c: Ctx, x: number, y: number, s: number, fill: string, rim: string, step = 0, hat = 1, slight = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.strokeStyle = fill;
  c.lineCap = 'round';
  c.lineWidth = 3.6;
  for (const [lx, dir] of [[-16, 1], [-11, -1], [14, -1], [19, 1]] as [number, number][]) {
    c.beginPath();
    c.moveTo(lx, -32);
    c.lineTo(lx + Math.sin(step) * 4 * dir, 0);
    c.stroke();
  }
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(0, -38, 25, 11, 0, 0, TAU);
  c.fill();
  // neck and head
  c.beginPath();
  c.moveTo(13, -46);
  c.quadraticCurveTo(22, -60, 28, -66);
  c.lineTo(36, -60);
  c.quadraticCurveTo(30, -48, 26, -36);
  c.fill();
  c.beginPath();
  c.ellipse(36, -58, 8, 4, 0.6, 0, TAU);
  c.fill();
  // tail
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-24, -42);
  c.quadraticCurveTo(-32, -30, -30, -16);
  c.stroke();
  // the rider: body, hat
  c.beginPath();
  c.roundRect(-6 * slight, -68, 11 * slight, 26, 4 * slight);
  c.fill();
  c.beginPath();
  c.arc(0, -74, 5 * slight, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(0, -78, 11 * hat, 2.2 * hat, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.roundRect(-5 * hat, -78 - 8 * hat, 10 * hat, 8 * hat, 3);
  c.fill();
  c.strokeStyle = rgba(rim, 0.8);
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-6, -64);
  c.lineTo(-6, -46);
  c.stroke();
  c.restore();
}

export interface Person {
  /** Height relative to the usual. */
  h: number;
  /** Shoulders relative to the usual. */
  w: number;
  /** Hat: brim width and crown height. */
  brim: number;
  crown: number;
  /** The colour their light is. */
  light: string;
}

/** A standing person: hat, head, body, legs. No face. */
export function person(c: Ctx, x: number, y: number, s: number, p: Person, fill: string, rim: string, rimA = 0.8) {
  c.save();
  c.translate(x, y);
  c.scale(s * p.w, s * p.h);
  c.fillStyle = fill;
  // legs
  c.beginPath();
  c.roundRect(-9, -52, 7, 52, 3);
  c.roundRect(2, -52, 7, 52, 3);
  c.fill();
  // body
  c.beginPath();
  c.roundRect(-13, -100, 26, 52, 8);
  c.fill();
  // head
  c.beginPath();
  c.arc(0, -110, 9, 0, TAU);
  c.fill();
  // hat
  c.beginPath();
  c.ellipse(0, -117, 10 + p.brim, 2.6, 0, 0, TAU);
  c.fill();
  c.beginPath();
  c.roundRect(-7, -117 - p.crown, 14, p.crown, 4);
  c.fill();
  // the light on one edge
  c.strokeStyle = rgba(rim, rimA);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(13, -94);
  c.lineTo(13, -52);
  c.moveTo(9, -4);
  c.lineTo(9, -48);
  c.stroke();
  c.beginPath();
  c.arc(0, -110, 9, -1.2, 0.9);
  c.stroke();
  c.restore();
}
