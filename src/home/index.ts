/**
 * The homepage: the Question Wall (wall.ts), and the move between a card and its film.
 *
 * A film plays inside the card it was opened from. Clicking a card takes it off the wall and grows it until it is
 * the film's own frame; its scene becomes the film's first picture, and the film begins in it. Leaving is the same
 * move backwards, from whatever the film is showing. The wall is never taken down meanwhile: it is put to sleep
 * as it stands, and wakes as the viewer left it.
 *
 * The move is one number, `p` (0 on the wall, 1 in the film), drawn after its target by two springs in a row: it
 * leaves slowly, arrives slowly, and can be turned round at any moment without a jolt.
 */
import { gsap } from 'gsap';
import { BUDGET } from '../engine/budget';
import { clamp, lerp, seg } from '../engine/draw';
import { prefersReducedMotion } from '../engine/motion';
import { warmSound } from '../engine/narrator';
import { h } from '../engine/util';
import './home.css';
import { HZ, smooth } from './paint';
import { LAND, living, PACE, type Living } from './tile';
import { ask } from './type';
import { edge, ledge, shade, Wall, type Hung } from './wall';

/** How far the move has got when the film begins, if the card dissolves into it. (If the card is its first picture: LAND, in tile.ts, with how quick the springs are: the move takes about 1.5 seconds.) */
const LAND_SOFT = 0.86;
/** How long that dissolve takes, and the one back from the film's picture to the card's, in seconds. */
const MELT = 0.9;
/** The same when the two are one picture: only long enough to hide that the film's is a little sharper. */
const MELT_SAME = 0.18;
const RETURN = 0.5;
/** The most pixels across a scene is painted with while it moves: full size costs frames, and nothing in flight shows it. */
const FLYING = 2000;

interface Flight {
  /** The card that is off the wall. Null: a film with no card, which only fades. */
  q: Hung | null;
  to: 0 | 1;
  p: number;
  /** The two springs: the first follows `to`, the second follows the first. */
  lead: number;
  leadSpeed: number;
  speed: number;
  /** How much of the card's own scene is over the film (1: all of it). */
  veil: number;
  landed: boolean;
  /** The card is the film's first picture. */
  same: boolean;
  scene: Living | null;
  /** Frames so far. */
  beat: number;
  question: HTMLElement | null;
  begin?: (from: { t: number; life: number } | null) => void;
  gone?: () => void;
}

export class Home {
  /** Where the films play. */
  readonly film: HTMLElement;
  private door: HTMLElement;
  private wall: Wall | null = null;
  private building: Promise<Wall> | null = null;
  private flight: Flight | null = null;
  private awake = false;
  /** Every card's scene at the film's size, made ahead so the move can start at once. */
  private whole = new Map<string, Living>();
  private warm = 0;
  private left = 0;
  private resized = 0;

  constructor(private host: HTMLElement, private pick: (slug: string) => void) {
    this.door = h('div', 'door', host);
    this.film = h('div', 'door-film', this.door);
    this.door.hidden = true;
    gsap.ticker.add((_t, ms) => this.tick(Math.min(0.05, ms / 1000)));
    addEventListener('resize', () => {
      clearTimeout(this.resized);
      this.resized = window.setTimeout(() => this.awake && this.wall?.fit(), 120);
    });
  }

  private build() {
    warmSound();
    return (this.building ??= Wall.build(this.host, this.pick).then((w) => {
      // (under the door)
      this.host.prepend(w.root);
      w.root.hidden = true;
      return (this.wall = w);
    }));
  }

  /** The wall is up, and can be left from. */
  get up() {
    return this.awake && !!this.wall;
  }
  /** A card is off the wall, and its film has not begun. */
  get growing() {
    return !!this.flight && !this.flight.landed;
  }
  has(slug: string) {
    return !!this.wall?.hung.some((q) => q.a.name === slug);
  }

  private wake(on: boolean) {
    this.awake = on;
    const wall = this.wall;
    if (!wall || wall.root.hidden === !on) return;
    // (a wall that is put away may forget how far it was scrolled: it is found as it was left)
    if (!on) this.left = wall.root.scrollTop;
    wall.root.hidden = !on;
    if (!on) return;
    wall.fit();
    wall.root.scrollTop = this.left;
  }

  /** The wall, with nothing in front of it. */
  async show() {
    this.finish();
    this.door.hidden = true;
    this.awake = true;
    await this.build();
    if (!this.awake || this.flight) return;
    this.wake(true);
    this.prepare();
  }

  /** A film opened by its own address: no wall, no move. */
  direct() {
    this.finish();
    this.wake(false);
    this.door.hidden = false;
  }

  /** Neither: another page is up. */
  hide() {
    this.finish();
    this.wake(false);
    this.door.hidden = true;
  }

  /**
   * Grow a card into its film (already made, in `film`, but not begun). `first`: the film will begin at its first
   * shot. `begin` is called when it should; with the moment to take over, if the card is already its first picture.
   */
  open(slug: string, first: boolean, begin: Flight['begin']) {
    this.finish();
    const q = this.wall!.hung.find((e) => e.a.name === slug)!;
    this.flight = this.fly(q, 0, first && !!q.a.tile.first);
    this.flight.begin = begin;
    this.lay(this.flight);
  }

  /** Take the film that is up back to its card. `gone` is called when nothing of it shows any more. */
  async close(slug: string, gone: () => void) {
    let f = this.flight;
    this.awake = true;
    // the film's words and controls go first
    this.door.classList.add('quiet', 'leaving');
    if (!f) {
      // (opened by its own address: the wall has not been seen yet)
      f = this.flight = this.fly(null, 1, false);
      f.landed = true;
      f.gone = gone;
      const wall = await this.build();
      if (this.flight !== f) return;
      wall.settle();
      f.q = wall.hung.find((e) => e.a.name === slug) ?? null;
    }
    f.gone = gone;
    this.wake(true);
    f.to = 0;
    this.lay(f);
    // the keyboard is left on the card the viewer came from
    f.q?.place.focus({ preventScroll: true });
  }

  private fly(q: Hung | null, p: 0 | 1, same: boolean): Flight {
    return { q, to: 1, p, lead: p, leadSpeed: 0, speed: 0, veil: p ? 0 : 1, landed: false, same, scene: null, beat: 0, question: null };
  }

  /** Put the card's own scene and question in the door, over the film. */
  private lay(f: Flight) {
    this.door.hidden = false;
    if (!f.landed) this.door.classList.add('quiet');
    this.door.classList.add('moving');
    const q = f.q;
    if (!q) return;
    this.door.style.background = q.a.tile.face;
    f.scene = this.scene(q);
    f.scene.cv.className = 'door-scene';
    if (f.scene.cv.parentNode !== this.door) this.door.append(f.scene.cv);
    f.question ??= ask(this.door, q.a.lines, { size: q.a.size, lit: q.a.tile.lit }, 'question door-question');
    this.door.append(f.question);
  }

  /** The film's frame in the window, as the player lays it out (player.ts, fit). */
  private frame() {
    const [w, hh] = [innerWidth, innerHeight];
    if (w < hh) return { x: 0, y: 0, w, h: hh, s: w / 1600 };
    const s = Math.min(w / 1600, hh / 900);
    return { x: (w - 1600 * s) / 2, y: (hh - 900 * s) / 2, w: 1600 * s, h: 900 * s, s };
  }
  /** The whole of a card's scene, as large as it can be and still move at 60 frames a second. */
  private scene(q: Hung): Living {
    const cap = matchMedia('(pointer: coarse)').matches ? BUDGET.maxBackingWidthPhone : FLYING;
    const width = Math.min(cap, Math.round(1600 * this.frame().s * Math.min(devicePixelRatio || 1, BUDGET.maxPixelRatio)));
    let it = this.whole.get(q.a.name);
    if (it?.cv.width !== width) {
      it?.cv.remove();
      it = living(q.a.tile, width / 1600, true);
      this.whole.set(q.a.name, it);
    }
    return it!;
  }
  /** While the viewer is looking at the wall, make ready the scenes it may grow into, one at a time. */
  private prepare() {
    clearTimeout(this.warm);
    const next = this.wall!.hung.find((q) => !q.a.soon && !this.whole.has(q.a.name));
    if (next)
      this.warm = window.setTimeout(() => {
        if (this.up && !this.flight) this.scene(next).paint(next.t, 0);
        this.prepare();
      }, 2600);
  }

  /** Whatever was on its way is there. */
  private finish() {
    const f = this.flight;
    this.flight = null;
    if (!f) return;
    this.clear(f);
    if (f.to === 0 || !f.landed) f.gone?.();
  }
  private clear(f: Flight) {
    f.scene?.cv.remove();
    f.question?.remove();
    f.question = null;
    this.door.classList.remove('moving', 'quiet', 'leaving');
    this.door.removeAttribute('style');
    this.film.removeAttribute('style');
  }

  private tick(dt: number) {
    const { wall, flight: f } = this;
    if (!this.awake || !wall || wall.root.hidden) return;
    if (!f) {
      wall.step(dt, null);
      wall.draw(dt, null);
      return;
    }
    // two critically damped springs, in small steps so they never overshoot on a slow frame
    for (let n = Math.ceil(dt / 0.008), d = dt / n; n > 0; n--) {
      f.leadSpeed += ((f.to - f.lead) * PACE * PACE - f.leadSpeed * 2 * PACE) * d;
      f.lead += f.leadSpeed * d;
      f.speed += ((f.lead - f.p) * PACE * PACE - f.speed * 2 * PACE) * d;
      f.p += f.speed * d;
    }
    if (Math.abs(f.to - f.p) < 0.0005 && Math.abs(f.to - f.lead) < 0.0005) f.p = f.to;
    wall.step(dt, f.to === 1 ? f.q : null);
    if (f.to === 0) f.veil = Math.min(1, f.veil + dt / RETURN);
    else if (f.landed) f.veil = Math.max(0, f.veil - dt / (f.same ? MELT_SAME : MELT));

    if (f.to === 0 && f.p === 0 && (f.veil === 1 || !f.q)) {
      // back on the wall
      this.flight = null;
      wall.draw(dt, null);
      this.clear(f);
      this.door.hidden = true;
      f.gone?.();
      this.prepare();
      return;
    }
    this.move(f, wall, dt);
    if (f.to === 1 && !f.landed && f.p > (f.same ? LAND : LAND_SOFT)) {
      f.landed = true;
      const first = f.same ? f.q?.a.tile.first : undefined;
      first?.landing?.();
      f.begin?.(first ? { t: first.from, life: first.life(f.q!.t) } : null);
      this.door.classList.remove('quiet');
    }
    if (f.to === 1 && f.p === 1 && f.landed && f.veil === 0) {
      // in the film: the wall sleeps as it stands
      this.clear(f);
      this.wake(false);
    }
  }

  private move(f: Flight, wall: Wall, dt: number) {
    const { door, film } = this;
    const { p, q } = f;
    const full = this.frame();
    if (!q || prefersReducedMotion()) {
      // no card to grow from, or a viewer who wants nothing to move: the film fades in over the wall, and out again
      door.style.background = '#07090c';
      door.style.opacity = String(smooth(clamp(p)));
      if (f.scene && q) {
        if (f.veil > 0) f.scene.paint(q.t, q.v, 1);
        Object.assign(f.scene.cv.style, { width: `${1600 * full.s}px`, height: `${900 * full.s}px`, transform: `translate(${full.x}px, ${full.y}px)`, opacity: String(f.to === 1 ? smooth(f.veil) : 0) });
        if (f.to === 0) f.veil = 1;
      }
      if (f.question) f.question.style.opacity = '0';
      wall.draw(dt, null);
      return;
    }
    const { a } = q;
    const s = wall.s;
    const on = wall.stand(q);
    const [x0, y0] = [wall.ox + on.x * s, wall.oy + (on.y - wall.scrolled) * s];
    // the window onto the scene: from the card to the film's frame
    const [x, y, w, hh, r] = [lerp(x0, full.x, p), lerp(y0, full.y, p), lerp(on.w * s, full.w, p), lerp(on.h * s, full.h, p), lerp(on.r * s, 0, p)];
    // the scene behind it: its scale, and how far its corner is from the window's (a card starts part-way into its scene, under the words)
    const zoom = lerp(a.s * on.g * s, full.s, p);
    const [dx, dy] = [(a.w * a.at - 800 * a.s) * on.g * s * (1 - smooth(clamp(p / 0.65))), (a.hy - HZ * a.s) * on.g * s * (1 - p)];
    door.style.clipPath = `inset(${y}px ${innerWidth - x - w}px ${innerHeight - y - hh}px ${x}px round ${Math.max(0, r)}px)`;
    const grow = zoom / full.s;
    film.style.transform = `translate(${x + dx - full.x * grow}px, ${y + dy - full.y * grow}px) scale(${grow})`;

    let swell = 0;
    const held = f.landed && f.same && f.to === 1;
    if (held) {
      // (two of the same picture at once is more than a frame has time for, so the card's holds still while it goes)
      Object.assign(f.scene!.cv.style, { transform: `translate(${x + dx}px, ${y + dy}px) scale(${grow})`, opacity: String(smooth(f.veil)) });
    } else if (f.scene && f.veil > 0) {
      const { cv, c } = f.scene;
      swell = f.scene.paint(q.t, q.v, clamp(p));
      // (its light follows softly anyway: every third frame is plenty)
      if (f.beat++ % 3 === 0) wall.emit(q, q.v, f.scene, { w: w / s, h: hh / s, s: zoom / s, top: dy / s });
      // the dark under the words draws off to the left as the card grows
      const [from, over] = edge(q);
      const at = (u: number) => (w * u - dx) / zoom;
      const u = lerp(from, -0.5, clamp(p * 1.08));
      if (u + over > 0) {
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = shade(c, a.tile.face, at(u), at(u + over));
        c.fillRect(0, 0, 1600, 900);
      }
      Object.assign(cv.style, { width: `${1600 * full.s}px`, height: `${900 * full.s}px`, transform: `translate(${x + dx}px, ${y + dy}px) scale(${grow})`, opacity: String(smooth(f.veil)) });
    }
    if (f.question) {
      const k = on.g * s * (1 + 0.4 * p);
      f.question.style.transform = `translate(${x + a.pad * on.g * s * (1 + 0.4 * p)}px, ${y + hh / 2}px) scale(${k}) translateY(-46.5%)`;
      f.question.style.opacity = String(1 - smooth(seg(p, 0.02, 0.34)));
    }
    const e = ledge(q.v);
    wall.draw(dt, {
      q,
      swell,
      lamp: { x: (x - wall.ox) / s - e, y: (y - wall.oy) / s + wall.scrolled - e, w: w / s + e * 2, h: hh / s + e * 2, r: r / s + e },
      rest: 1 - smooth(seg(p, 0, 0.6)),
      dark: 1 - smooth(seg(p, 0.5, 1)),
    });
  }
}
