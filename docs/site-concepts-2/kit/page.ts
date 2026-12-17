/** What the stills share: the type, and a way to put things on the page. Stage units are CSS pixels of a 1600×900 laptop. */
import optical from '@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2?url';
import opticalItalic from '@fontsource-variable/newsreader/files/newsreader-latin-opsz-italic.woff2?url';
import '@fontsource-variable/instrument-sans';

export const DPR = 2;
/** The house serif with its optical sizes: at display size it is finer and tighter than the captions' cut. */
export const DISPLAY = '"iWonder Display", "Newsreader Variable", Georgia, serif';
export const SANS = '"Instrument Sans Variable", "Helvetica Neue", Arial, sans-serif';

export async function fonts() {
  const face = new FontFace('iWonder Display', `url(${optical})`, { weight: '200 800' });
  document.fonts.add(await face.load());
  const italic = new FontFace('iWonder Display', `url(${opticalItalic})`, { weight: '200 800', style: 'italic' });
  document.fonts.add(await italic.load());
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

/** The pointer, for the stills of a hover: a plain hand, so the eye knows which card is being touched. */
export function hand(host: HTMLElement, x: number, y: number) {
  const e = el(host, { left: px(x - 9), top: px(y - 2), width: '30px', height: '34px', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.45))' });
  e.innerHTML =
    '<svg viewBox="0 0 30 34" width="30" height="34"><path d="M8.2 3.6a2.5 2.5 0 0 1 5 0v10.2l1.1-.1a2.3 2.3 0 0 1 4.3.8 2.2 2.2 0 0 1 3.9 1 2.1 2.1 0 0 1 3.6 1.6v6.6c0 5-3 8.3-8.2 8.3-4.300 0-6.300-1.700-8.300-5l-5-8.200c-1.500-2.600 1.500-4.500 3.300-2.500l.3.400z" fill="#fff" stroke="#15121c" stroke-width="1.500" stroke-linejoin="round"/></svg>';
}

/** Where the camera of an expand has got to, half way through it: a still of a thing in motion. */
export const HALF = 0.5;
