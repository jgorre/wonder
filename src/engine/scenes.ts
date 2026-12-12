import type { Scene, TopicContent } from './types';
import { h, mdLite } from './util';

/**
 * Shown for any shot that has no scene yet: a card with the script's Screen line.
 * It keeps a new topic clickable end to end from the first day.
 */
export const fallbackScene: Scene = ({ overlay, shot, tl }) => {
  const card = h('div', 'fallback-card', overlay);
  h('div', 'fallback-id', card, `${shot.id} · scene not built yet`);
  h('div', 'fallback-screen', card, shot.screen);
  tl.from(card, { autoAlpha: 0, y: 12, duration: 0.5 });
};

/**
 * The ending card every topic shares: a heading, the curated sources, the last-checked date.
 * The bible says our job ends here: the sources are not ours.
 */
export const sourcesScene =
  (topic: TopicContent): Scene =>
  ({ overlay, shot, tl }) => {
    const card = h('div', 'sources', overlay);
    h('h2', 'sources-heading', card, shot.heading ?? '');
    const list = h('ul', 'sources-list', card);
    const items = (shot.sources ?? []).map((md) => {
      const li = h('li', 'source', list);
      // The script writes "<emoji> **Title** (https://link). Why it is worth your time."
      const m = md.match(/^(\S+)\s+\*\*(.+?)\*\* \((https:\/\/[^\s)]+)\)\. (.*)$/);
      const body = h('span', 'source-body', null);
      if (m) {
        h('span', 'source-icon', li, m[1]);
        const link = h('a', 'source-link', body);
        link.href = m[3];
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.innerHTML = mdLite(m[2]);
        h('span', 'source-why', body).innerHTML = '. ' + mdLite(m[4]);
      } else {
        // A line in an older shape still shows, just without a link.
        const plain = md.match(/^(\S+)\s+(.*)$/);
        h('span', 'source-icon', li, plain ? plain[1] : '');
        body.innerHTML = mdLite(plain ? plain[2] : md);
      }
      li.appendChild(body);
      return li;
    });
    const checked = h('p', 'last-checked', card, topic.lastChecked);
    tl.from(card.querySelector('h2'), { autoAlpha: 0, y: 10, duration: 0.5 });
    tl.from(items, { autoAlpha: 0, y: 14, duration: 0.5, stagger: 0.9 }, 0.4);
    tl.from(checked, { autoAlpha: 0, duration: 0.5 }, '>0.2');
  };
