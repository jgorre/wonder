/**
 * The orbs never pop: proves that every out-of-focus orb in the air only ever fades in and
 * out, at the frame's edges and anywhere else.
 *
 *   npm run check:air
 *
 * For each topic's air it follows every far orb through half an hour of film, a sixtieth of a
 * second at a time, and fails if one ever
 *   - gets visibly brighter or dimmer from one frame to the next (a pop),
 *   - moves more than a drift from one frame to the next while it can be seen (a jump),
 *   - can be seen at all while the frame's edge is cutting through it.
 * (How brightly the whole air is lit is a shot's business; a topic's `airAt` limits how fast
 * that may change while the film runs.)
 */
import { AIR, farOrbs, type Air, type AirPreset } from '../src/engine/atmosphere';
import { STAGE_W } from '../src/engine/types';

/** The airs in use: each topic's preset, as its shots set it up. */
const AIRS: { name: string; preset: AirPreset; air: Air }[] = [
  { name: 'chip, chapter 1', preset: AIR.chip, air: { seed: 11, light: [800, 320], reach: 820, clear: [[800, 320, 250]] } },
  { name: 'chip, nothing to keep clear of', preset: AIR.chip, air: { seed: 3, light: [800, 330] } },
  { name: 'chip, light off-centre', preset: AIR.chip, air: { seed: 24, light: [420, 300], clear: [[420, 300, 180], [1100, 380, 220]] } },
  { name: 'bank', preset: AIR.bank, air: { seed: 5, light: [800, 330] } },
  { name: 'cattle drive', preset: AIR.cattle, air: { seed: 7, light: [1250, 260] } },
];

const DT = 1 / 60;
const SECONDS = 1800;
/** The most an orb's strength may change in one frame: a full fade takes well over a second. */
const MAX_FADE = 0.002;
/** The most it may drift in one frame, in stage units. */
const MAX_DRIFT = 0.6;
/** An orb this faint cannot be seen. */
const SEEN = 0.004;

let failures = 0;
for (const { name, preset, air } of AIRS) {
  const problems: string[] = [];
  let prev = farOrbs(preset, air, 0);
  let brightest = 0;
  let fastest = 0;
  for (let step = 1; step <= SECONDS / DT; step++) {
    const life = step * DT;
    const now = farOrbs(preset, air, life);
    now.forEach((o, i) => {
      const p = prev[i];
      const fade = Math.abs(o.a - p.a);
      brightest = Math.max(brightest, o.a);
      fastest = Math.max(fastest, fade);
      const seen = Math.max(o.a, p.a) > SEEN;
      if (fade > MAX_FADE && problems.length < 5) problems.push(`orb ${i} pops at ${life.toFixed(2)} s: ${p.a.toFixed(4)} → ${o.a.toFixed(4)}`);
      if (seen && Math.hypot(o.x - p.x, o.y - p.y) > MAX_DRIFT && problems.length < 5) problems.push(`orb ${i} jumps at ${life.toFixed(2)} s: (${p.x.toFixed(0)}, ${p.y.toFixed(0)}) → (${o.x.toFixed(0)}, ${o.y.toFixed(0)})`);
      if (o.a > SEEN && (o.x < 0 || o.x > STAGE_W) && problems.length < 5) problems.push(`orb ${i} is still visible with its middle past the frame's edge at ${life.toFixed(2)} s (x ${o.x.toFixed(0)}, strength ${o.a.toFixed(4)})`);
    });
    prev = now;
  }
  if (problems.length) {
    failures++;
    console.error(`✗ ${name}`);
    for (const p of problems) console.error(`    ${p}`);
  } else if (prev.length) {
    console.log(`✓ ${name}: ${prev.length} orbs, ${SECONDS / 60} minutes; the fastest any of them fades is ${((fastest / brightest) * 60 * 100).toFixed(1)}% of full strength a second`);
  } else console.log(`✓ ${name}: no orbs`);
}
console.log(failures ? `\n${failures} air(s) have orbs that pop.` : '\nAll good: every orb fades in and out; none pops, jumps or is cut by the edge of the frame.');
process.exit(failures ? 1 : 0);
