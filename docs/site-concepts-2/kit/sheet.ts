import { canvas } from './page';
import { scene, type SceneName } from './scenes';

/** The six scenes on one sheet, in their gentle loop and fully alive, to look at while making them. */
export function sheet(host: HTMLElement) {
  const [, c] = canvas(host, 0, 0, 1600, 900);
  (['cattle', 'chip', 'bank', 'ranch', 'after', 'sky'] as SceneName[]).forEach((n, i) => {
    for (const live of [0, 1]) c.drawImage(scene(n, 1, live), (i % 3) * 533, Math.floor(i / 3) * 450 + live * 224, 396, 222);
  });
}
