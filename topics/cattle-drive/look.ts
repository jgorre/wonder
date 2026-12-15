/**
 * cattle-drive: the topic's look, "Long shadows" (concepts/README.md). The low sun does the
 * drawing: side-on the herd is silhouettes in lit dust against the sun; from above each animal
 * is a sunlit hide and a long shadow that is its whole side view.
 *
 * Here: the palette, the air the map shots sit in, and the map's lettering. The herd itself
 * (figures, gait, camera, renderer) is in ./herd.
 */
import './look.css';
import { AIR, atmosphere, type AirMoment, type Atmosphere } from '../../src/engine/atmosphere';
import type { Frame } from '../../src/engine/canvas';
import { clamp, type Ctx } from '../../src/engine/draw';
import { SANS, SERIF } from '../../src/engine/house';

export const CATTLE = {
  bg0: '#0B0612',
  bg1: '#170B19',
  /** The canvas's own dark, for scrims and vignettes. */
  dark: '#10061A',
  ink: '#FFF1E2',
  line: '#C9A6A0',
  dim: '#7A5560',
  faint: '#3A2233',
  /** The sun's gold: what is lit, what matters. */
  gold: '#FFC58A',
  hot: '#FFF0CF',
  ember: '#E8784A',
  dust: '#FF9650',
  /** A body against the light. */
  silhouette: '#1A0918',
  /** A shadow on lit ground. */
  shadow: '#3A1238',
  bone: '#FFF1D2',
};

/** Where a shot's subject sits: the middle of the picture above the words. */
export const CX = 800;
export const CY = 320;

/** The air of the map shots: the same seed and light, so the dust is unbroken across their cuts. */
export function mapAir(light: [number, number] = [CX, CY], bloom = 0.35): Atmosphere {
  return atmosphere(AIR.cattle, { seed: 7, light, reach: 900, bloom });
}

/** How fast the air may change while the film runs: this much of its whole range a second. */
const AIR_RATE = 0.4;
let last = { film: -1, intensity: 0, glow: 0 };
/** The moment the air is painted at. While the film runs it only ever moves slowly towards what a shot asks for. */
export function airAt(f: Frame, intensity: number, glow = 1): AirMoment {
  const dt = f.film - last.film;
  if (f.live && dt >= 0 && dt < 0.25) {
    const step = dt * AIR_RATE;
    intensity = last.intensity + Math.max(-step, Math.min(step, intensity - last.intensity));
    glow = last.glow + Math.max(-step, Math.min(step, glow - last.glow));
  }
  last = { film: f.film, intensity, glow };
  return { k: f.k, life: f.film, intensity, glow };
}

/** A name lettered on the land, as an engraved map sets it: serif capitals, widely spaced. */
export function lettered(c: Ctx, str: string, x: number, y: number, size: number, color: string, a = 1, track = 0.42, align: CanvasTextAlign = 'center') {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `500 ${size}px ${SERIF}`;
  const gap = size * track;
  c.letterSpacing = `${gap}px`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  c.fillText(str.toUpperCase(), x + (align === 'center' ? gap / 2 : align === 'right' ? gap : 0), y);
  c.restore();
}

/** A hairline label: small capitals in the sans, as the map's annotations are set. */
export function hairLabel(c: Ctx, str: string, x: number, y: number, size: number, color: string, a = 1, align: CanvasTextAlign = 'center') {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `600 ${size}px ${SANS}`;
  const gap = size * 0.22;
  c.letterSpacing = `${gap}px`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  c.fillText(str.toUpperCase(), x + (align === 'center' ? gap / 2 : align === 'right' ? gap : 0), y);
  c.restore();
}

/** A figure in the serif: a price, a number. */
export function figure(c: Ctx, str: string, x: number, y: number, size: number, color: string, a = 1, align: CanvasTextAlign = 'center', weight = 500) {
  if (a <= 0.003) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.font = `${weight} ${size}px ${SERIF}`;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  c.fillStyle = color;
  c.fillText(str, x, y);
  c.restore();
}
