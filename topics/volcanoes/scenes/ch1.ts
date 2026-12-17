/**
 * Chapter 1: The mountain that fell. One mountain, seen three ways: whole in the first light
 * (1.1), side-on and cut open to show what is pushing up inside (1.2), and from the north-east
 * as its north side goes (1.3) and it explodes (1.4). Then the order of things, as three small
 * pictures (1.5).
 */
import { cached, clamp, ease, lerp, offscreen, prng, rgba, seg, type Ctx } from '../../../src/engine/draw';
import type { Frame } from '../../../src/engine/canvas';
import type { Scene } from '../../../src/engine/types';
import { cloud, thrown } from '../art/cloud';
import { column } from '../art/column';
import { heightAt } from '../art/ground';
import { mountain, mountainStill, project, type Camera } from '../art/mountain';
import { warmPuffs, type AshTone } from '../art/puffs';
import { ridge } from '../art/trees';
import { ASH, C, DAY, MORNING, STEAM, drift, finish, light, mist, scrim, sky } from '../look';
import { clock, say } from './timing';

// ------------------------------------------------------------------ 1.1: the mountain, whole

const T11 = clock('1.1', 1.6, [0.7, 1.1], 3.4);
const HERO: Camera = { eye: [6.6, 2.3, 12.4], look: [0.0, 0.62, 0], fov: 0.4 };
const SNOWY = { light: MORNING, snowline: 0.62 };
const R1 = { key: 'far', line: (x: number) => 560 + Math.sin(x * 0.0031 + 1) * 22 + Math.sin(x * 0.009) * 7, size: 40, gap: 6, color: '#2b4261', seed: 4, over: 120 };
const R2 = { key: 'near', line: (x: number) => 650 + Math.sin(x * 0.0024 + 4) * 34 + Math.sin(x * 0.011) * 6, size: 104, gap: 11, color: '#0f1d33', seed: 9, over: 160 };

/** The opening view, pushed in a little way: `push` 0..1. The far things move least. */
function hero(c: Ctx, push: number, life: number, steam: number) {
  sky(c, DAY);
  const top = project(HERO, [0, heightAt(0, 0), 0]);
  const z = 1 + 0.07 * push;
  c.save();
  c.translate(800, 330);
  c.scale(z, z);
  c.translate(-800, -330);
  if (steam > 0) column(c, { vent: [top.x + 2, top.y + 4], since: steam, height: 150, climb: 9, width: 5, spread: 0.11, rate: 5, small: 9, large: 40, wind: 46, tone: STEAM, seed: 3, alpha: 0.5 * clamp(steam / 1.5) });
  mountainStill(c, 'hero', { cam: HERO, ...SNOWY });
  c.restore();
  mist(c, 498 + drift(life * 0.25, 1) * 5, 90, 0.5);
  ridge(c, R1, -40 * push + drift(life * 0.1, 2) * 2, 14 * push);
  mist(c, 612, 70, 0.42, '#6d8db3');
  ridge(c, R2, -90 * push, 40 * push);
}

function paint11(c: Ctx, f: Frame) {
  const t = f.t;
  hero(c, seg(t, 0, T11.seconds + 6, ease.sine) * 0.9 + Math.min(f.life, 60) * 0.0015, f.film, t - T11.at(2, 0.25));
  scrim(c);
  // the day comes up out of the dark
  const dark = 1 - seg(t, 0, 2.6, ease.out);
  if (dark > 0.003) {
    c.fillStyle = rgba(C.night, dark);
    c.fillRect(0, 0, 1600, 900);
  }
  finish(c, f.film);
}

// ------------------------------------------------------------------ 1.2: it swells; and what is inside

const T12 = clock('1.2', 1.0, [0.9], 3.6);
/** Side-on from the east: north is to the right. Every cutaway in the film is seen from here. */
export const SIDE: Camera = { eye: [0.35, 1.22, 13], look: [0.35, 0.84, 0], fov: 0.3 };

/** A shake of the ground: how far the picture is off, in stage units, for a strength 0..1. */
function shake(t: number, k: number): [number, number] {
  return [Math.sin(t * 41) * Math.sin(t * 13.7) * 3.2 * k, Math.sin(t * 47 + 1) * Math.sin(t * 11.3) * 2.2 * k];
}

/** The line of the slope as it was, before it swelled. */
function oldSlope(c: Ctx, cam: Camera, a: number) {
  if (a <= 0.003) return;
  c.save();
  c.beginPath();
  for (let x = 0.12; x <= 2.3; x += 0.04) {
    const p = project(cam, [x, heightAt(x, 0), 0]);
    c.lineTo(p.x, p.y);
  }
  c.setLineDash([3, 7]);
  c.lineWidth = 1.6;
  c.strokeStyle = rgba('#ffffff', 0.75 * a);
  c.stroke();
  c.restore();
}

function paint12(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T12.at;
  // the ground shakes, in fits, all through the first sentence
  const fits = Math.max(0, Math.sin(t * 1.9 + 0.4)) ** 3;
  const k = seg(t, at(0, 0.12), at(0, 0.3)) * (1 - seg(t, at(0, 0.95), at(1, 0.2))) * (0.35 + 0.65 * fits);
  const [sx, sy] = f.reduced ? [0, 0] : shake(t, k);
  const bulge = seg(t, at(0, 0.42), at(0, 1.25), ease.sine);
  // the near half is taken away, from the front back to the middle
  const open = seg(t, at(1, -0.28), at(1, 0.42), ease.io);
  const cut = open <= 0 ? 99 : lerp(3.4, 0, open);
  const cam: Camera = { ...SIDE, fov: SIDE.fov * lerp(1.04, 1, seg(t, 0, T12.seconds, ease.sine)) };
  sky(c, DAY);
  c.save();
  c.translate(sx, sy);
  mountain(c, { cam, ...SNOWY, bulge, cut, dirt: 0.25 * bulge, magma: { full: 1, flow: f.film * 0.05, glow: 0.55 + 0.45 * open + 0.05 * drift(f.film * 2) }, res: 1.25 });
  oldSlope(c, cam, seg(bulge, 0.15, 0.6) * (1 - seg(open, 0.0, 0.5)) * 0.8);
  c.restore();
  if (open > 0) {
    const m = project(cam, [0.62, 1.12, 0]);
    light(c, m.x, m.y, m.s * 1.5, C.fire, 0.16 * seg(open, 0.75, 1));
  }
  scrim(c, 500);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 1.3: the north side goes

const T13 = clock('1.3', 1.0, [0.5, 0.9], 4.2);
/** From the north-east: the swollen side faces us, a little to the right. */
export const NE: Camera = { eye: [9.6, 2.0, 9.2], look: [0.75, 0.7, 0], fov: 0.38 };
const DUST: AshTone = { name: 'dust', lit: '#e6e2de', mid: '#8f8c92', dark: '#3a3a48', sun: [-0.7, -0.55] };

/** When the side lets go, on 1.3's clock. */
const GO = T13.at(1, 0.05);
/** How far each of the three blocks has gone, `s` seconds after the first lets go: the lowest first, each faster and faster, then running out. */
function blocks(s: number): [number, number, number] {
  const run = (u: number) => (u <= 0 ? 0 : u < 2.4 ? 0.5 * u * u : 2.88 + 4.6 * (1 - Math.exp(-(u - 2.4) / 1.9)));
  return [run(s), run(s - 0.75) * 0.95, run(s - 1.5) * 0.9];
}

/** The dust the slide throws up: puffs born along its path, rising and thinning. */
function slideDust(c: Ctx, cam: Camera, s: number, alpha = 1) {
  if (s <= 0) return;
  cloud(c, DUST, (add) => {
    const r = prng(91);
    for (let i = 0; i < 560; i++) {
      const k = i % 3;
      const born = r() * r() * 8 + k * 0.6;
      const x0 = [1.2, 0.55, 0.0][k] + r() * 0.6;
      const z0 = (r() - 0.5) * 1.7;
      const up = r() * r();
      const side = r() - 0.5;
      const kind = Math.floor(r() * 9);
      const big = r();
      const age = s - born;
      if (age <= 0) continue;
      // born at the block's front as it was then; carried on a little, and up
      const then = blocks(born)[k];
      if (then <= 0.02) continue;
      const x = Math.min(x0 + then * 0.95, 7) + thrown(age, 0.7, 1.6);
      const y = heightAt(Math.min(x, 6), z0, 'after') + 0.04 + thrown(age, 0.08 + up * 0.75, 3.5);
      const p = project(cam, [x, y, z0 + side * age * 0.1]);
      const size = p.s * (0.05 + thrown(age, 0.12 + big * big * 0.26, 2.2));
      add({ x: p.x, y: p.y, r: size, a: clamp(age / 0.6) * (1 - clamp((age - 4.5) / 6)) * 0.62, kind, z: z0 + x * 0.6 - up * 0.3 });
    }
  }, alpha);
}

/** The mountain from the north-east at any moment of the slide (`s` seconds after it lets go; negative before). */
function fall(c: Ctx, f: { film: number; reduced: boolean }, s: number, jolt: number, res = 1.25) {
  sky(c, DAY);
  const [sx, sy] = f.reduced ? [0, 0] : shake(f.film, jolt);
  c.save();
  c.translate(sx, sy);
  mountain(c, { cam: NE, ...SNOWY, bulge: 1, dirt: 0.35, slide: s > 0 ? blocks(s) : 0, res });
  slideDust(c, NE, s);
  c.restore();
  mist(c, 590, 70, 0.3, '#6d8db3');
}

function paint13(c: Ctx, f: Frame) {
  const t = f.t;
  // the earthquake: one hard jolt on the word, dying away as the side begins to move
  const q = T13.at(0, 0.56);
  const jolt = t < q ? 0 : Math.exp(-(t - q) / 0.9) * 1.6 + 0.25 * seg(t, GO, GO + 1) * (1 - seg(t, GO + 4, GO + 8));
  fall(c, f, t - GO, jolt);
  scrim(c, 500);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 1.4: it explodes

const T14 = clock('1.4', 0.5, [], 6.0);
/** Where the slide has got to when 1.4 begins, and the moment of the blast on 1.4's clock. */
const S14 = T13.seconds - GO;
const BANG = T14.at(0, 0.62);

const SHADE: AshTone = { name: 'ash-shade', lit: '#8a8791', mid: '#4b4a56', dark: '#1d1d28', sun: [-0.7, -0.55] };

/**
 * The blast: one cloud, swelling out of the scar to the north (towards us and to the right) and
 * up, until it is all there is. It is a ball of puffs that grows. Every puff keeps its place in
 * the ball: a few huge ones make its body, and smaller and smaller ones its skin, with more of
 * them coming as there is more cloud to cover.
 */
function blast(c: Ctx, cam: Camera, s: number, alpha = 1) {
  if (s <= 0) return;
  const src = project(cam, [0.55, 1.3, 0]);
  // how big the cloud is, in stage units: fast, then slower, and never stopping
  const R = 50 + thrown(s, 600, 1.5) + s * 75;
  // it leans out over the north side
  const cx = src.x + R * 0.4, cy = src.y - R * 0.1 + Math.min(R, 520) * 0.12;
  light(c, src.x, src.y, 80 + R * 0.5, C.fire, 0.5 * Math.exp(-s / 0.8) * alpha);
  cloud(c, ASH, (add) => {
    const r = prng(17);
    for (let i = 0; i < 700; i++) {
      const tier = i < 26 ? 0 : i < 190 ? 1 : 2;
      const a = r() * Math.PI * 2;
      const u = r();
      const near = r();
      const kind = Math.floor(r() * 9);
      const v = r();
      const late = r();
      // the body fills the middle; the skin lies everywhere, and thickest at the edge
      const rho = tier === 0 ? u * 0.62 : tier === 1 ? Math.sqrt(u) * 0.9 : Math.pow(u, 0.38);
      const size = tier === 0 ? R * (0.3 + 0.16 * v) : tier === 1 ? Math.min(R * (0.16 + 0.12 * v), 105 + 60 * v) : Math.min(R * (0.07 + 0.09 * v), 30 + 50 * v);
      // (small ones arrive as the cloud grows, so the young cloud is not a swarm)
      const needs = tier === 0 ? 0 : tier === 1 ? late * 260 : 80 + late * late * 950;
      if (R < needs) continue;
      const grow = clamp((R - needs) / 120);
      const roll = 1 + 0.04 * Math.sin(s * (0.5 + late) + i);
      // (not a ball: lobes, the biggest of them out to the north and one going up)
      const lobe = 0.86 + 0.17 * Math.sin(a * 3 + 0.6) + 0.1 * Math.sin(a * 5 + 2.1) + 0.06 * Math.sin(a * 9 + 4) + 0.22 * Math.max(0, Math.cos(a + 0.25)) ** 2;
      const dx = Math.cos(a) * rho * lobe, dy = Math.sin(a) * rho * lobe;
      const x = cx + dx * R * 1.06 * roll;
      const y = cy + dy * R * 0.84 * roll;
      // the side away from the sun, and the underside, are in the cloud's own shadow
      const shaded = dx * 0.75 + dy * 0.65 + (v - 0.5) * 0.5 > 0.22;
      add({ x, y, r: size * (0.55 + 0.45 * grow), a: tier === 0 ? 1 : grow, kind, z: tier * 10 + near, tone: shaded ? SHADE : undefined });
    }
  }, alpha);
}

function paint14(c: Ctx, f: Frame) {
  const t = f.t;
  const b = t - BANG;
  fall(c, f, S14 + t, b > 0 ? 1.8 * Math.exp(-b / 1.2) : 0);
  blast(c, NE, b);
  // what is left is ash
  const over = seg(b, 2.4, 5.6, ease.sine);
  if (over > 0) {
    c.fillStyle = rgba('#1c1c26', over * 0.62);
    c.fillRect(0, 0, 1600, 900);
  }
  scrim(c, 500);
  finish(c, f.film);
}

// ------------------------------------------------------------------ 1.5: the order

const T15 = clock('1.5', 0.9, [0.45, 0.5, 0.6], 2.6);
const PW = 480, PH = 270, PY = 196, PX = [50, 560, 1070];

/** One of the three small pictures: the same view, at one moment. */
function panel(i: number): HTMLCanvasElement {
  return cached(`vol-order-${i}`, () => {
    const k = 2;
    const [cv, g] = offscreen(PW * k, PH * k);
    // (the view is cropped to the mountain: the middle of the wide picture)
    g.scale((PW * k) / 1050, (PW * k) / 1050);
    g.translate(-330, -78);
    const still = { film: 0, reduced: true };
    if (i === 0) fall(g, still, -1, 0, 1.6);
    else if (i === 1) fall(g, still, 5.2, 0, 1.6);
    else {
      fall(g, still, 6.2, 0, 1.6);
      blast(g, NE, 0.5);
    }
    return cv;
  });
}

function paint15(c: Ctx, f: Frame) {
  const t = f.t;
  const at = T15.at;
  c.fillStyle = C.night;
  c.fillRect(0, 0, 1600, 900);
  light(c, 800, 300, 900, '#2b4a80', 0.2);
  // how brightly each picture is lit: all three as they arrive; then the fall, then the blast
  const arrive = (i: number) => seg(t, at(0, 0) + i * 0.32, at(0, 0) + i * 0.32 + 0.7, ease.out);
  const fell = seg(t, at(2, 0), at(2, 0.25), ease.sine);
  const blew = seg(t, at(2, 0.52), at(2, 0.78), ease.sine);
  const why = seg(t, at(3, 0), at(3, 0.3), ease.sine);
  const lit = [lerp(1, 0.42, seg(t, at(1, 0), at(1, 0.6), ease.sine)), lerp(lerp(1, 0.42, seg(t, at(1, 0), at(1, 0.6), ease.sine)), 1, fell), lerp(lerp(1, 0.42, seg(t, at(1, 0), at(1, 0.6), ease.sine)), 1, blew)];
  for (let i = 0; i < 3; i++) {
    const a = arrive(i);
    if (a <= 0.003) continue;
    const x = PX[i], y = PY + (1 - a) * 14;
    c.save();
    c.globalAlpha = a;
    c.beginPath();
    c.roundRect(x, y, PW, PH, 10);
    c.clip();
    c.drawImage(panel(i), x, y, PW, PH);
    c.fillStyle = rgba(C.night, 1 - lit[i]);
    c.fillRect(x, y, PW, PH);
    c.restore();
    c.save();
    c.globalAlpha = a * (0.25 + 0.6 * lit[i]);
    c.beginPath();
    c.roundRect(x, y, PW, PH, 10);
    c.lineWidth = 1.5;
    c.strokeStyle = i === 2 && blew > 0 ? rgba(C.fire, 0.9) : rgba('#b9cdea', 0.8);
    c.stroke();
    c.restore();
  }
  // from the fall to the blast: the step the film is about
  const link = Math.max(blew, why);
  if (link > 0.003) {
    const x0 = PX[1] + PW + 12, x1 = PX[2] - 12, y = PY + PH / 2;
    c.save();
    c.globalAlpha = link * (0.7 + 0.3 * why);
    c.strokeStyle = C.fire;
    c.fillStyle = C.fire;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(x0, y);
    c.lineTo(x1 - 8, y);
    c.stroke();
    c.beginPath();
    c.moveTo(x1, y);
    c.lineTo(x1 - 12, y - 7);
    c.lineTo(x1 - 12, y + 7);
    c.fill();
    c.restore();
    light(c, (x0 + x1) / 2, y, 90, C.fire, 0.25 * why * (0.8 + 0.2 * drift(f.film * 2)));
  }
  finish(c, f.film);
}

/** Bake what the chapter needs before it is on screen. */
function warm() {
  warmPuffs(ASH);
  warmPuffs(SHADE);
  warmPuffs(DUST);
  warmPuffs(STEAM);
}

export const ch1: Record<string, Scene> = {
  '1.1': (ctx) => {
    ctx.look('house');
    warm();
    ctx.paint(paint11, { seconds: T11.seconds, ambient: true });
    say(ctx, T11);
  },
  '1.2': (ctx) => {
    ctx.look('house');
    ctx.paint(paint12, { seconds: T12.seconds, ambient: true });
    say(ctx, T12);
  },
  '1.3': (ctx) => {
    ctx.look('house');
    warm();
    ctx.paint(paint13, { seconds: T13.seconds, ambient: true });
    say(ctx, T13);
  },
  '1.4': (ctx) => {
    ctx.look('house');
    ctx.cut();
    ctx.paint(paint14, { seconds: T14.seconds, ambient: true });
    say(ctx, T14);
  },
  '1.5': (ctx) => {
    ctx.look('house');
    ctx.paint(paint15, { seconds: T15.seconds, ambient: true });
    say(ctx, T15);
  },
};
