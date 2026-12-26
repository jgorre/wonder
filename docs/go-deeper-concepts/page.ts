/**
 * Go deeper concepts: three layouts for the bank film's Go deeper page, as stills.
 * A throwaway test page (like docs/site-concepts-5/live), not the page itself: nothing here is
 * wired to the player, nothing moves, and the links go nowhere.
 *
 *   ?layout=a            one page: everything at once
 *   ?layout=b&rung=1..5  one rung a shot: five silent shots after the film
 *   ?layout=c            the path through the web: the rungs are places on one thread
 */
import '@fontsource-variable/newsreader';
import '@fontsource-variable/instrument-sans';
import './page.css';
import { CHECKED, PATH, PICKS, type Job, type Pick } from './copy';

const q = new URLSearchParams(location.search);
const layout = (q.get('layout') ?? 'a').toLowerCase();
const rung = Math.max(1, Math.min(5, Number(q.get('rung') ?? 1)));
const stage = document.getElementById('stage')!;

// ------------------------------------------------------------------ pieces

const OUT = '<svg class="out" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 8.5 L8.5 1.5 M3 1.5 H8.5 V7"/></svg>';
const DEFS =
  '<defs><radialGradient id="mote"><stop offset="0" stop-color="#fff"/><stop offset="0.1" stop-color="#CBFCE4"/>' +
  '<stop offset="0.26" stop-color="#7DF2BF" stop-opacity="0.55"/><stop offset="0.55" stop-color="#1FBF83" stop-opacity="0.16"/>' +
  '<stop offset="1" stop-color="#1FBF83" stop-opacity="0"/></radialGradient></defs>';
/** A thread of light: a soft glow, a wide faint body and a fine bright line. */
const thread = (d: string, cls = '') => `<g class="${cls}"><path class="th-glow" d="${d}"/><path class="th-wide" d="${d}"/><path class="th-line" d="${d}"/></g>`;
/** A point of light. */
const mote = (x: number, y: number, r = 7, k = 1) => `<circle cx="${x}" cy="${y}" r="${r * 2.8}" fill="url(#mote)" opacity="${k}"/>`;
const art = (inner: string) => `<svg class="art" viewBox="0 0 1600 900" aria-hidden="true">${DEFS}${inner}</svg>`;

const title = (text: string, url: string) => `<a class="t" href="${url}"><span class="u">${text}</span>${OUT}</a>`;
const meta = (p: Pick) => `<div class="meta"><span>${p.time}</span><span>${p.price}</span></div>`;
const pick = (p: Pick, cls = '', style = '') =>
  `<article class="pick ${cls}" style="${style}"><div class="cap">${p.rung}</div><div class="head">${title(p.title, p.url)}` +
  `<div class="by">${p.by} · ${p.kind.toLowerCase()}</div></div><p class="why">${p.why}</p>${meta(p)}</article>`;
const job = (j: Job) =>
  `<article class="job"><div class="head">${title(j.title, j.url)}<p class="role">${j.role}</p></div>` +
  `<div class="cap s">The day</div><p>${j.day}</p><div class="cap s">Honest note</div><p>${j.honest}</p></article>`;

/** The film's controls, as they stand under shot 5.6. */
const SHOTS = [7, 7, 4, 6, 6];
const NAV = (d: string) => `<svg viewBox="0 0 9 14"><path d="${d}"/></svg>`;
const chrome = () =>
  `<div class="chrome"><span class="nav">${NAV('M7 1 L1.5 7 L7 13')}</span><div class="chrome-mid">` +
  '<div class="chrome-labels"><b>How does a bank work?</b><span class="chap">Chapter 5 · Promises behind promises</span><span class="grow"></span>' +
  '<span>Sound on</span><span class="off">Captions on</span><span>5.6</span></div>' +
  `<div class="bar">${SHOTS.map((n, c) => `<span style="flex:${n}">${Array.from({ length: n }, (_, i) => `<i class="${c === 4 && i === n - 1 ? 'now' : ''}"></i>`).join('')}</span>`).join('')}</div>` +
  `</div><span class="nav off">${NAV('M2 1 L7.5 7 L2 13')}</span></div>`;
const wayOut = () =>
  '<div class="way-out"><svg viewBox="0 0 64 37" aria-hidden="true"><rect class="lit" x="1" y="1" width="40" height="22.5" rx="2.5"/>' +
  [[44, 1], [44, 13], [1, 26], [22.5, 26], [44, 26]].map(([x, y]) => `<rect x="${x}" y="${y}" width="19" height="10" rx="2"/>`).join('') +
  '</svg><span>More questions</span></div>';
const onward = () =>
  '<div class="onward"><svg class="light" viewBox="0 0 100 190"><path d="M5 5 L95 95 L5 185"/></svg><svg class="ln" viewBox="0 0 100 190"><path d="M5 5 L95 95 L5 185"/></svg></div>';
/** The backdrop, showing the film's frame from (x, y) at k times its size. */
const backdrop = (x: number, y: number, k: number, more = '') => {
  const at = `background-size:${1600 * k}px auto; background-position:${-x * k}px ${-y * k}px`;
  return `<div class="bg" style="${at}"></div>${more.replace('<div ', `<div style="${at}" `)}<div class="veil"></div>`;
};

// ------------------------------------------------------------------ A: one page

function pageA() {
  const X = 96;
  const STEP = 319 + 44;
  const R1 = 134;
  const R2 = 452;
  const rails =
    thread(`M${X} ${R1} H1504`, 'quiet') +
    PICKS.map((_, i) => mote(X + i * STEP + 3, R1, 5)).join('') +
    thread(`M${X} ${R2} H1504`) +
    mote(X + 4, R2, 9) +
    PATH.jobs.map((_, i) => mote(X + (i + 1) * STEP + 3, R2, 5)).join('');
  return (
    backdrop(703, 36, 1.95) +
    art(rails) +
    '<h1 class="gd">Go deeper</h1>' +
    `<div class="checked">${CHECKED}</div>` +
    `<section class="picks">${PICKS.map((p) => pick(p)).join('')}</section>` +
    `<section class="path"><div><h2>${PATH.rung}</h2><div class="fields"><div class="cap s">Fields of study</div>` +
    `<ul>${PATH.fields.map((f) => `<li>${f}</li>`).join('')}</ul><p class="also">${PATH.also}</p></div></div>` +
    PATH.jobs.map(job).join('') +
    '</section>' +
    wayOut() +
    chrome()
  );
}

// ------------------------------------------------------------------ B: one rung a shot

function pageB(n: number) {
  const names = [...PICKS.map((p) => p.rung), PATH.rung];
  const LX = 104;
  const LY = 322;
  const ladder =
    thread(`M${LX} ${LY} V${LY + 64 * 4}`, 'quiet') +
    names.map((_, i) => (i === n - 1 ? mote(LX, LY + 64 * i, 9) : mote(LX, LY + 64 * i, 4, 0.75))).join('');
  const nav = `<div class="ladder">${names.map((s, i) => `<div class="${i === n - 1 ? 'on' : ''}">${s}</div>`).join('')}</div>`;
  let body: string;
  if (n <= 4) {
    const p = PICKS[n - 1];
    body =
      `<section class="shot"><div class="cap">${p.rung}</div>${title(p.title, p.url)}<div class="by">${p.by} · ${p.kind.toLowerCase()}</div>` +
      `<p class="why">${p.why}</p>` +
      `<div class="facts"><div><div class="cap s">Time</div><p>${p.time}</p></div><div><div class="cap s">Price</div><p>${p.price}</p></div></div>` +
      `<a class="go" href="${p.url}">${p.verb} <em>at ${p.host}</em>${OUT}</a></section>` +
      onward();
  } else {
    body =
      `<section class="path"><h2>${PATH.rung}</h2>` +
      `<div class="fields"><span class="cap s">Fields of study</span>${PATH.fields.map((f) => `<span>${f}</span>`).join('<i></i>')}</div>` +
      `<p class="also">${PATH.also}</p><div class="jobs">${PATH.jobs.map(job).join('')}</div></section>` +
      wayOut();
  }
  // each rung, the camera is a little further into the web
  const [x, y, k] = [[687, 26, 1.8], [700, 66, 1.9], [735, 95, 2], [752, 122, 2.1], [770, 150, 2.2]][n - 1];
  return backdrop(x, y, k) + art(ladder) + '<h1 class="gd">Go deeper</h1>' + nav + body + chrome();
}

// ------------------------------------------------------------------ C: the path through the web

function pageC() {
  const Y = 450;
  const STOPS = [280, 464, 648, 832];
  const FORK = 1085;
  const END = 1176;
  const ENDS = [226, 450, 674];
  // the thread leaves the phone, runs through four lights, and opens into three
  const trunk = `M190 ${Y} C 220 ${Y - 4}, 250 ${Y + 4}, ${STOPS[0]} ${Y} S 400 ${Y - 5}, ${STOPS[1]} ${Y} S 580 ${Y + 5}, ${STOPS[2]} ${Y} S 770 ${Y - 4}, ${STOPS[3]} ${Y} S 1010 ${Y + 3}, ${FORK} ${Y}`;
  const branch = (y: number) => `M${FORK} ${Y} C ${FORK + 62} ${Y}, ${END - 70} ${y}, ${END} ${y}`;
  const lines = thread(trunk) + ENDS.map((y) => thread(branch(y))).join('') + STOPS.map((x) => mote(x, Y, 7)).join('') + mote(FORK, Y, 10) + ENDS.map((y) => mote(END, y, 6)).join('');
  const picks = PICKS.map((p, i) => (i % 2 === 0 ? pick(p, 'up', `left:${STOPS[i] - 6}px; top:${Y - 30 - 240}px`) : pick(p, '', `left:${STOPS[i] - 6}px; top:${Y + 32}px`))).join('');
  const jobs = PATH.jobs
    .map((j, i) => `<article class="job" style="top:${ENDS[i] - 17}px">${title(j.title, j.url)}<p>${j.day}</p><p class="honest">${j.honest}</p></article>`)
    .join('');
  return (
    backdrop(540, 0, 1.5, '<div class="bg you"></div>') +
    art(lines) +
    '<h1 class="gd">Go deeper</h1>' +
    `<div class="checked">${CHECKED}</div>` +
    picks +
    `<section class="path"><h2>${PATH.rung}</h2><p class="study"><b>Study</b> ${PATH.fields.join(', ').toLowerCase().replace(/, ([^,]*)$/, ' or $1')}.</p></section>` +
    jobs +
    wayOut() +
    chrome()
  );
}

// ------------------------------------------------------------------ show it

stage.className = layout === 'b' ? `B r${rung}` : layout.toUpperCase();
stage.innerHTML = layout === 'b' ? pageB(rung) : layout === 'c' ? pageC() : pageA();
const fit = () => {
  const s = Math.min(innerWidth / 1600, innerHeight / 900);
  stage.style.transform = `translate(${(innerWidth - 1600 * s) / 2}px, ${(innerHeight - 900 * s) / 2}px) scale(${s})`;
};
fit();
addEventListener('resize', fit);
