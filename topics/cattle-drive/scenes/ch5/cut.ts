/**
 * A soft cut inside a shot: one whole picture dissolving into another (`mix` 0..1). Both go on
 * moving while it lasts. (Between shots the player's own dissolve does this; inside one, the
 * camera would otherwise have to travel far and fast, which this film's camera never does:
 * process/README.md, motion rule 6.)
 *
 * Two whole pictures cost twice one, so while the film plays they take turns: each frame one
 * of the two is painted afresh and the other is shown as it was a sixtieth of a second ago.
 * The dissolve itself is laid every frame. A frozen frame (a photograph, a rehearsal) paints
 * both, so it is always the same frame.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { offscreen, type Ctx } from '../../../../src/engine/draw';

type Layer = [HTMLCanvasElement, Ctx];
let layers: [Layer, Layer] | null = null;
/** The film's clock at the last frame of a cut, and whose turn it was. */
let lastFilm = -1;
let turn = 0;

export function softCut(c: Ctx, f: Frame, mix: number, from: (c: Ctx) => void, to: (c: Ctx) => void) {
  if (mix <= 0.003) return from(c);
  if (mix >= 0.997) return to(c);
  const W = c.canvas.width;
  const H = c.canvas.height;
  // (a scrap of canvas, as in a rehearsal: nothing to save by taking turns)
  if (!f.live || W < 400) {
    from(c);
    const [cv, g] = offscreen(W, H);
    g.setTransform(f.k, 0, 0, f.k, 0, 0);
    to(g);
    lay(c, f, cv, mix);
    return;
  }
  layers ??= [offscreen(W, H), offscreen(W, H)];
  let both = f.film - lastFilm > 0.1 || f.film < lastFilm;
  for (const [cv] of layers)
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
      both = true;
    }
  lastFilm = f.film;
  turn = 1 - turn;
  [from, to].forEach((paint, i) => {
    if (!both && i !== turn) return;
    const g = layers![i][1];
    g.setTransform(f.k, 0, 0, f.k, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    paint(g);
  });
  lay(c, f, layers[0][0], 1);
  lay(c, f, layers[1][0], mix);
}

function lay(c: Ctx, f: Frame, cv: HTMLCanvasElement, a: number) {
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = a;
  c.globalCompositeOperation = 'source-over';
  c.drawImage(cv, 0, 0);
  c.restore();
  c.setTransform(f.k, 0, 0, f.k, 0, 0);
}
