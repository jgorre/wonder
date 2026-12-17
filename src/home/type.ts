/** The wall's type: the house serif with its optical sizes (finer and tighter at display size than the captions' cut), and the sans for small print. */
import optical from '@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2?url';
import '@fontsource-variable/instrument-sans';

const DISPLAY = '"iWonder Display", "Newsreader Variable", Georgia, serif';

let loading: Promise<unknown> | null = null;
/** (A font that cannot be fetched must not cost the viewer the wall: it is shown in the next best one.) */
export const fonts = () =>
  (loading ??= Promise.allSettled([
    new FontFace('iWonder Display', `url(${optical})`, { weight: '200 800' }).load().then((f) => document.fonts.add(f)),
    document.fonts.load('450 14px "Instrument Sans Variable"'),
  ]));

/** A question as it stands on a card: the last words take the scene's colour. */
export function ask(host: HTMLElement, lines: string, { size, lit }: { size: number; lit: string }, cls: string) {
  const e = document.createElement('span');
  e.className = cls;
  e.textContent = lines;
  const large = size > 60;
  const two = lines.split('\n').length === 2;
  Object.assign(e.style, {
    font: `${large ? 500 : 550} ${size}px/1 ${DISPLAY}`,
    letterSpacing: large ? '-0.032em' : '-0.022em',
    backgroundImage: two ? `linear-gradient(166deg, #fffaf2 44%, ${lit} 80%)` : `linear-gradient(172deg, #fffaf2 48%, ${lit} 82%)`,
  });
  host.appendChild(e);
  return e;
}
