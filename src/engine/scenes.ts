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
    // (an ending card that is narrated has its words beneath it: the cards make room for them)
    const card = h('div', 'sources' + (shot.words ? ' has-words' : ''), overlay);
    h('h2', 'sources-heading', card, shot.heading ?? '');
    const list = h('ul', 'sources-list', card);
    const items = (shot.sources ?? []).map((md) => {
      const li = h('li', 'source', list);
      // The script writes "<emoji> **Title** (https://link). Why it is worth your time."
      const m = md.match(/^(\S+)\s+\*\*(.+?)\*\* \((https:\/\/[^\s)]+)\)\. (.*)$/);
      // ...or "Kind: Title. Why it is worth your time. https://link"
      const k = m ? null : md.match(/^([A-Z][a-z]+(?: [a-z]+)?): (.+?[.?!]"?) (.+) (https:\/\/\S+)$/);
      const body = h('span', 'source-body', null);
      if (k) {
        li.classList.add('source-kinded');
        h('span', 'source-kind', li, k[1]);
        const link = h('a', 'source-link', body);
        link.href = k[4];
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        // (the title's closing full stop stays outside the link)
        link.innerHTML = mdLite(k[2].replace(/\.$/, ''));
        h('span', 'source-why', body).innerHTML = (k[2].endsWith('.') ? '. ' : ' ') + mdLite(k[3]);
      } else if (m) {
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
    // (a topic whose labels are in the picture writes its last-checked date as this shot's label)
    const checked = h('p', 'last-checked', card, topic.lastChecked || (topic.labels === 'picture' ? (shot.label ?? '') : ''));
    tl.from(card.querySelector('h2'), { autoAlpha: 0, y: 10, duration: 0.5 });
    tl.from(items, { autoAlpha: 0, y: 14, duration: 0.5, stagger: 0.9 }, 0.4);
    tl.from(checked, { autoAlpha: 0, duration: 0.5 }, '>0.2');
  };
