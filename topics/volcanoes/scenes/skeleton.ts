/**
 * volcanoes: the blank production skeleton (process/README.md, "Animatics and production are
 * kept apart"). Every shot is an empty dark canvas with its captions and its voice. Production
 * replaces it a chapter at a time; it stays only as the fallback behind the real scenes.
 */
import type { Scene, ShotContent } from '../../../src/engine/types';
import { content } from '../content';
import '../look.css';
import { clock, say } from './timing';

const blank = (shot: ShotContent): Scene => (ctx) => {
  ctx.look('house');
  const k = clock(shot.id, 0.6, [], 1);
  ctx.paint((c) => {
    c.fillStyle = '#050b18';
    c.fillRect(0, 0, 1600, 900);
  }, { seconds: k.seconds });
  say(ctx, k);
};

export const scenes: Record<string, Scene> = Object.fromEntries(
  content.chapters.flatMap((ch) => ch.shots).filter((s) => !s.sources).map((s) => [s.id, blank(s)]),
);
