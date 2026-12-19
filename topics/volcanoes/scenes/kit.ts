/**
 * volcanoes: what every shot shares. All of it is the house kit (src/engine/house-kit),
 * given this topic's content, voice and palette.
 */
import type { Frame } from '../../../src/engine/canvas';
import type { Ctx } from '../../../src/engine/draw';
import { planner, size, tag } from '../../../src/engine/house-kit';
import { content } from '../content';
import { V } from '../look';
import manifest from '../voice/manifest.json';

/** The shot clock, from the narrator's clips. */
export const plan = planner(content, manifest as { shots: Record<string, { seconds: number }[]> });

const SHOTS = new Map(content.chapters.flatMap((ch) => ch.shots).map((s) => [s.id, s]));
/** A shot's label, exactly as the script writes it. */
export const labelOf = (id: string) => SHOTS.get(id)?.label ?? '';

/** A label in the picture: small capitals in the pale of the night. */
export function label(c: Ctx, f: Frame, str: string, x: number, y: number, a = 1, align: CanvasTextAlign = 'center', color = V.dim, px = 15) {
  tag(c, str, x, y, color, a, align, size(f, px, 10.5));
}
