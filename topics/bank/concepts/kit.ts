/**
 * Shared by the three bank concepts: only the things that are not the look (the caption, film
 * grain, a soft-focus layer, a glow). Each concept's world, palette and light is its own, in
 * <concept>/still.ts. Nothing here comes from the storyboard animatic.
 */
import '@fontsource-variable/newsreader';
import '@fontsource-variable/newsreader/wght-italic.css';
import '@fontsource-variable/sora';
import { offscreen, prng, type Ctx } from '../../../src/engine/draw';

export const W = 1600;
export const H = 900;
export const SERIF = "'Newsreader Variable', Georgia, serif";
export const SANS = "'Sora Variable', system-ui, sans-serif";

/** The script's words, painted as the player shows them: serif, centred, on a scrim. */
export function caption(c: Ctx, lines: string[], scrim: [number, number, number], ink = '#fff1e2', strength = 1) {
  const g = c.createLinearGradient(0, 600, 0, H);
  const s = (a: number) => `rgba(${scrim[0]},${scrim[1]},${scrim[2]},${a * strength})`;
  g.addColorStop(0, s(0));
  g.addColorStop(0.4, s(0.45));
  g.addColorStop(0.75, s(0.82));
  g.addColorStop(1, s(0.94));
  c.save();
  c.fillStyle = g;
  c.fillRect(0, 600, W, 300);
  c.font = `420 38px ${SERIF}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.shadowColor = s(0.8);
  c.shadowBlur = 16;
  c.fillStyle = ink;
  lines.forEach((line, i) => c.fillText(line, W / 2, 800 + (i - (lines.length - 1) / 2) * 52));
  c.restore();
}

/** Film grain, so dark gradients do not band. */
export function grain(c: Ctx, amount = 0.04, seed = 7) {
  const rand = prng(seed);
  const n = 256;
  const [cv, g] = offscreen(n, n);
  const img = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = rand() * 255;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  c.save();
  c.globalAlpha = amount;
  c.globalCompositeOperation = 'overlay';
  c.fillStyle = c.createPattern(cv, 'repeat')!;
  c.fillRect(0, 0, W, H);
  c.restore();
}

/** Light added to the picture: a soft round falloff. `rgb` is "r,g,b". */
export function glow(c: Ctx, x: number, y: number, r: number, rgb: string, a: number, squash = 1) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.translate(x, y);
  c.scale(1, squash);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.35, `rgba(${rgb},${a * 0.42})`);
  g.addColorStop(0.7, `rgba(${rgb},${a * 0.1})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}

/**
 * Draw on a layer of its own and lay it over the picture out of focus (`blur` in px), which is
 * how these stills get their depth: the far and the very near are soft, the subject is sharp.
 */
export function soft(c: Ctx, blur: number, draw: (g: Ctx) => void, alpha = 1, op: GlobalCompositeOperation = 'source-over') {
  const [cv, g] = offscreen(W, H);
  draw(g);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = alpha;
  c.globalCompositeOperation = op;
  if (blur > 0) c.filter = `blur(${blur}px)`;
  c.drawImage(cv, 0, 0);
  c.restore();
}

/** Darken towards the corners, so the light in the middle leads the eye. */
export function vignette(c: Ctx, rgb: string, strength = 0.7, cx = W / 2, cy = H / 2) {
  const g = c.createRadialGradient(cx, cy, 260, cx, cy, 1050);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(0.6, `rgba(${rgb},${strength * 0.45})`);
  g.addColorStop(1, `rgba(${rgb},${strength})`);
  c.save();
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.restore();
}
