/**
 * The engine's self-test for canvas scenes. Not a topic for viewers: it is hidden from the
 * home page and left out of the production build. It exists so that every promise the engine
 * makes (seekable timelines, shots rebuilt from nothing, the screenshot loop, the walkthrough,
 * reduced motion, phones, the flash check, the performance budget) is exercised by a canvas
 * scene on every `npm run check`, before any real scene is drawn.
 *
 *   #/engine-selftest          play it
 *   npm run shots engine-selftest
 *
 * It is drawn in the animatic's plain look on purpose. Nothing here is a style decision.
 */
import { gsap } from 'gsap';
import type { Frame, Painter } from '../canvas';
import { circle, ease, layer, legible, lerp, rgba, rr, seg, TAU } from '../draw';
import { hoverInspect, scrubber } from '../kit';
import { rect } from '../svg';
import { STAGE_H, STAGE_W, type Scene, type Topic, type TopicContent } from '../types';

const BG = '#0e1116';
const PANEL = '#171b23';
const LINE = '#8f9bb3';
const INK = '#e8ecf4';
const DIM = '#4a5468';
const ACCENT = '#ffc247';
const BLUE = '#5b8cff';
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

const ground: Painter = (c) => {
  c.fillStyle = BG;
  c.fillRect(0, 0, STAGE_W, STAGE_H);
};
const note = (c: CanvasRenderingContext2D, f: Frame, text: string, x = 60, y = 64) => {
  c.font = `${legible(15, f)}px ${MONO}`;
  c.fillStyle = LINE;
  c.textAlign = 'left';
  c.fillText(text.toUpperCase(), x, y);
};

const content: TopicContent = {
  slug: 'engine-selftest',
  title: 'Engine self-test: canvas scenes',
  question: 'Does a canvas scene keep every promise the engine makes?',
  lastChecked: '',
  hidden: true,
  chapters: [
    {
      title: 'Painting',
      shots: [
        {
          id: '1.1',
          words: 'A canvas scene is a painter: it draws a whole frame from nothing, given the moment. This one draws four thousand dots, every frame.',
          screen: 'Four thousand dots stream across the stage in waves.',
        },
        {
          id: '1.2',
          words: 'The timeline can also move plain numbers, and the painter reads them. Any shot can still be frozen at any moment.',
          screen: 'A block slides across, a ring grows, and a hand sweeps round a dial.',
        },
        {
          id: '1.3',
          words: 'Some motion outlives the timeline, like this slow shimmer. Under reduced motion it holds still.',
          screen: 'A field of small lights fades in, then goes on shimmering.',
        },
        {
          id: '1.4',
          words: 'This frame is as heavy as the heaviest shot in the style spike. It has to stay inside the performance budget.',
          screen: 'Hundreds of shaded blocks rise and fall in a wave under soft lights.',
        },
      ],
    },
    {
      title: 'Touch',
      shots: [
        {
          id: '2.1',
          words: 'A touch moment tells the canvas to paint again. Drag to turn the dial.',
          screen: 'A large dial. Dragging the slider fills it.',
          touch: { kind: 'scrubber' },
        },
        {
          id: '2.2',
          words: 'A canvas has no parts to point at, so invisible shapes sit above it. Point at a shape.',
          screen: 'A circle, a square and a triangle. Pointing at one lights it and describes it.',
          touch: {
            kind: 'hover-inspect',
            items: [
              { md: '**Circle.** Painted on the canvas. What you pointed at is an invisible shape above it.', targets: ['circle'] },
              { md: '**Square.** The card is the same hover kit the animatic uses.', targets: ['square'] },
              { md: '**Triangle.** Up and down arrows step through the shapes too.', targets: ['triangle'] },
            ],
          },
        },
      ],
    },
  ],
};

const scenes: Record<string, Scene> = {
  // A pure function of time: nothing is tweened, the painter reads the clock.
  '1.1': ({ paint, rand }) => {
    const N = 4000;
    const dots = Array.from({ length: N }, () => ({
      x: rand() * 1700,
      lane: rand(),
      speed: 60 + rand() * 180,
      phase: rand() * TAU,
      size: 1.5 + rand() * 2.5,
      tone: Math.floor(rand() * 3),
    }));
    const tones = [LINE, INK, ACCENT];
    paint(ground);
    paint(
      (c, f) => {
        const shown = Math.floor(N * seg(f.t, 0, 2.5, ease.out));
        for (let tone = 0; tone < 3; tone++) {
          c.fillStyle = tones[tone];
          for (let i = tone; i < shown; i += 3) {
            const d = dots[i];
            const x = ((d.x + d.speed * f.t) % 1700) - 50;
            const y = 110 + d.lane * 470 + 26 * Math.sin(x * 0.006 + d.phase + f.t * 0.8);
            c.fillRect(x, y, d.size, d.size);
          }
        }
        note(c, f, `${shown.toLocaleString('en-US')} dots · ${f.t.toFixed(1)} s`);
      },
      { seconds: 9 },
    );
  },

  // Tweened values: the timeline moves plain numbers with GSAP's eases; the painter reads them.
  '1.2': ({ paint, tl, cue }) => {
    const s = { x: 260, ring: 0, hand: -0.5, label: 0 };
    tl.to(s, { x: 1180, duration: 2.2, ease: 'power3.inOut' }, 0.3);
    tl.to(s, { ring: 1, duration: 1.4, ease: 'back.out(2)' }, 2.2);
    tl.to(s, { hand: 1.25, duration: 2.6, ease: 'elastic.out(1, 0.5)' }, 3.4);
    tl.to(s, { label: 1, duration: 0.6 }, 4.2);
    cue(1, 4.4);
    paint(ground);
    paint((c, f) => {
      // the block and its track
      c.strokeStyle = DIM;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(200, 250);
      c.lineTo(1400, 250);
      c.stroke();
      c.fillStyle = PANEL;
      c.strokeStyle = LINE;
      rr(c, s.x, 190, 160, 120, 12);
      c.fill();
      c.stroke();
      // the ring
      c.strokeStyle = ACCENT;
      c.lineWidth = 6;
      circle(c, 520, 460, 90 * s.ring);
      c.stroke();
      // the dial and its hand
      c.strokeStyle = LINE;
      c.lineWidth = 2;
      circle(c, 1040, 460, 110);
      c.stroke();
      const a = -Math.PI / 2 + s.hand * Math.PI;
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(1040, 460);
      c.lineTo(1040 + Math.cos(a) * 92, 460 + Math.sin(a) * 92);
      c.stroke();
      // text painted on the canvas
      c.globalAlpha = s.label;
      c.font = `600 ${legible(24, f)}px ${SANS}`;
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.fillText('tweened by the timeline', 780, 620);
      c.globalAlpha = 1;
      note(c, f, 'plain numbers, GSAP eases');
    });
  },

  // Ambient motion: driven by `life`, which runs on after the timeline has finished.
  '1.3': ({ paint, rand }) => {
    const lights = Array.from({ length: 90 }, () => ({
      x: 120 + rand() * 1360,
      y: 110 + rand() * 470,
      r: 3 + rand() * 6,
      rate: 0.25 + rand() * 0.5,
      phase: rand() * TAU,
    }));
    paint(ground);
    paint(
      (c, f) => {
        const appear = seg(f.t, 0, 2.4, ease.out);
        for (const [i, l] of lights.entries()) {
          // A slow swell, well under the flash limit: each light takes two to four seconds a cycle.
          const glow = 0.45 + 0.3 * Math.sin(f.life * l.rate * TAU * 0.5 + l.phase);
          const a = glow * seg(appear, i / lights.length / 1.4, i / lights.length / 1.4 + 0.3);
          if (a <= 0) continue;
          c.fillStyle = rgba(i % 5 ? LINE : ACCENT, a);
          circle(c, l.x + 6 * Math.sin(f.life * 0.2 + l.phase), l.y, l.r);
          c.fill();
        }
        note(c, f, f.reduced ? 'reduced motion: holding still' : `on screen for ${f.life.toFixed(1)} s`);
      },
      { seconds: 4, ambient: true },
    );
  },

  // The load test: about as much drawing as the heaviest shot in the style spike.
  '1.4': ({ paint }) => {
    const COLS = 26;
    const ROWS = 20;
    const top = '#2b3342';
    const left = '#1c222d';
    const right = '#232a37';
    paint(ground);
    paint(
      (c, f) => {
        const s = 22;
        const ox = 800;
        const oy = 150;
        const at = (x: number, y: number, z: number): [number, number] => [ox + (x - y) * s * 0.866, oy + (x + y) * s * 0.5 - z];
        const quad = (p: [number, number][], fill: string) => {
          c.beginPath();
          c.moveTo(p[0][0], p[0][1]);
          for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
          c.closePath();
          c.fillStyle = fill;
          c.fill();
        };
        const grow = seg(f.t, 0, 3, ease.out);
        // 520 blocks, three faces each, back to front
        for (let y = 0; y < ROWS; y++) {
          for (let x = 0; x < COLS; x++) {
            const wave = 0.5 + 0.5 * Math.sin(x * 0.45 + y * 0.3 - f.t * 1.4);
            const h = grow * (6 + 30 * wave);
            const a = at(x, y, h);
            const b = at(x + 0.86, y, h);
            const d = at(x + 0.86, y + 0.86, h);
            const e = at(x, y + 0.86, h);
            quad([e, d, at(x + 0.86, y + 0.86, 0), at(x, y + 0.86, 0)], left);
            quad([b, d, at(x + 0.86, y + 0.86, 0), at(x + 0.86, y, 0)], right);
            quad([a, b, d, e], wave > 0.86 ? ACCENT : top);
          }
        }
        // forty soft lights, each a fresh gradient (the expensive way, on purpose)
        c.save();
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 40; i++) {
          const x = 200 + ((i * 197) % 1200);
          const y = 160 + ((i * 131) % 400) + 20 * Math.sin(f.t * 0.7 + i);
          const g = c.createRadialGradient(x, y, 0, x, y, 90);
          g.addColorStop(0, rgba(BLUE, 0.16 * grow));
          g.addColorStop(1, rgba(BLUE, 0));
          c.fillStyle = g;
          c.fillRect(x - 90, y - 90, 180, 180);
        }
        c.restore();
        // a full-frame cross-fade layer, as real scenes use between pictures
        layer(c, 0.5 + 0.3 * Math.sin(f.t * 0.6), (g) => {
          g.strokeStyle = LINE;
          g.lineWidth = 2;
          for (let i = 0; i < 12; i++) {
            circle(g, 800, 380, 60 + i * 34 + 10 * Math.sin(f.t * 0.5 + i));
            g.stroke();
          }
        });
        note(c, f, '520 blocks · 40 gradients · 1 layer');
      },
      { seconds: 9 },
    );
  },

  // A touch moment on canvas: the kit widget is HTML above; it changes a value and asks for a frame.
  '2.1': (ctx) => {
    const s = { p: 0, shown: 0 };
    ctx.tl.to(s, { shown: 1, duration: 0.6 }, 0);
    ctx.paint(ground);
    ctx.paint((c, f) => {
      const cx = 800;
      const cy = 330;
      c.globalAlpha = s.shown;
      c.lineCap = 'round';
      c.lineWidth = 26;
      c.strokeStyle = PANEL;
      c.beginPath();
      c.arc(cx, cy, 170, 0.75 * Math.PI, 2.25 * Math.PI);
      c.stroke();
      if (s.p > 0) {
        c.strokeStyle = ACCENT;
        c.beginPath();
        c.arc(cx, cy, 170, 0.75 * Math.PI, lerp(0.75, 2.25, s.p) * Math.PI);
        c.stroke();
      }
      c.font = `600 72px ${SANS}`;
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(`${Math.round(s.p * 100)}%`, cx, cy);
      c.textBaseline = 'alphabetic';
      c.globalAlpha = 1;
      note(c, f, 'the slider is HTML · the dial is canvas');
    });
    ctx.touch(
      scrubber(ctx, {
        x: 400,
        y: 560,
        w: 800,
        onChange: (p) => {
          s.p = p;
          ctx.repaint();
        },
        strings: { hint: 'Drag to turn the dial', aria: 'Turn the dial' },
      }),
    );
  },

  // Pointing at parts of a canvas picture: invisible SVG shapes above it take the pointer.
  '2.2': (ctx) => {
    const { shot, svg, tl } = ctx;
    if (shot.touch?.kind !== 'hover-inspect') return;
    const where: Record<string, { x: number; y: number }> = { circle: { x: 300, y: 330 }, square: { x: 560, y: 330 }, triangle: { x: 820, y: 330 } };
    const names = Object.keys(where);
    const s = { shown: 0, active: -1, lit: [0, 0, 0], seen: [false, false, false] };
    tl.to(s, { shown: 1, duration: 0.6 }, 0);
    ctx.paint(ground);
    ctx.paint((c, f) => {
      c.globalAlpha = s.shown;
      names.forEach((name, i) => {
        const { x, y } = where[name];
        c.beginPath();
        if (name === 'circle') c.arc(x, y, 80, 0, TAU);
        else if (name === 'square') c.rect(x - 76, y - 76, 152, 152);
        else {
          c.moveTo(x, y - 88);
          c.lineTo(x + 92, y + 72);
          c.lineTo(x - 92, y + 72);
          c.closePath();
        }
        c.fillStyle = s.seen[i] ? rgba(ACCENT, 0.16 + 0.84 * s.lit[i]) : PANEL;
        c.strokeStyle = s.active === i ? ACCENT : LINE;
        c.lineWidth = 3;
        c.lineJoin = 'round';
        c.fill();
        c.stroke();
      });
      c.globalAlpha = 1;
      note(c, f, 'canvas picture · invisible svg hit areas');
    });
    // The hit areas: SVG shapes with no paint, in the same stage coordinates as the canvas.
    const targets = Object.fromEntries(names.map((name) => [name, rect(svg, where[name].x - 100, where[name].y - 100, 200, 200, { cls: 'hit' })]));
    ctx.touch(
      hoverInspect(ctx, {
        items: shot.touch.items.map((item) => ({ md: item.md, els: item.targets.map((t) => targets[t]) })),
        card: { x: 1010, y: 230, w: 500 },
        strings: { hint: 'Point at a shape' },
        onInspect: (i) => {
          s.active = i;
          s.seen[i] = true;
          // Highlights are tweens like any other; each frame of the tween asks for a repaint.
          ctx.run(() => {
            s.lit.forEach((_, k) => gsap.to(s.lit, { [k]: k === i ? 1 : 0, duration: 0.2, overwrite: 'auto', onUpdate: ctx.repaint }));
          });
          ctx.repaint();
        },
      }),
    );
  },
};

export const selftest: Topic = { content, scenes };
