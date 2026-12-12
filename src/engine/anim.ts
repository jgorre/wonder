import type { Timeline } from './types';

/**
 * Discrete steps on a timeline. `onStep(n)` is called with how many of `times` have
 * passed, whenever that number changes. Unlike callbacks, it gives the right answer when
 * the timeline is sought or jumped to its end, which the screenshot loop relies on.
 */
export function steps(tl: Timeline, times: number[], onStep: (passed: number) => void) {
  const t0 = times[0] - 0.001;
  const t1 = times[times.length - 1] + 0.001;
  const clock = { t: t0 };
  let last = -1;
  const update = () => {
    let n = 0;
    while (n < times.length && times[n] <= clock.t) n++;
    if (n !== last) {
      last = n;
      onStep(n);
    }
  };
  tl.fromTo(clock, { t: t0 }, { t: t1, duration: t1 - t0, ease: 'none', onUpdate: update }, t0);
  update();
}

/** Times that start at `start` and get closer together (or further apart) by `ratio` each step. */
export function accelerating(start: number, first: number, ratio: number, count: number, min = 0): number[] {
  const out: number[] = [];
  let t = start;
  let gap = first;
  for (let i = 0; i < count; i++) {
    out.push(t);
    t += Math.max(min, gap);
    gap *= ratio;
  }
  return out;
}
