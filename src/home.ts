import type { Topic } from './engine/types';
import { h } from './engine/util';

/**
 * Placeholder home page: a plain list of topics. The bible wants the real one to grow
 * out of the first topic's visual language, so nothing is designed here yet.
 */
export function renderHome(host: HTMLElement, topics: Topic[]): () => void {
  const root = h('main', 'home', host);
  h('h1', '', root, 'explainers');
  h('p', 'home-note', root, 'Working name. Animatic build: rough visuals, real words and pacing.');
  const list = h('ul', 'home-topics', root);
  for (const t of topics) {
    if (t.content.hidden) continue;
    const li = h('li', '', list);
    const a = h('a', 'home-topic', li);
    a.href = `#/${t.content.slug}`;
    h('strong', '', a, t.content.title);
    h('span', '', a, t.content.question);
  }
  return () => root.remove();
}
