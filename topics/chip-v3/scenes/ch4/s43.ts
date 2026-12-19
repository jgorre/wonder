/**
 * 4.3 and 4.4: the wave and what it prints. On the left the light, as a wave; on the right
 * the wafer and the lines that wave can print on it. In 4.3 fine lines are asked for and a
 * long, lazy wave gives soft blobs. In 4.4 the viewer shortens the wave, and the lines
 * tighten until they are crisp and dense.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, lerp, rgba, seg, TAU, type Ctx } from '../../../../src/engine/draw';
import { glow, tag } from '../../../../src/engine/house';
import { CHIP } from '../../look';
import { figures, plan, serif, size, stage } from '../kit';
import { wafer } from '../symbols';
import { lightColour, LONG, printed, SHORT, VISIBLE_BELOW, wave } from './parts';
import { patch, PATCH, SHEEN, sheen, sheen42 } from './s42';

export const T43 = plan('4.3', { lead: 0.4, tail: 1.6 });
export const T44 = plan('4.4', { lead: 0.4, tail: 0.8 });

/** The light, and the wafer it prints on. */
const WAVE = { x0: 110, x1: 760, y: 262, amp: 72 };
const DISC = { x: 1190, y: 282, r: 196 };
/** How long, on screen, a wave of a wavelength is. */
const onScreen = (nm: number) => nm * 0.5;

/** The picture both shots share, for light of wavelength `nm`. */
function picture(c: Ctx, f: Frame, nm: number, o: { wave: number; waveTo: number; disc: number; prints: number; printsTo: number; asked: number; askedPitch: number }) {
  const [colour, seen] = lightColour(nm);
  const fs = size(f, 14, 10.5);
  // the light
  tag(c, 'the light', (WAVE.x0 + WAVE.x1) / 2, 92, CHIP.pale, 0.8 * o.wave, 'center', fs);
  if (o.wave > 0) {
    const x1 = lerp(WAVE.x0, WAVE.x1, o.waveTo);
    glow(c, (WAVE.x0 + x1) / 2, WAVE.y, 260, colour, 0.12 * o.wave * seen);
    wave(c, WAVE.x0, x1, WAVE.y, WAVE.amp, onScreen(nm), f.film * 2.2, colour, o.wave * seen, nm < 60 ? 1.6 : 3.2);
  }
  // the wafer, and what is printed on it
  tag(c, 'what it prints on the wafer', DISC.x, 52, CHIP.pale, 0.8 * o.disc, 'center', fs);
  c.save();
  c.translate(DISC.x, DISC.y);
  wafer(c, { r: DISC.r, lit: 0.45, gleam: 0.3, a: o.disc });
  if (o.asked > 0) {
    // what is asked for: fine lines
    c.save();
    c.beginPath();
    c.arc(0, 0, DISC.r - 12, 0, TAU);
    c.clip();
    c.strokeStyle = rgba(CHIP.hot, 0.7 * o.asked);
    c.lineWidth = 1.2;
    c.beginPath();
    const n = Math.ceil(DISC.r / o.askedPitch);
    for (let i = -n; i <= n; i++) {
      c.moveTo(i * o.askedPitch, -DISC.r);
      c.lineTo(i * o.askedPitch, DISC.r);
    }
    c.stroke();
    c.restore();
  }
  printed(c, DISC.r - 12, nm, o.prints, o.printsTo);
  c.restore();
}

export function paint43(c: Ctx, f: Frame) {
  const { t } = f;
  const s2 = T43.cues[1];
  const moved = seg(t, 0.2, 1.6, ease.io);
  const finer = seg(t, 1.5, 4.2, ease.io);
  const lazy = seg(t, s2 - 0.9, s2 + 1.0, ease.io);
  const prints = seg(t, s2 + 0.9, s2 + 3.6, ease.io);
  stage(c, f, { glow: 0.6 }, () => {
    // the stencil from 4.2, set down as the wafer it was made on
    if (moved < 1) {
      c.save();
      c.translate(lerp(PATCH.x, DISC.x, moved), lerp(PATCH.y, DISC.y, moved));
      const s = lerp(1, 0.3, moved);
      c.scale(s, s);
      patch(c, f, { lit: 0, changed: 0, rinse: 1, a: 1 - seg(moved, 0.5, 1) });
      // (4.2's sheen, if it was part-way across when the viewer moved on: it finishes its crossing, on the stencil as it goes)
      const was = sheen42.take(f);
      if (was) sheen(c, was + f.life / SHEEN, 1 - seg(moved, 0.5, 1));
      c.restore();
    }
    picture(c, f, LONG, {
      wave: lazy,
      waveTo: lazy,
      disc: seg(moved, 0.4, 1),
      prints: seg(prints, 0, 0.15),
      printsTo: prints,
      asked: seg(t, 1.2, 2.0) * (1 - 0.8 * seg(prints, 0.2, 1)),
      askedPitch: lerp(64, 11, finer),
    });
  });
}

/** What the viewer has done in 4.4: how far the light is shrunk, and whether it has locked. */
export interface ShrinkState {
  v: number;
  done: boolean;
  /** Eased towards `v`, so a jump of the handle is a quick glide of the picture. */
  shown: number;
  lock: number;
  film: number;
}
export const shrinkState = (): ShrinkState => ({ v: 0, done: false, shown: 0, lock: 0, film: -1 });

export function paint44(c: Ctx, f: Frame, s: ShrinkState) {
  const dt = f.live && s.film >= 0 ? clamp(f.film - s.film, 0, 0.1) : 1;
  s.film = f.film;
  s.shown += (s.v - s.shown) * (1 - Math.exp(-dt * 18));
  s.lock += ((s.done ? 1 : 0) - s.lock) * (1 - Math.exp(-dt * 5));
  // (the slider is even in the wavelength's ratio, so every part of the drag changes the picture as much)
  const nm = s.done && s.shown > 0.995 ? SHORT : LONG * (SHORT / LONG) ** s.shown;
  stage(c, f, { glow: 0.6 + 0.25 * s.lock }, () => {
    picture(c, f, nm, { wave: 1, waveTo: 1, disc: 1, prints: 1, printsTo: 1, asked: 0, askedPitch: 11 });
    // how long the wave is, and what kind of light that makes it
    const x = (WAVE.x0 + WAVE.x1) / 2;
    const fs = size(f, 66, 24);
    const text = `${nm < 20 ? nm.toFixed(1) : Math.round(nm)} nm`;
    figures(c, text, x, 458, fs, s.lock > 0.5 ? CHIP.hot : CHIP.ink, 1, 'center', 500);
    const kind = nm >= VISIBLE_BELOW ? 'visible light' : 'ultraviolet: invisible';
    tag(c, kind, x, 500, CHIP.pale, 0.85 * (1 - s.lock), 'center', size(f, 14, 10.5));
    if (s.lock > 0.003) {
      glow(c, x, 500, 300, CHIP.violet, 0.3 * s.lock);
      const pop = 1 + 0.25 * (1 - ease.back(clamp(s.lock * 1.4)));
      serif(c, 'Extreme ultraviolet.', x, 512, size(f, 38, 16) * pop, CHIP.hot, s.lock);
    }
  });
}
