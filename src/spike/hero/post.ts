/**
 * What happens to a finished picture, shared by both lenses: tilt-shift depth of field,
 * bloom, grade, vignette and grain. Also the light sprites (glow, streak, sparkle) and the
 * material textures, which both lenses use so they read as one world.
 *
 * Blur is done by shrinking the picture and enlarging it again, in steps. It is cheap, it
 * works in every browser (no canvas filters), and its size is set in stage units, so a
 * frame looks the same at any resolution.
 */
import { clamp, H, prng, TAU, W, type Ctx } from '../canvas';
import { css, type RGB } from './iso';

// ------------------------------------------------------------------ scratch surfaces

const surfaces = new Map<string, Ctx>();
/** A scratch canvas by name and size, shared by every frame that asks for the same one. */
export function surface(name: string, w: number, h: number): Ctx {
  const key = `${name}:${Math.round(w)}x${Math.round(h)}`;
  let c = surfaces.get(key);
  if (!c) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w));
    cv.height = Math.max(1, Math.round(h));
    c = cv.getContext('2d')!;
    surfaces.set(key, c);
    // a resized window should not leave old sizes behind for ever
    if (surfaces.size > 60) surfaces.delete(surfaces.keys().next().value!);
  }
  return c;
}

/**
 * Draw something soft: `draw` paints on a small surface (`res` stage units per pixel, so
 * that is roughly how soft its edges come out) which is then laid over `g`, enlarged.
 * `base` fills it first ('#fff' for a layer that will be multiplied).
 */
export function soft(g: Ctx, name: string, res: number, base: string | null, draw: (s: Ctx) => void, op: GlobalCompositeOperation, alpha = 1, clip?: () => void) {
  const s = surface(name, W / res, H / res);
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalAlpha = 1;
  s.globalCompositeOperation = 'source-over';
  if (base) {
    s.fillStyle = base;
    s.fillRect(0, 0, s.canvas.width, s.canvas.height);
  } else s.clearRect(0, 0, s.canvas.width, s.canvas.height);
  s.setTransform(1 / res, 0, 0, 1 / res, 0, 0);
  draw(s);
  g.save();
  clip?.();
  g.globalCompositeOperation = op;
  g.globalAlpha = alpha;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'low';
  g.drawImage(s.canvas, 0, 0, W, H);
  g.restore();
}

// ------------------------------------------------------------------ finishing

export interface Finish {
  /** Stage y of the plane of focus, and how far from it things stay sharp. */
  focusY: number;
  sharp: number;
  /** Distance from the focus line at which the first and the second blur are complete. */
  blur1: number;
  blur2: number;
  /** Tilt of the focus line: stage units of y per unit of x. */
  tilt?: number;
  bloom: number;
  bloomMode: GlobalCompositeOperation;
  gradeTop: RGB;
  gradeBottom: RGB;
  grade: number;
  vignette: number;
  grain: number;
  /** Seconds, to move the grain. */
  t: number;
}

const LEVELS = [640, 320, 160, 80];

function copy(dst: Ctx, src: HTMLCanvasElement) {
  dst.setTransform(1, 0, 0, 1, 0, 0);
  dst.globalAlpha = 1;
  dst.globalCompositeOperation = 'copy';
  dst.imageSmoothingEnabled = true;
  dst.imageSmoothingQuality = 'low';
  dst.drawImage(src, 0, 0, dst.canvas.width, dst.canvas.height);
  dst.globalCompositeOperation = 'source-over';
}

/** The scene, shrunk in halves: each level is the last one blurred a little more. */
function pyramid(scene: HTMLCanvasElement): Ctx[] {
  let src = scene;
  if (scene.width > 1400) {
    const half = surface('half', scene.width / 2, scene.height / 2);
    copy(half, src);
    src = half.canvas;
  }
  return LEVELS.map((w) => {
    const lv = surface('level', w, (w * H) / W);
    copy(lv, src);
    src = lv.canvas;
    return lv;
  });
}

/**
 * Finish a picture that has been drawn on `c`: depth of field, bloom, grade, vignette.
 * Grain comes last, after any caption (see `grain`).
 *
 * Every pass is one full-size draw at most: the blur and its mask are prepared small and
 * enlarged once.
 */
export function finish(c: Ctx, f: Finish) {
  const w = c.canvas.width;
  const h = c.canvas.height;
  const k = w / W;
  const levels = pyramid(c.canvas);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'low';

  // ---- tilt-shift: two bands of blur, growing away from the line of focus
  const mid = surface('mid', 640, 360);
  const mk = 640 / W;
  const tilt = f.tilt ?? 0;
  const band = (level: number, from: number, to: number) => {
    // the blurred picture at 640 wide (enlarging in two steps is much smoother than in one)...
    copy(mid, levels[level].canvas);
    // ...cut to where it belongs: nothing at the focus line, everything far from it
    mid.globalCompositeOperation = 'destination-in';
    const nx = -tilt;
    const ny = 1;
    const nl = Math.hypot(nx, ny);
    const cx = (W / 2) * mk;
    const cy = f.focusY * mk;
    const gr = mid.createLinearGradient(cx - (nx / nl) * to * mk, cy - (ny / nl) * to * mk, cx + (nx / nl) * to * mk, cy + (ny / nl) * to * mk);
    const u = (to - from) / (2 * to);
    gr.addColorStop(0, 'rgba(0,0,0,1)');
    gr.addColorStop(u * 0.5, 'rgba(0,0,0,0.62)');
    gr.addColorStop(u, 'rgba(0,0,0,0)');
    gr.addColorStop(1 - u, 'rgba(0,0,0,0)');
    gr.addColorStop(1 - u * 0.5, 'rgba(0,0,0,0.62)');
    gr.addColorStop(1, 'rgba(0,0,0,1)');
    mid.fillStyle = gr;
    mid.fillRect(0, 0, 640, 360);
    mid.globalCompositeOperation = 'source-over';
    c.drawImage(mid.canvas, 0, 0, w, h);
  };
  // (a lens that focuses by layer, not by height in the frame, asks for no bands)
  if (f.blur2 < 5000) {
    band(1, f.sharp, f.blur1);
    band(2, f.blur1, f.blur2);
  }

  // ---- bloom: the bright parts of the picture, blurred and added back
  if (f.bloom > 0.01) {
    const b = surface('bloom', 160, 90);
    copy(b, levels[2].canvas);
    // squared, then cubed: only what is nearly white survives to glow
    b.globalCompositeOperation = 'multiply';
    b.drawImage(levels[2].canvas, 0, 0);
    b.drawImage(levels[2].canvas, 0, 0);
    // a wider, fainter skirt
    const b2 = surface('bloom2', 80, 45);
    copy(b2, b.canvas);
    b.globalCompositeOperation = 'lighter';
    b.globalAlpha = 0.6;
    b.drawImage(b2.canvas, 0, 0, 160, 90);
    b.globalAlpha = 1;
    b.globalCompositeOperation = 'source-over';
    copy(mid, b.canvas);
    c.save();
    c.globalCompositeOperation = f.bloomMode;
    c.globalAlpha = f.bloom;
    c.drawImage(mid.canvas, 0, 0, w, h);
    c.restore();
  }

  // ---- grade: warm one end of the frame against cool the other
  c.setTransform(k, 0, 0, k, 0, 0);
  if (f.grade > 0.01) {
    c.save();
    c.globalCompositeOperation = 'soft-light';
    const gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, css(f.gradeTop, f.grade));
    gr.addColorStop(1, css(f.gradeBottom, f.grade));
    c.fillStyle = gr;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
  if (f.vignette > 0.01) {
    c.save();
    c.globalCompositeOperation = 'multiply';
    const v = c.createRadialGradient(W / 2, H * 0.46, 380, W / 2, H * 0.46, 1050);
    v.addColorStop(0, 'rgba(255,255,255,1)');
    const d = Math.round(255 * (1 - f.vignette));
    v.addColorStop(0.6, `rgb(${Math.round((255 + d) / 2)},${Math.round((255 + d) / 2)},${Math.round((255 + d * 1.06) / 2)})`);
    v.addColorStop(1, `rgb(${d},${d},${Math.min(255, Math.round(d * 1.12))})`);
    c.fillStyle = v;
    c.fillRect(0, 0, W, H);
    c.restore();
  }
}

/** Film grain over the finished frame. It moves 12 times a second and is tied to the clock, so a frozen frame is repeatable. */
export function grain(c: Ctx, strength: number, t: number) {
  if (strength <= 0.003) return;
  const tile = surface('grain', 256, 256);
  if (!tile.canvas.dataset.made) {
    tile.canvas.dataset.made = '1';
    const img = tile.createImageData(256, 256);
    const rand = prng(71);
    for (let i = 0; i < img.data.length; i += 4) {
      // two samples averaged: softer than white noise, closer to film
      const v = (rand() + rand()) * 127.5;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    tile.putImageData(img, 0, 0);
  }
  const rand = prng(9000 + Math.floor(t * 12));
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'overlay';
  c.globalAlpha = strength;
  const p = c.createPattern(tile.canvas, 'repeat')!;
  p.setTransform(new DOMMatrix().translate(Math.floor(rand() * 256), Math.floor(rand() * 256)).scale(1.5));
  c.fillStyle = p;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
}

// ------------------------------------------------------------------ light sprites

function sprite(name: string, size: number, make: (g: Ctx) => void): HTMLCanvasElement {
  const s = surface(name, size, size);
  if (!s.canvas.dataset.made) {
    s.canvas.dataset.made = '1';
    make(s);
  }
  return s.canvas;
}

/** A soft round light, added to the picture: a hot centre and a long faint skirt. */
export function glow(c: Ctx, x: number, y: number, r: number, col: RGB, a = 1) {
  if (a <= 0.003 || r <= 0.2) return;
  const sp = sprite(`glow-${css(col)}`, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [stop, alpha] of [[0, 1], [0.06, 0.82], [0.14, 0.52], [0.26, 0.28], [0.42, 0.13], [0.6, 0.05], [0.8, 0.014], [1, 0]]) gr.addColorStop(stop, css(col, alpha));
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  });
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= clamp(a);
  c.drawImage(sp, x - r, y - r, r * 2, r * 2);
  c.restore();
}

/** Light with no source in it: a pool on a floor, mist, the wash of a lamp on a wall. */
export function pool(c: Ctx, x: number, y: number, rx: number, ry: number, col: RGB, a = 1, op: GlobalCompositeOperation = 'lighter') {
  if (a <= 0.003 || rx <= 0.01 || ry <= 0.01) return;
  const sp = sprite(`pool-${css(col)}`, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      gr.addColorStop(u, css(col, (1 - u * u) ** 2));
    }
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  });
  c.save();
  c.globalCompositeOperation = op;
  c.globalAlpha *= clamp(a);
  c.drawImage(sp, x - rx, y - ry, rx * 2, ry * 2);
  c.restore();
}

/** A streak of light: a glow stretched along one axis. */
export function streak(c: Ctx, x: number, y: number, rx: number, ry: number, col: RGB, a = 1, angle = 0) {
  if (a <= 0.003) return;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(rx / 100, ry / 100);
  glow(c, 0, 0, 100, col, a);
  c.restore();
}

/** A four-point glint: metal or glass catching the light for a moment. */
export function sparkle(c: Ctx, x: number, y: number, r: number, col: RGB, a = 1) {
  if (a <= 0.01) return;
  streak(c, x, y, r, r * 0.16, col, a);
  streak(c, x, y, r * 0.16, r, col, a);
  glow(c, x, y, r * 0.5, col, a * 0.8);
}

/** An out-of-focus point of light: a soft-edged disc, brighter at the rim. */
export function bokeh(c: Ctx, x: number, y: number, r: number, col: RGB, a = 1) {
  if (a <= 0.003) return;
  const sp = sprite(`bokeh-${css(col)}`, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, css(col, 0.55));
    gr.addColorStop(0.74, css(col, 0.7));
    gr.addColorStop(0.9, css(col, 1));
    gr.addColorStop(1, css(col, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= clamp(a);
  c.drawImage(sp, x - r, y - r, r * 2, r * 2);
  c.restore();
}

// ------------------------------------------------------------------ materials

/**
 * A texture for a material, as a pattern of mid-grey variation. It is laid over a surface
 * with 'soft-light', so it changes neither hue nor overall brightness: stone gets its
 * mottle, asphalt its speckle, wood its streaks. `px` is the tile's pixels per world metre.
 */
export function texture(g: Ctx, kind: 'stone' | 'speckle' | 'wood' | 'marble', px = 48): CanvasPattern {
  const size = 256;
  const tile = sprite(`tex-${kind}`, size, (s) => {
    const rand = prng(kind.length * 977 + 13);
    s.fillStyle = '#808080';
    s.fillRect(0, 0, size, size);
    const blot = (n: number, r0: number, r1: number, a: number) => {
      for (let i = 0; i < n; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const r = r0 + rand() * (r1 - r0);
        const v = rand() < 0.5 ? 0 : 255;
        // wrap, so the tile repeats without seams
        for (const dx of [-size, 0, size])
          for (const dy of [-size, 0, size]) {
            const gr = s.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
            gr.addColorStop(0, `rgba(${v},${v},${v},${a})`);
            gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
            s.fillStyle = gr;
            s.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
          }
      }
    };
    if (kind === 'stone') {
      blot(40, 30, 80, 0.2);
      blot(260, 2, 7, 0.22);
    } else if (kind === 'speckle') {
      blot(24, 30, 70, 0.16);
      blot(900, 0.8, 2.2, 0.36);
    } else if (kind === 'marble') {
      blot(30, 30, 90, 0.2);
      s.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        let x = rand() * size;
        let y = rand() * size;
        const v = rand() < 0.6 ? 255 : 0;
        s.strokeStyle = `rgba(${v},${v},${v},${0.1 + rand() * 0.2})`;
        s.lineWidth = 0.6 + rand() * 1.6;
        s.beginPath();
        s.moveTo(x, y);
        let a = rand() * TAU;
        for (let j = 0; j < 9; j++) {
          a += (rand() - 0.5) * 1.3;
          x += Math.cos(a) * 16;
          y += Math.sin(a) * 16;
          s.lineTo(x, y);
        }
        s.stroke();
      }
    } else {
      blot(20, 30, 70, 0.14);
      for (let i = 0; i < 150; i++) {
        const y = rand() * size;
        const v = rand() < 0.5 ? 0 : 255;
        s.fillStyle = `rgba(${v},${v},${v},${0.05 + rand() * 0.14})`;
        s.fillRect(0, y, size, 0.6 + rand() * 2);
      }
    }
  });
  const p = g.createPattern(tile, 'repeat')!;
  p.setTransform(new DOMMatrix().scale(1 / px));
  return p;
}
