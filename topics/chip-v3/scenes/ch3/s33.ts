/**
 * 3.3: silicon is not alone. Its cell is the one lit place in the periodic table; then six
 * more light. The viewer points at a lit cell to read what that element does in a chip (the
 * words are in the card beside the table; the kit shows them).
 */
import type { Frame } from '../../../../src/engine/canvas';
import { clamp, ease, hexMix, rgba, rr, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, SANS } from '../../../../src/engine/house';
import { CHIP } from '../../look';
import { plan, settle, size, stage, waiting } from '../kit';

export const T33 = plan('3.3', { lead: 0.4, tail: 1.0 });
/** While the shot waits, an element that has been read does not go still: its light goes on, slow and low. */
const wait = waiting();

/** The table: 18 columns, its top-left corner, and the card the element's words appear in. */
export const TABLE = { x: 92, y: 76, pitch: 47, cell: 41 };
export const CARD = { x: 992, y: 150, w: 512 };
export const cellAt = (period: number, group: number) => ({ x: TABLE.x + (group - 1) * TABLE.pitch, y: TABLE.y + (period - 1) * TABLE.pitch });

/** The elements the script lets the viewer look at, in the order they light: symbol, [period, group]. */
export const LIT: [string, [number, number]][] = [
  ['Si', [3, 14]],
  ['Cu', [4, 11]],
  ['Co', [4, 9]],
  ['Ta', [6, 5]],
  ['Hf', [6, 4]],
  ['Au', [6, 11]],
  ['Sn', [5, 14]],
];

/** Every cell of the standard table: [period, group, a real element?]. */
const CELLS: [number, number, boolean][] = (() => {
  const cells: [number, number, boolean][] = [];
  const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const row = (period: number, groups: number[]) => groups.forEach((gr) => cells.push([period, gr, true]));
  row(1, [1, 18]);
  row(2, [1, 2, ...range(13, 18)]);
  row(3, [1, 2, ...range(13, 18)]);
  row(4, range(1, 18));
  row(5, range(1, 18));
  // (in the two long periods, the third column stands for the fifteen set out underneath)
  for (const period of [6, 7]) {
    row(period, [1, 2, ...range(4, 18)]);
    cells.push([period, 3, false]);
  }
  row(8.45, range(3, 17));
  row(9.45, range(3, 17));
  return cells;
})();

/** What the viewer has done: which item is being read, which have been, and each one's light. */
export interface TableState {
  /** Each item's symbols. */
  items: string[][];
  active: number;
  seen: Set<number>;
  level: number[];
  film: number;
}
export const tableState = (items: string[][]): TableState => ({ items, active: -1, seen: new Set(), level: items.map(() => 0), film: -1 });

export function paint33(c: Ctx, f: Frame, s: TableState) {
  const { t } = f;
  const s2 = T33.cues[1];
  const { cell } = TABLE;
  // each item's light eases to where the viewer has put it
  const dt = f.live && s.film >= 0 ? clamp(f.film - s.film, 0, 0.1) : 1;
  s.film = f.film;
  s.level = s.level.map((v, i) => v + ((i === s.active ? 1 : 0) - v) * (1 - Math.exp(-dt * 16)));
  const si = cellAt(...LIT[0][1]);
  const fs = size(f, 18, 11);
  const idle = settle(wait(f), 2);

  stage(c, f, { glow: 0.5 }, () => {
    haze(c, TABLE.x + 9 * TABLE.pitch, TABLE.y + 4.6 * TABLE.pitch, 560, 300, CHIP.blue, 0.07 * seg(t, 0.8, 2.2));
    for (const [period, group, real] of CELLS) {
      const { x, y } = cellAt(period, group);
      const a = seg(t, 0.75 + Math.hypot(x - si.x, y - si.y) / 620, 1.25 + Math.hypot(x - si.x, y - si.y) / 620, ease.out);
      if (a <= 0.003) continue;
      rr(c, x, y, cell, cell, 5);
      if (real) {
        c.fillStyle = rgba(CHIP.mid, 0.3 * a);
        c.fill();
      }
      c.strokeStyle = rgba(CHIP.line, (real ? 0.3 : 0.16) * a);
      c.lineWidth = 1;
      c.stroke();
    }
    LIT.forEach(([symbol, [period, group]], n) => {
      const on = n === 0 ? seg(t, 0.1, 0.7, ease.out) : seg(t, s2 + 0.5 + 0.36 * (n - 1), s2 + 0.95 + 0.36 * (n - 1), ease.out);
      if (on <= 0.003) return;
      const item = s.items.findIndex((symbols) => symbols.includes(symbol));
      const read = item >= 0 ? s.level[item] : 0;
      const seen = item >= 0 && s.seen.has(item);
      const { x, y } = cellAt(period, group);
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      // one not yet looked at beckons; the one being read burns
      const beckon = seen ? 0 : 0.5 + 0.5 * Math.sin(f.film * 2.6 - n * 0.7);
      // (one already read glows on, slower and lower than a beckoning one, so the table is never still)
      const rest = seen ? idle * (1 - read) * (0.5 + 0.5 * Math.sin(f.film * 1.15 - n * 0.9)) : 0;
      const arrive = 1 - seg(on, 0.5, 1);
      glow(c, cx, cy, 46 + 26 * read + 30 * arrive + 8 * rest, CHIP.violet, on * (0.22 + 0.2 * beckon + 0.3 * rest + 0.4 * read + 0.4 * arrive));
      c.save();
      c.translate(cx, cy);
      const grow = 1 + 0.1 * read + 0.12 * arrive;
      c.scale(grow, grow);
      rr(c, -cell / 2, -cell / 2, cell, cell, 5);
      const fill = c.createLinearGradient(0, -cell / 2, 0, cell / 2);
      const warm = Math.min(1, read + 0.28 * rest);
      fill.addColorStop(0, rgba(hexMix(CHIP.hi, CHIP.hot, warm), on));
      fill.addColorStop(1, rgba(hexMix('#34329A', CHIP.pale, warm), on));
      c.fillStyle = fill;
      c.fill();
      c.strokeStyle = rgba(seen && read < 0.5 ? CHIP.line : CHIP.hot, on * (0.6 + 0.3 * beckon + 0.4 * rest + 0.4 * read));
      c.lineWidth = 1.3;
      c.stroke();
      c.font = `600 ${fs}px ${SANS}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = rgba(hexMix(CHIP.ink, CHIP.bg0, read), on);
      c.fillText(symbol, 0, 1);
      c.restore();
    });
  });
}
