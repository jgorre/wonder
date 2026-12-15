/**
 * cattle-drive: the blank production skeleton (process/README.md, "Animatics and production
 * are kept apart"). Every shot is an empty dark canvas that shows its captions at reading pace
 * and plays its Kokoro voice, then waits for → as usual. The touch moments (1.4, 2.5) are stubs
 * that only show their label. Production replaces this file one chapter at a time.
 */
import type { Ctx2D } from '../../../src/engine/canvas';
import type { Scene, ShotContent } from '../../../src/engine/types';
import { readTime, splitSentences } from '../../../src/engine/util';
import { content } from '../content';
import '../look.css';

const BG = '#0b0612';
const INK = 'rgba(255, 241, 226, 0.55)';

const STUB: Record<string, string> = {
  'guess-reveal': 'touch moment · guess-then-reveal',
  'hover-inspect': 'touch moment · hover-to-inspect',
};

function blank(shot: ShotContent): Scene {
  const label = shot.touch ? (STUB[shot.touch.kind] ?? 'touch moment') : '';
  return (ctx) => {
    ctx.look('house');
    let t = 0.4;
    splitSentences(shot.words).forEach((s, i) => {
      ctx.cue(i, t);
      t += readTime(s);
    });
    ctx.paint(
      (c: Ctx2D) => {
        c.fillStyle = BG;
        c.fillRect(0, 0, 1600, 900);
        if (!label) return;
        c.fillStyle = INK;
        c.font = '600 28px sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(label, 800, 320);
      },
      { seconds: t + 1.2 },
    );
  };
}

/** A scene for every shot but the ending card (5.5), which is the engine's. */
export const scenes: Record<string, Scene> = Object.fromEntries(
  content.chapters
    .flatMap((ch) => ch.shots)
    .filter((s) => !s.sources)
    .map((s) => [s.id, blank(s)]),
);
