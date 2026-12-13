/**
 * The voice-sample page (#/voices): the same few sentences in each candidate voice, so the
 * narrator can be picked by ear. A tool, not part of any topic.
 *
 * The clips are made by `npm run voice -- --samples` (which voices and which sentences:
 * src/voice.ts). To make one of them the narrator, change VOICE there and run `npm run voice`.
 *
 *   Keys:  ↑ ↓  choose a voice     ← →  choose a sentence     space / Enter  play or stop
 *          A    play all of the chosen voice's sentences
 */
import '@fontsource-variable/newsreader';
import '@fontsource-variable/instrument-sans';
import './voices.css';
import type { VoiceSamples } from '../engine/voice-files';
import { h } from '../engine/util';
import { CANDIDATES, SOURCE, VOICE as KOKORO_VOICE } from '../voice';

/** The Kokoro voice that is the narrator now, if the narrator is a Kokoro voice at all. */
const VOICE = SOURCE === 'kokoro' ? KOKORO_VOICE : '';

const sets = import.meta.glob<VoiceSamples>('../../topics/*/voice/samples/samples.json', { eager: true, import: 'default' });
const files = import.meta.glob<string>('../../topics/*/voice/samples/*.mp3', { eager: true, query: '?url', import: 'default' });

export function renderVoices(host: HTMLElement): () => void {
  const root = h('main', 'voices', host);
  const audio = new Audio();
  let queue: HTMLButtonElement[] = [];
  let live: HTMLButtonElement | null = null;

  const stop = () => {
    audio.pause();
    queue = [];
    live?.classList.remove('is-playing');
    live?.closest('.voice')?.classList.remove('is-playing');
    live = null;
  };
  const play = (btn: HTMLButtonElement, rest: HTMLButtonElement[] = []) => {
    stop();
    queue = rest;
    live = btn;
    btn.classList.add('is-playing');
    btn.closest('.voice')?.classList.add('is-playing');
    audio.src = btn.dataset.url!;
    void audio.play().catch(stop);
  };
  audio.addEventListener('ended', () => {
    const [next, ...rest] = queue;
    if (next) setTimeout(() => (live ? play(next, rest) : undefined), 280);
    else stop();
  });

  h('a', 'voices-back', root, '‹ all topics').setAttribute('href', '#/');
  h('h1', '', root, 'Pick the narrator');
  h('p', 'voices-note', root, 'The same sentences in each voice. Click a number to hear one sentence, or a name to hear all four.');

  const grid: HTMLButtonElement[][] = [];
  for (const [path, set] of Object.entries(sets)) {
    const dir = path.slice(0, path.lastIndexOf('/') + 1);
    const lines = h('ol', 'voices-lines', root);
    for (const line of set.lines) h('li', '', lines, line.text);

    const list = h('div', 'voices-list', root);
    for (const { id, who } of CANDIDATES) {
      const clips = set.voices[id];
      if (!clips) continue;
      const row = h('div', 'voice' + (id === VOICE ? ' is-narrator' : ''), list);
      const name = h('button', 'voice-name', row);
      h('strong', '', name, id);
      h('span', '', name, who + (id === VOICE ? ' · the narrator now' : ''));
      const cells = clips.map((clip, k) => {
        const b = h('button', 'voice-clip', row, String(k + 1));
        b.dataset.url = files[dir + clip.file];
        b.title = set.lines[k].text;
        b.setAttribute('aria-label', `${id}, sentence ${k + 1}: ${set.lines[k].text}`);
        b.addEventListener('click', () => (live === b ? stop() : play(b)));
        return b;
      });
      name.addEventListener('click', () => (row.classList.contains('is-playing') ? stop() : play(cells[0], cells.slice(1))));
      grid.push(cells);
    }
  }

  const how = h('p', 'voices-how', root);
  how.append('To change the narrator: set ');
  h('code', '', how, 'VOICE');
  how.append(' in ');
  h('code', '', how, 'src/voice.ts');
  how.append(' to one of these names, then run ');
  h('code', '', how, 'npm run voice');
  how.append('. Voices: Kokoro (Apache 2.0), made on this machine.');

  // The keyboard walks the grid: up and down between voices, left and right between sentences.
  let at: [number, number] = [Math.max(0, CANDIDATES.findIndex((c) => c.id === VOICE)), 0];
  const focus = () => grid[at[0]]?.[at[1]]?.focus();
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !grid.length) return;
    const found = grid.flatMap((row, r) => row.map((b, c) => [b, r, c] as const)).find(([b]) => b === document.activeElement);
    if (found) at = [found[1], found[2]];
    if (e.key === 'ArrowDown') at = [(at[0] + 1) % grid.length, at[1]];
    else if (e.key === 'ArrowUp') at = [(at[0] + grid.length - 1) % grid.length, at[1]];
    else if (e.key === 'ArrowRight') at = [at[0], (at[1] + 1) % grid[at[0]].length];
    else if (e.key === 'ArrowLeft') at = [at[0], (at[1] + grid[at[0]].length - 1) % grid[at[0]].length];
    else if (e.key === 'a' || e.key === 'A') {
      play(grid[at[0]][0], grid[at[0]].slice(1));
      e.preventDefault();
      return;
    } else if (e.key === 'Escape') {
      stop();
      return;
    } else return;
    e.preventDefault();
    focus();
  };
  window.addEventListener('keydown', onKey);

  return () => {
    stop();
    window.removeEventListener('keydown', onKey);
    root.remove();
  };
}
