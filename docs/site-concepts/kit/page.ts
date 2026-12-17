/** What the stills share: the type, and a way to put things on the page. Stage units are CSS pixels of a 1600×900 laptop. */
import optical from '@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2?url';
import '@fontsource-variable/instrument-sans';

export const DPR = 2;
/** The house serif with its optical sizes: at display size it is finer and tighter than the captions' cut. */
export const DISPLAY = '"iWonder Display", "Newsreader Variable", Georgia, serif';
export const SANS = '"Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif';

export async function fonts() {
  const face = new FontFace('iWonder Display', `url(${optical})`, { weight: '200 800' });
  document.fonts.add(await face.load());
  await Promise.all([300, 400, 500, 600].map((w) => document.fonts.load(`${w} 20px "Instrument Sans Variable"`)));
}

type Style = Partial<CSSStyleDeclaration> & Record<string, string | undefined>;
export function el(host: HTMLElement, style: Style, text = '', tag = 'div'): HTMLElement {
  const e = document.createElement(tag);
  Object.assign(e.style, { position: 'absolute', margin: '0' }, style);
  if (text) e.textContent = text;
  host.appendChild(e);
  return e;
}
export function canvas(host: HTMLElement, x: number, y: number, w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * DPR);
  cv.height = Math.round(h * DPR);
  Object.assign(cv.style, { position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  host.appendChild(cv);
  const c = cv.getContext('2d')!;
  c.scale(DPR, DPR);
  return [cv, c];
}
export const px = (n: number) => `${n}px`;

/** Where the camera of an expand has got to, half way through it: a still of a thing in motion. */
export const HALF = 0.5;
