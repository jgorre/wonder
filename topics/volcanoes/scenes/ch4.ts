/**
 * Chapter 4: The cap comes off. Runny magma and sticky magma (4.1); the mountain as a cap, and
 * the cap gone (4.2); magma torn into glass (4.3); the blast and the nine hours (4.4); afterwards
 * (4.5). Then the answer in one picture (4.6), the Earth at night (4.7), Pinatubo and the one
 * who watches (4.8), and four ways on (4.9).
 */
import { clamp, ease, layer, lerp, mixHex, offscreen, prng, rgba, seg, type Ctx } from '../../../src/engine/draw';
import type { Frame } from '../../../src/engine/canvas';
import type { Scene } from '../../../src/engine/types';
import { bubble } from '../art/bottle';
import { MAGMA, mountain, project, type Camera } from '../art/mountain';
import { runny, sticky, type Pool } from '../art/pools';
import { tear } from '../art/shards';
import { ERUPTING, PINATUBO, globe, lamp, type Globe } from '../art/globe';
import { watch } from '../art/watch';
import { content } from '../content';
import { h } from '../../../src/engine/util';
import { blowdown } from '../art/blowdown';
import { cloud, thrown } from '../art/cloud';
import { column } from '../art/column';
import { COAST, onSlice, skyline, slice } from '../art/slice';
import { ridge } from '../art/trees';
import { ASH, C, DAY, MORNING, drift, finish, label, light, scrim, sky } from '../look';
import { SIDE } from './ch1';
import { clock, say } from './timing';

function room(c: Ctx) {
  c.fillStyle = C.night;
  c.fillRect(0, 0, 1600, 900);
}

// ------------------------------------------------------------------ 4.1: runny, and sticky

const T41 = clock('4.1', 0.8, [0.4, 0.7], 3.0);
const LEFT: Pool = { x: 150, y: 110, w: 580, h: 400, air: 76 };
const RIGHT: Pool = { x: 870, y: 110, w: 580, h: 400, air: 76 };

function paint41(c: Ctx, f: Frame) {
  const t = f.t;
  room(c);
  const a = seg(t, 0.1, 1.3, ease.out);
  const b = seg(t, T41.at(2, -0.25), T41.at(2, 0.2), ease.out);
  runny(c, LEFT, f.film, a);
  sticky(c, RIGHT, f.film, b);
  label(c, 'Hawaii', LEFT.x + LEFT.w / 2, 566, 30, C.ink, a * 0.92);
  label(c, 'St. Helens', RIGHT.x + RIGHT.w / 2, 566, 30, C.ink, b * 0.92);
  scrim(c, 610, 0.8);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 4.2: the mountain is the cap

const T42 = clock('4.2', 0.8, [0.5, 0.7, 0.75], 3.2);
const SNOWY = { light: MORNING, snowline: 0.62 };
const GO = T42.at(2, 0.1);
/** The three blocks of the side, `s` seconds after the first lets go (as in 1.3, a little quicker). */
function blocks(s: number): [number, number, number] {
  const run = (u: number) => (u <= 0 ? 0 : u < 2.0 ? 0.62 * u * u : 2.48 + 4.6 * (1 - Math.exp(-(u - 2.0) / 1.7)));
  return [run(s), run(s - 0.55) * 0.95, run(s - 1.1) * 0.9];
}

/** The gas in the magma under the mountain: held small; and, let go, swelling. `bare` is how far the magma has been uncovered. */
function held(c: Ctx, cam: Camera, life: number, swell: number, bare: number, a: number) {
  const m = project(cam, MAGMA.body);
  const R = m.s * MAGMA.body[2] * (1 + 0.5 * swell);
  if (bare > 0.003) {
    // the magma itself, with nothing over it now: not a ball, a froth with lobes
    for (let i = 0; i < 7; i++) {
      const ang = i * 0.9 + 0.4, d = i ? 0.42 : 0;
      const x = m.x + Math.cos(ang) * d * R * 1.1 + (i ? 0.12 * R : 0), y = m.y + Math.sin(ang) * d * R * 0.8;
      const rad = R * (i ? 0.78 + 0.1 * Math.sin(i * 2.3) : 1.05);
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, rgba(swell > 0.5 ? '#ffd596' : '#ffb04a', 0.9 * bare));
      g.addColorStop(0.5, rgba(C.fire, 0.8 * bare));
      g.addColorStop(0.8, rgba(C.ember, 0.42 * bare));
      g.addColorStop(1, rgba(C.ember, 0));
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, rad, 0, Math.PI * 2);
      c.fill();
    }
  }
  const r = prng(44);
  c.save();
  for (let i = 0; i < 150; i++) {
    const ang = r() * 6.28, d = Math.sqrt(r()) * 0.8, big = 0.6 + r();
    const x = m.x + Math.cos(ang) * d * R * 1.05 + Math.sin(life * 0.6 + i) * 0.6;
    const y = m.y + Math.sin(ang) * d * R * 0.82;
    bubble(c, x, y, (1.7 + 5.2 * swell * (0.5 + r())) * big, a * 0.85, 'rgba(255,246,224,0.95)', 'rgba(255,236,200,0.4)');
  }
  c.restore();
}

function paint42(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T42.at;
  const s = t - GO;
  // (it is seen from a little nearer as the side goes: all there is to look at is the magma)
  const cam: Camera = { ...SIDE, fov: SIDE.fov * lerp(1, 0.86, seg(t, at(1, 0), at(3, 1) + 2, ease.io)) };
  // the rock over the magma goes with the second block; from then on there is nothing to hold the gas in
  const bare = seg(s, 1.5, 2.6, ease.sine);
  const off = seg(s, 1.9, 5.2, ease.io);
  sky(c, DAY);
  mountain(c, {
    cam, ...SNOWY, bulge: 1, cut: 0, dirt: 0.25, slide: s > 0 ? blocks(s) : 0,
    magma: { full: 1, flow: f.film * 0.05, glow: 1 + 0.05 * drift(f.film * 2) + 0.9 * off }, res: 1.25,
  });
  const m = project(cam, MAGMA.body);
  light(c, m.x, m.y, m.s * 1.5, C.fire, 0.16 + 0.3 * off);
  held(c, cam, f.film, off, bare, seg(t, at(0, 0.3), at(0, 0.9)));
  light(c, m.x, m.y - m.s * 0.1, m.s * (0.5 + 1.4 * off), C.hot, 0.55 * off);
  scrim(c, 500);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 4.3: torn to pieces

const T43 = clock('4.3', 0.9, [0.7], 3.4);
const SNAP = T43.at(0, 0.6);

function paint43(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T43.at;
  c.save();
  const k = lerp(1.06, 1, seg(t, 0, T43.seconds, ease.sine));
  c.translate(800, 400);
  c.scale(k, k);
  c.translate(-800, -400);
  tear(c, {
    swell: seg(t, 0.2, SNAP, ease.in),
    since: t - SNAP,
    cool: seg(t, SNAP + 0.5, at(1, 0.3), ease.sine),
    glint: seg(t, at(1, 0.55), at(1, 0.9)),
    life: f.film,
  });
  c.restore();
  scrim(c, 600, 0.84);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 4.4: sideways; then up, for nine hours

const T44 = clock('4.4', 0.8, [0.7], 4.4);
/** Late in the afternoon, under ash. */
const LATE = ['#0a1226', '#27364f', '#5c6a82', '#a3a4aa'];
/** The mountain's foot in the far view, and how tall the mountain stands there. */
const FOOT: [number, number] = [520, 566];
const TALL = 70;
/** How much nearer the shot begins. */
const NEAR = 4.2;
const FIRS = { key: 'v44', line: (x: number) => 640 + Math.sin(x * 0.0026 + 2) * 20 + Math.sin(x * 0.01) * 5, size: 70, gap: 9, color: '#0c1a2c', seed: 12, over: 60 };
const DUSTY = { name: 'blast', lit: '#cfc9c4', mid: '#77737c', dark: '#2b2a36', sun: [-0.7, -0.55] as [number, number] };

/** The blast: a cloud that hugs the ground and runs out to the north (towards us, and to the right), far faster than it rises. */
function sideways(c: Ctx, s: number) {
  if (s <= 0) return;
  cloud(c, DUSTY, (add) => {
    const r = prng(51);
    for (let i = 0; i < 420; i++) {
      const born = r() * r() * 3.0, far = Math.sqrt(r()), fan = r() * 2 - 1, up = r() * r(), kind = Math.floor(r() * 9), big = r();
      const age = s - born;
      if (age <= 0) continue;
      // out across the plain in a fan; what is nearer us is lower in the picture, and bigger
      const run = thrown(age, far, 2.4);
      const x = FOOT[0] + 14 + run * (300 + 120 * fan);
      const near = run * (0.5 - 0.5 * fan);
      // (it billows highest at its front, the way these clouds do)
      const y = FOOT[1] - 3 + near * 34 - thrown(age, 2 + 30 * up * up, 4) * (0.35 + 1.5 * run * run) * (1 + near);
      const size = (2.5 + thrown(age, 3 + 15 * big * big, 2.5)) * (0.6 + 0.8 * run) * (1 + 0.9 * near) + age * 0.45;
      // it thins to a haze over the ground, and stays
      add({ x, y, r: size, a: clamp(age / 0.4) * (1 - 0.72 * clamp((age - 3) / 5)) * 0.8, kind, z: near * 4 + up });
    }
  });
}

function paint44(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T44.at;
  const day = seg(t, at(1, 0.5), T44.seconds, ease.sine);
  // from near enough to see the scar, back to where the whole column fits
  const back = seg(t, at(0, 0.8), at(1, 0.66), ease.io);
  const Z = lerp(NEAR, 1, back);
  const stops = DAY.map((d, i) => mixHex(d, LATE[i], day));
  sky(c, stops, FOOT[1] + 20);
  c.save();
  // (near, the mountain is in the middle of the picture; far, it stands to the left, with room for the wind)
  c.translate(lerp(760, FOOT[0], back), lerp(500, FOOT[1], back));
  c.scale(Z, Z);
  c.translate(-FOOT[0], -FOOT[1]);
  // the land: far hills, the plain of forest, and the mountain with its side gone
  skyline(c, FOOT[0], FOOT[1], TALL / 119, -900, true);
  const land = c.createLinearGradient(0, FOOT[1], 0, FOOT[1] + 200);
  land.addColorStop(0, '#2a4264');
  land.addColorStop(0.2, '#1a3048');
  land.addColorStop(1, '#0f2030');
  c.fillStyle = land;
  c.fillRect(-1400, FOOT[1], 4400, 900);
  const since = t - at(1, 0.0);
  // (we look from the north-east: the blast went north, to our right; the wind that day blew east-north-east, towards us and a little to our left)
  column(c, { vent: [FOOT[0] + 4, FOOT[1] - TALL * 0.5], since, height: 486, climb: 5.5, width: 7, spread: 0.085, rate: 30, small: 8, large: 60, umbrella: 230, wind: -46, linger: 4.4, tone: ASH, seed: 7 });
  sideways(c, t - at(0, 0.2));
  c.restore();
  // the day goes on under it
  if (day > 0) {
    c.fillStyle = rgba('#141826', 0.3 * day);
    c.fillRect(0, 0, 1600, 900);
  }
  ridge(c, FIRS, 0, lerp(150, 0, back));
  scrim(c, 560);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 4.5: afterwards

const T45 = clock('4.5', 2.4, [], 3.6);

function paint45(c: Ctx, f: Frame) {
  c.save();
  const k = lerp(1, 1.05, seg(f.t, 0, T45.seconds + 6, ease.sine));
  c.translate(800, 380);
  c.scale(k, k);
  c.translate(-800, -380);
  blowdown(c, f.film);
  c.restore();
  scrim(c, 600, 0.8);
  finish(c, f.film, 0.2);
}

// ------------------------------------------------------------------ 4.6: the answer, in one picture

const T46 = clock('4.6', 1.4, [0.5, 0.45, 0.45], 3.4);
const WHOLE = { at: [44, 62] as [number, number], k: 3.9 };
const CREEP = 4.2;

function paint46(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T46.at;
  const o = { ...WHOLE, k: WHOLE.k * lerp(0.97, 1, seg(t, 0, T46.seconds, ease.sine)) };
  const y = 450 + (-0.8 - o.at[1]) * o.k;
  room(c);
  sky(c, DAY, y + 10);
  const out = t - at(3, 0.55);
  const [mx, my] = onSlice(o, COAST.mountain, -0.8);
  const top = my - COAST.tall * o.k * 0.93;
  // out: the gas carries it up and away
  column(c, { vent: [mx + 1, top], since: out, height: 150, climb: 5, width: 2.5, spread: 0.09, rate: 12, small: 4, large: 30, umbrella: 60, wind: 70, tone: ASH, seed: 5 });
  slice(c, {
    ...o, slide: f.film * CREEP, t: f.film, water: 1,
    melt: seg(t, at(1, 0), at(1, 0.3), ease.sine),
    rise: seg(t, at(1, 0.25), at(1, 1) + 0.3, ease.sine),
    pool: seg(t, at(1, 0.7), at(2, 0.5), ease.sine),
    feed: seg(t, at(3, 0), at(3, 0.6), ease.sine),
  });
  // the gas in it: bubbles, where the magma waits and on its way up
  const gas = seg(t, at(2, 0), at(2, 0.7), ease.out);
  if (gas > 0) {
    const [sx, sy] = onSlice(o, COAST.mountain, COAST.store);
    const r = prng(71);
    const up = seg(t, at(3, 0), at(3, 0.6));
    for (let i = 0; i < 26; i++) {
      const ang = r() * 6.28, d = Math.sqrt(r()), ph = r();
      const rising = i < 9 ? ((f.film * 0.25 + ph) % 1) * up : 0;
      const x = sx + Math.cos(ang) * d * 22 * (1 - rising), yy = lerp(sy + Math.sin(ang) * d * 14, my - 4, rising);
      bubble(c, x, yy, (2 + 2.6 * r()) * (1 + rising), gas * 0.9 * (0.6 + 0.4 * Math.sin(f.film * 2 + i)), 'rgba(255,248,230,0.95)', 'rgba(255,238,204,0.5)');
    }
  }
  if (out > 0) light(c, mx, top, 46, C.fire, 0.5 * seg(out, 0, 1.2) * (0.85 + 0.15 * drift(f.film * 3)));
  scrim(c, 600, 0.8);
  // it comes up out of the dark, after a breath
  const dark = 1 - seg(t, 0.2, 1.6, ease.out);
  if (dark > 0.003) {
    c.fillStyle = rgba(C.night, dark);
    c.fillRect(0, 0, 1600, 900);
  }
  finish(c, f.film);
}

// ------------------------------------------------------------------ 4.7: the Earth at night

const T47 = clock('4.7', 1.0, [0.5, 0.6], 3.2);
const T48 = clock('4.8', 0.9, [0.6, 0.9], 4.0);
/** The globe turns a little all the while (the way the Earth does: the middle of the picture goes west). */
const LON0 = -152, LON1 = -166;
const earth = (lon: number, r = 300): Globe => ({ x: 800, y: 352, r, lon, lat: 8 });

function lamps(c: Ctx, g: Globe, t: number, life: number, dim = 1) {
  ERUPTING.forEach(([, lat, lon], i) => {
    // they come on one after another, in no order
    const order = ((i * 7) % ERUPTING.length) / ERUPTING.length;
    const on = seg(t, T47.at(0, 0.05 + 0.75 * order), T47.at(0, 0.05 + 0.75 * order) + 0.9, ease.out);
    lamp(c, g, lat, lon, on * dim * (0.85 + 0.15 * Math.sin(life * (0.7 + (i % 5) * 0.13) + i * 1.9)));
  });
}

function paint47(c: Ctx, f: Frame) {
  const t = f.t;
  const g = earth(lerp(LON0, LON1, seg(t, 0, T47.seconds, ease.sine)) - Math.min(f.life - t, 60) * 0.12);
  globe(c, g, f.film);
  lamps(c, g, t, f.film);
  scrim(c, 620, 0.8);
  const dark = 1 - seg(t, 0, 1.6, ease.out);
  if (dark > 0.003) {
    c.fillStyle = rgba('#03060e', dark);
    c.fillRect(0, 0, 1600, 900);
  }
  finish(c, f.film);
}

// ------------------------------------------------------------------ 4.8: Pinatubo; and someone watching

/** The globe turns to bring the Philippines round; then the picture changes to the mountain. */
const CHANGE = T48.at(1, -0.35);

function paint48(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T48.at;
  const there = seg(t, CHANGE, CHANGE + 1.8, ease.io);
  if (there < 1) {
    const turn = seg(t, 0.2, at(0, 0.5), ease.io);
    const g = earth(lerp(LON1, -222, turn), lerp(300, 330, turn));
    globe(c, g, f.film);
    lamps(c, g, 99, f.film, lerp(1, 0.6, turn));
    const on = seg(t, at(0, 0.46), at(0, 0.7), ease.out);
    const p = lamp(c, g, PINATUBO[0], PINATUBO[1], on * (1.6 + 0.5 * seg(t, at(0, 0.7), at(0, 1), ease.sine)));
    label(c, 'Pinatubo', p.x - 22, p.y + 7, 21, C.ink, on * 0.95, 'right');
  }
  layer(c, there, (g) => {
    g.save();
    // (slowly nearer the one who watches)
    const k = lerp(1, 1.07, seg(t, CHANGE, T48.seconds + 6, ease.sine));
    g.translate(980, 520);
    g.scale(k, k);
    g.translate(-980, -520);
    watch(g, f.film);
    g.restore();
  });
  scrim(c, 620, 0.8);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 4.9: go deeper

/** The night comes down over the mountain, and the words stand in it. The watcher stays. */
function paint49(c: Ctx, f: Frame) {
  c.save();
  c.translate(0, 196);
  c.fillStyle = '#050b1c';
  c.fillRect(0, -200, 1600, 240);
  watch(c, f.film, 0.5);
  c.restore();
  const night = c.createLinearGradient(0, 0, 0, 760);
  night.addColorStop(0, rgba('#03060e', 0.96));
  night.addColorStop(0.6, rgba('#03060e', 0.86));
  night.addColorStop(0.86, rgba('#03060e', 0.45));
  night.addColorStop(1, rgba('#03060e', 0));
  c.fillStyle = night;
  c.fillRect(0, 0, 1600, 760);
  finish(c, f.film);
}

/** One small drawing for each kind, in a line of light: an open book, a moving picture, a long page, and a way down. */
const SIGNS: Record<string, string> = {
  Book: '<path d="M24 13c-5-4-11-5-18-5v28c7 0 13 1 18 5 5-4 11-5 18-5V8c-7 0-13 1-18 5Z"/><path d="M24 13v28"/>',
  Video: '<rect x="5" y="9" width="38" height="30" rx="4"/><path d="M20 17.5v13l11-6.5Z" class="full"/>',
  'Long read': '<path d="M11 5h20l7 7v31H11Z"/><path d="M31 5v7h7M17 20h15M17 27h15M17 34h9"/>',
  'Rabbit hole': '<ellipse cx="24" cy="24" rx="19" ry="17"/><ellipse cx="24" cy="27" rx="12.5" ry="10.5"/><ellipse cx="24" cy="30" rx="6" ry="4.6" class="full"/>',
};
/** "*so*" in the script is a title, in italics. */
const set = (el: HTMLElement, md: string) =>
  md.split('*').forEach((part, i) => {
    if (i % 2) h('em', '', el, part);
    else el.append(part);
  });

const deeper: Scene = (ctx) => {
  const { overlay, shot, tl } = ctx;
  ctx.look('house');
  ctx.paint(paint49, { seconds: 1.4, ambient: true });
  const page = h('div', 'deeper', overlay);
  const heading = h('h2', 'deeper-heading', page, shot.heading ?? '');
  const list = h('ul', 'deeper-list', page);
  const items = (shot.sources ?? []).map((md) => {
    // "<emoji> **Kind: Title** (https://link). Why it is worth your time."
    const m = md.match(/^\S+\s+\*\*([^:]+): (.+?)\*\* \((https:\/\/[^\s)]+)\)\. (.*)$/);
    if (!m) throw new Error(`4.9: a source is not in the script's shape: ${md}`);
    const [, kind, title, url, why] = m;
    const li = h('li', 'deeper-source', list);
    const sign = h('span', 'deeper-sign', li);
    sign.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${SIGNS[kind] ?? SIGNS.Book}</svg>`;
    const body = h('div', 'deeper-body', li);
    h('span', 'deeper-kind', body, kind);
    const link = h('a', 'deeper-link', body);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    set(h('span', 'deeper-title', link), title);
    h('p', 'deeper-why', body, why);
    return li;
  });
  const checked = h('p', 'deeper-checked', page, content.lastChecked);
  tl.from(heading, { autoAlpha: 0, y: 10, duration: 0.9, ease: 'power2.out' }, 0.7);
  tl.from(items, { autoAlpha: 0, y: 14, duration: 0.9, stagger: 0.28, ease: 'power2.out' }, 1.1);
  tl.from(checked, { autoAlpha: 0, duration: 0.8 }, '>-0.2');
};

/** Make the stills of the shots ahead while an earlier one is on screen, so no first frame has to. */
const made = new Set<string>();
function warm(what: 'far' | 'watch') {
  if (made.has(what)) return;
  made.add(what);
  const [, g] = offscreen(1600, 900);
  if (what === 'far') paint44(g, { t: 7, film: 0, life: 7, duration: T44.seconds, k: 1, scale: 1, reduced: false, live: false } as Frame);
  else watch(g, 0);
}

export const ch4: Record<string, Scene> = {
  '4.1': (ctx) => {
    ctx.look('house');
    ctx.cut();
    ctx.paint(paint41, { seconds: T41.seconds, ambient: true });
    say(ctx, T41);
  },
  '4.2': (ctx) => {
    ctx.look('house');
    ctx.cut();
    warm('far');
    ctx.paint(paint42, { seconds: T42.seconds, ambient: true });
    say(ctx, T42);
  },
  '4.3': (ctx) => {
    ctx.look('house');
    warm('far');
    ctx.paint(paint43, { seconds: T43.seconds, ambient: true });
    say(ctx, T43);
  },
  '4.4': (ctx) => {
    ctx.look('house');
    ctx.cut();
    ctx.paint(paint44, { seconds: T44.seconds, ambient: true });
    say(ctx, T44);
  },
  '4.5': (ctx) => {
    ctx.look('house');
    ctx.paint(paint45, { seconds: T45.seconds, ambient: true });
    say(ctx, T45);
  },
  '4.6': (ctx) => {
    ctx.look('house');
    ctx.cut();
    ctx.paint(paint46, { seconds: T46.seconds, ambient: true });
    say(ctx, T46);
  },
  '4.7': (ctx) => {
    ctx.look('house');
    ctx.cut();
    warm('watch');
    ctx.paint(paint47, { seconds: T47.seconds, ambient: true });
    say(ctx, T47);
  },
  '4.8': (ctx) => {
    ctx.look('house');
    ctx.paint(paint48, { seconds: T48.seconds, ambient: true });
    say(ctx, T48);
  },
  '4.9': deeper,
};
