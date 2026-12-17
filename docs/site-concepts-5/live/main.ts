/**
 * Round five's wall, moving. A throwaway test, not the homepage.
 *
 *   npm run dev, then /docs/site-concepts-5/live/
 *
 * Same cards, same places, same light as the still (../still.ts). Every scene runs on its own clock; under the
 * pointer a card lifts, its clock runs faster, the rest of its scene comes in and its light brightens a little.
 */
import { clamp, lerp, seg, ease } from '../../../src/engine/draw';
import { DISPLAY, el, fonts, px } from '../../site-concepts-2/kit/page';
import type { SceneName } from '../../site-concepts-3/kit/scenes';
import { frame } from '../../site-concepts-3/kit/wall';
import { LOOK, type Card } from '../../site-concepts-4/wall';
import { CARDS } from '../still';
import { WallLight, type Lamp } from './light';
import { HZ, living, type Living } from './scenes';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stage = document.getElementById('stage')!;

interface Tile {
  a: Card;
  card: HTMLElement;
  c: CanvasRenderingContext2D;
  scene: Living;
  /** Its own clock, and how awake it is (0..1), eased by a spring that starts and stops gently. */
  t: number;
  v: number;
  speed: number;
  over: boolean;
  /** How much light it gives asleep and awake. */
  gain: [number, number];
}

function hang(a: Card): Omit<Tile, 'scene' | 'gain'> {
  const place = el(stage, { left: px(a.x), top: px(a.y), width: px(a.w), height: px(a.h) });
  place.className = 'place';
  const card = el(place, { position: '', margin: '', borderRadius: px(a.r), background: LOOK[a.name].face });
  card.className = 'card';
  const cv = document.createElement('canvas');
  card.appendChild(cv);
  const two = a.lines.split('\n').length === 2;
  const lit = LOOK[a.name].lit;
  el(
    card,
    {
      left: px(a.pad),
      top: '50%',
      transform: 'translateY(-46.5%)',
      padding: '0 6px 0.12em 0',
      font: `${a.size > 60 ? 500 : 550} ${a.size}px/1 ${DISPLAY}`,
      letterSpacing: a.size > 60 ? '-0.032em' : '-0.022em',
      whiteSpace: 'pre',
      color: 'transparent',
      backgroundImage: two ? `linear-gradient(166deg, #fffaf2 44%, ${lit} 80%)` : `linear-gradient(172deg, #fffaf2 48%, ${lit} 82%)`,
      backgroundClip: 'text',
      webkitBackgroundClip: 'text',
    },
    a.lines,
  );
  const tile = { a, card, c: cv.getContext('2d', { alpha: false })!, t: 0, v: 0, speed: 0, over: false };
  place.addEventListener('pointerenter', () => ((tile.over = true), place.classList.add('up')));
  place.addEventListener('pointerleave', () => ((tile.over = false), place.classList.remove('up')));
  return tile;
}

await fonts();
const tiles = CARDS.map(hang) as Tile[];
frame(stage);
const wall = new WallLight(document.getElementById('wall') as HTMLCanvasElement, CARDS.map((a) => a.name as SceneName));

/** The card: its dark face, and the scene coming up out of it on the right. */
function face({ a, c, scene, v }: Tile) {
  const k = c.canvas.width / a.w;
  const { x, y, w, h } = scene.view;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.drawImage(scene.cv, Math.round((a.w * a.at + (x - 800) * a.s) * k) / k, Math.round((a.hy + (y - HZ) * a.s) * k) / k, w * a.s, h * a.s);
  const from = lerp(0.36, 0.3, v) + (a.dark ?? 0);
  const m = c.createLinearGradient(a.w * from, 0, a.w * (from + 0.3 + (a.dark ?? 0) / 2), 0);
  const dark = LOOK[a.name].face;
  for (let i = 0; i <= 8; i++) m.addColorStop(i / 8, dark + Math.round(255 * (1 - (i / 8) ** 2 * (3 - (2 * i) / 8))).toString(16).padStart(2, '0'));
  c.fillStyle = m;
  c.fillRect(0, 0, a.w, a.h);
}
/** How far the light stands out behind the card. */
const ledge = (v: number) => lerp(7, 13, v);
/** The scene centred behind the card, so its light reaches every edge. */
function emit(i: number, { a, scene, v }: Tile) {
  const e = ledge(v);
  const g = lerp(1.07, 1.13, v);
  const { x, y, w, h } = scene.view;
  wall.cell(i, a.w + e * 2, a.h + e * 2, (c) =>
    c.drawImage(scene.cv, e + a.w / 2 + (x - 800) * a.s * g, e - (a.h * (g - 1)) / 2 + (a.hy + (y - HZ) * a.s) * g, w * a.s * g, h * a.s * g),
  );
}

function fit() {
  const [w, h] = [innerWidth, innerHeight];
  const s = Math.min(w / 1600, h / 900);
  const [ox, oy] = [(w - 1600 * s) / 2, (h - 900 * s) / 2];
  stage.style.transform = `translate(${ox}px, ${oy}px) scale(${s})`;
  wall.resize(w, h, [-ox / s, -oy / s], [w / s, h / s]);
  const k = s * Math.min(2, devicePixelRatio);
  tiles.forEach((q, i) => {
    q.c.canvas.width = Math.round(q.a.w * k);
    q.c.canvas.height = Math.round(q.a.h * k);
    q.scene = living(q.a.name as SceneName, q.a.s * k);
    const even = (v: number) => {
      q.scene.paint(0, v);
      emit(i, { ...q, v });
      return wall.even(i);
    };
    q.gain = [even(0), even(1)];
  });
}
fit();
let resized = 0;
addEventListener('resize', () => {
  clearTimeout(resized);
  resized = window.setTimeout(fit, 120);
});

let last = performance.now();
const born = last;
function tick(now: number) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  // a critically damped spring: it leaves slowly, arrives slowly, and can turn round half way
  for (const q of tiles) {
    q.speed += (((q.over ? 1 : 0) - q.v) * 49 - q.speed * 14) * dt;
    q.v = clamp(q.v + q.speed * dt);
    if (!still) q.t += dt * (1 + 0.8 * q.v);
  }
  const most = Math.max(...tiles.map((q) => q.v));
  const lamps = tiles.map((q, i): Lamp => {
    const { a, v } = q;
    // the cards come up one after another
    const up = seg((now - born) / 1000, 0.15 + i * 0.16, 1.35 + i * 0.16, ease.sine);
    // every card lifts by about as much, so the large one grows by less
    const g = 1 + (still ? 0 : (20 / a.w) * v);
    const rise = still ? 0 : -5 * v;
    q.card.style.opacity = String(up);
    q.card.style.transform = v > 0.0005 ? `translateY(${rise}px) scale(${g})` : 'none';
    const swell = q.scene.paint(q.t, v);
    face(q);
    emit(i, q);
    const e = ledge(v);
    const others = v < most ? most - v : 0;
    return { x: a.x - (a.w * (g - 1)) / 2 - e, y: a.y - (a.h * (g - 1)) / 2 + rise - e, w: a.w * g + e * 2, h: a.h * g + e * 2, r: a.r * g + e, gain: lerp(...q.gain, v) * (1 + 0.45 * v) * (1 - 0.15 * others) * (1 + swell) * up };
  });
  wall.render(lamps, dt);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
