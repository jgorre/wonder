import { rgba } from '../../../src/engine/draw';
import type { Scene } from '../../../src/engine/types';
import { h } from '../../../src/engine/util';
import { content } from '../content';
import { account, C, clamp, fade, lerp, lit, mote, motes, soft, thread, rise, type Path } from '../light';
import { HUB, promises, web } from './ch5';
// (the page's words: the approved file itself, read as it stands)
import words from '../go-deeper-page.md?raw';
import '../deeper.css';

/**
 * 5.6, Go deeper (BIBLE, "The ending and Go deeper"): the film's last picture, the web of
 * promises, keeps playing, turned down, and one lit thread leaves you in the middle of it. It
 * runs through four lights (Start here, Go further, Try it, Join in) and opens into three, which
 * end at three jobs (Careers). No narration.
 *
 * The picture is the film's own (canvas, light.ts); the words are HTML over it, so that every
 * title is a real link. On a small screen the same words are a plain list to scroll (deeper.css).
 */

// ---------------------------------------------------------------- the words (go-deeper-page.md)

interface Pick {
  rung: string;
  title: string;
  by: string;
  why: string;
  time: string;
  price: string;
  link: string;
}
interface Job {
  title: string;
  day: string;
  road: string;
  link: string;
}
interface Page {
  heading: string;
  lead: string;
  picks: Pick[];
  careers: { rung: string; lead: string; jobs: Job[] };
}

type Fields = Record<string, string>;
/** Reads the page's words: `Label: text` lines, under `## a rung` and `### a job` headings. */
function read(md: string): Page {
  const top: Fields = {};
  const rungs: { name: string; fields: Fields; jobs: { name: string; fields: Fields }[] }[] = [];
  let cur: Fields | null = top;
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    const rung = line.match(/^## (.+)$/);
    const job = line.match(/^### (.+)$/);
    const field = line.match(/^([A-Z][a-z]+): (.+)$/);
    if (rung) {
      rungs.push({ name: rung[1], fields: {}, jobs: [] });
      cur = rungs[rungs.length - 1].fields;
    } else if (job && rungs.length) {
      const jobs = rungs[rungs.length - 1].jobs;
      jobs.push({ name: job[1], fields: {} });
      cur = jobs[jobs.length - 1].fields;
    } else if (field && cur) cur[field[1]] = field[2];
  }
  const need = (f: Fields, key: string, where: string) => {
    if (!f[key]) throw new Error(`go-deeper-page.md: "${where}" has no "${key}:" line`);
    return f[key];
  };
  const last = rungs[rungs.length - 1];
  if (!last || !last.jobs.length) throw new Error('go-deeper-page.md: the last rung must be the one with the jobs (### headings)');
  return {
    heading: need(top, 'Heading', 'the top'),
    lead: need(top, 'Lead', 'the top'),
    picks: rungs.slice(0, -1).map((r) => ({
      rung: r.name,
      title: need(r.fields, 'Title', r.name),
      by: need(r.fields, 'By', r.name),
      why: need(r.fields, 'Why', r.name),
      time: need(r.fields, 'Time', r.name),
      price: need(r.fields, 'Price', r.name),
      link: need(r.fields, 'Link', r.name),
    })),
    careers: {
      rung: last.name,
      lead: need(last.fields, 'Lead', last.name),
      jobs: last.jobs.map((j) => ({ title: j.name, day: need(j.fields, 'Day', j.name), road: need(j.fields, 'Road', j.name), link: need(j.fields, 'Link', j.name) })),
    },
  };
}

const PAGE = read(words);

// ---------------------------------------------------------------- where things are

/** You, once the picture has settled: the small lit phone the thread leaves from. */
const YOU: [number, number] = [150, 450];
/** How much nearer the web is than in 5.5. */
const NEAR = 1.5;
const Y = YOU[1];
const START = YOU[0] + 40;
/** The four lights on the thread. */
const STOPS = [280, 464, 648, 832];
const STEP = STOPS[1] - STOPS[0];
/** Where it opens into three, and where those end. */
const FORK = 1085;
const END = 1176;
const ENDS = [226, 450, 674];
const COLUMN = END + 26;

/** The thread from you to where it opens: almost straight, and level at each light. */
const trunk: Path = (u) => {
  const x = lerp(START, FORK, u);
  return [x, Y + 4 * Math.sin((Math.PI * (x - STOPS[0])) / STEP) * clamp((x - START) / 90) * clamp((FORK - x) / 200)];
};
/** One of the three it opens into: level as it leaves, level as it arrives. */
const branch = (y: number): Path => (u) => {
  const v = 1 - u;
  const [b0, b1, b2, b3] = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
  return [b0 * FORK + b1 * (FORK + 62) + b2 * (END - 70) + b3 * END, b0 * Y + b1 * Y + b2 * y + b3 * y];
};

// ---------------------------------------------------------------- when things happen

/** The picture settles: the web comes nearer and you move to the left. */
const SETTLE = 3.6;
/** The web turns down, sooner than that, so that the first words come up over a calm picture. */
const DIM = 2.2;
const HEAD_AT = 1.7;
/** The thread sets off, and how long it takes to reach the place where it opens. */
const GROW_AT = 2.6;
const GROW = 3.6;
const FORK_AT = GROW_AT + GROW;
const SECONDS = FORK_AT + 2.8;
const grown = (t: number) => soft(clamp((t - GROW_AT) / GROW));
/** The moment the thread reaches x. */
function reaches(x: number): number {
  const u = (x - START) / (FORK - START);
  let [a, b] = [GROW_AT, FORK_AT];
  for (let n = 0; n < 24; n++) {
    const m = (a + b) / 2;
    if (grown(m) < u) a = m;
    else b = m;
  }
  return b;
}
const STOP_AT = STOPS.map(reaches);

// ---------------------------------------------------------------- the words, over the picture

const OUT = '<svg class="gd-out" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 8.5 L8.5 1.5 M3 1.5 H8.5 V7"/></svg>';
/** A title that is a link out. Its last word and the arrow stay together on one line. */
function title(parent: Element, text: string, url: string) {
  const a = h('a', 'gd-t', parent);
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  const cut = text.lastIndexOf(' ') + 1;
  if (cut) h('span', 'gd-u', a, text.slice(0, cut));
  const end = h('span', 'gd-end', a);
  h('span', 'gd-u', end, text.slice(cut));
  end.insertAdjacentHTML('beforeend', OUT);
}

export const deeper: Scene = (ctx) => {
  const root = h('div', 'bank-deeper', ctx.overlay);
  const show = (el: Element, at: number) => ctx.tl.fromTo(el, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power2.out' }, at);

  const head = h('header', 'gd-head', root);
  h('h2', 'gd-title', head, PAGE.heading);
  h('p', 'gd-lead', head, PAGE.lead);
  h('p', 'gd-checked', head, content.lastChecked);
  show(head, HEAD_AT);

  PAGE.picks.forEach((p, i) => {
    // (they take turns above and below the thread)
    const el = h('article', i % 2 ? 'gd-pick' : 'gd-pick up', root);
    el.style.setProperty('--x', `${STOPS[i] - 6}px`);
    h('h3', 'gd-rung', el, p.rung);
    title(el, p.title, p.link);
    h('div', 'gd-by', el, p.by);
    h('p', 'gd-why', el, p.why);
    const meta = h('ul', 'gd-meta', el);
    h('li', '', meta, p.time);
    h('li', '', meta, p.price);
    show(el, STOP_AT[i] - 0.15);
  });

  const careers = h('section', 'gd-careers', root);
  careers.style.setProperty('--x', `${COLUMN}px`);
  h('h3', '', careers, PAGE.careers.rung);
  h('p', '', careers, PAGE.careers.lead);
  show(careers, FORK_AT - 0.2);
  PAGE.careers.jobs.forEach((j, i) => {
    const el = h('article', 'gd-job', root);
    el.style.setProperty('--x', `${COLUMN}px`);
    el.style.setProperty('--y', `${ENDS[i] - 17}px`);
    title(el, j.title, j.link);
    h('p', '', el, j.day);
    h('p', 'gd-road', el, j.road);
    show(el, FORK_AT + 0.75 + 0.3 * i);
  });

  // A small screen (a phone, a narrow window) cannot show the picture's words at a size anyone
  // can read: there they are a plain list to scroll, at the screen's own size.
  const fit = () => {
    const player = root.closest<HTMLElement>('.player');
    if (!player) return;
    const s = Number(player.style.getPropertyValue('--s')) || 1;
    root.classList.toggle('list', player.classList.contains('portrait') || s < 0.7);
  };
  fit();
  requestAnimationFrame(fit);
  window.addEventListener('resize', fit);
  ctx.onCleanup(() => window.removeEventListener('resize', fit));

  picture(ctx);
};

// ---------------------------------------------------------------- the picture

const picture = lit(
  (c, t) => {
    const settle = soft(clamp(t / SETTLE));
    const hub: [number, number] = [lerp(HUB[0], YOU[0], settle), lerp(HUB[1], YOU[1], settle)];
    const near = lerp(1, NEAR, settle);
    const at = (i: number): [number, number] => [hub[0] + (web.nodes[i][0] - HUB[0]) * near, hub[1] + (web.nodes[i][1] - HUB[1]) * near];
    // (as 5.5 leaves it, the web thins out above the words; here it has the whole picture, down to the controls)
    const clear = (y: number) => lerp(clamp((626 - y) / 70) * clamp((y + 30) / 60), clamp((884 - y) / 90), settle);
    // the web of promises goes on, turned down: it is where you are now, not what you are reading
    promises(c, t + 40, at, () => 1, clear, lerp(1, 0.27, soft(clamp(t / DIM))));
    // a little dark behind the jobs, where the words are closest together
    fade(c, settle, () => {
      const dark = c.createLinearGradient(940, 0, 1600, 0);
      dark.addColorStop(0, rgba(C.night, 0));
      dark.addColorStop(0.45, rgba(C.night, 0.5));
      dark.addColorStop(1, rgba(C.night, 0.6));
      c.fillStyle = dark;
      c.fillRect(940, 0, 660, 900);
    });
    // the way on: one thread from you, through four lights, opening into three
    const to = grown(t);
    thread(c, trunk, t, { to, beads: 2, flow: 0.05, bead: 0.8 });
    ENDS.forEach((y, i) => thread(c, branch(y), t + i * 3, { to: rise(t, FORK_AT + 0.12 * i, 1.2), beads: 1, flow: 0.07, fine: 0.9, bead: 0.8 }));
    motes(c);
    STOPS.forEach((x, i) => mote(c, x, Y, 20, rise(t, STOP_AT[i] - 0.1, 0.8)));
    mote(c, FORK, Y, 28, rise(t, FORK_AT - 0.15, 0.8));
    ENDS.forEach((y, i) => mote(c, END, y, 17, rise(t, FORK_AT + 0.9 + 0.12 * i, 0.8)));
    c.restore();
    // you
    account(c, hub[0], hub[1], 2.2 * near, 1);
  },
  { seconds: SECONDS },
);
