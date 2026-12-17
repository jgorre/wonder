import { canvas } from './page';
import { scene, type SceneName } from './scenes';

/** The six scenes on one sheet, to look at while making them. */
export function sheet(host: HTMLElement) {
  const [, c] = canvas(host, 0, 0, 1600, 900);
  (['cattle', 'chip', 'bank', 'ranch', 'after', 'sky'] as SceneName[]).forEach((n, i) => {
    c.drawImage(scene(n, 1), (i % 3) * 533, Math.floor(i / 3) * 450, 530, 298);
    c.drawImage(scene(n, 1), 700, 340, 200, 148 * 2, (i % 3) * 533, Math.floor(i / 3) * 450 + 300, 100, 148);
  });
}
