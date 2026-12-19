/**
 * 2.2: to an AI, your question is a list of numbers. The question from 1.1 becomes a column
 * of numbers; a second column arrives beside it; pair by pair they multiply, and the results
 * run into one sum, out of which comes a word of the answer. Then again, faster, for the next.
 *
 * The numbers are small made-up ones (the sums on screen are their real sums): they stand for
 * "a list of numbers", and are listed in topics/chip/checks/onscreen-facts.md.
 */
import type { Frame } from '../../../../src/engine/canvas';
import { ease, lerp, seg, type Ctx } from '../../../../src/engine/draw';
import { glow, haze, tag } from '../../../../src/engine/house';
import { CHIP } from '../../look';
import { CHAT } from '../../parts';
import { figures, plan, serif, size, stage, waiting } from '../kit';
import { pill } from '../symbols';

export const T22 = plan('2.2', { lead: 0.3, tail: 1.3 });

const A = [0.2, -1.3, 0.8, 0.5, -0.4, 1.1];
const B = [
  [1.4, 0.3, -0.6, 0.9, 1.2, -0.2],
  [0.7, -1.1, 0.4, 1.3, -0.5, 0.6],
];
const WORDS = CHAT.answer.split(' ').slice(0, 2);
const show = (n: number, digits = 1) => n.toFixed(digits).replace('-', '−');
/** The running sum after each pair, for each pass. */
const SUMS = B.map((b) => A.reduce<number[]>((sums, a, i) => [...sums, (sums[i - 1] ?? 0) + a * b[i]], []));

const AX = 404;
const BX = 624;
const rowY = (i: number) => 126 + i * 74;
const SUM: [number, number] = [968, 318];
const OUT: [number, number] = [1288, 318];
/**
 * While the shot waits, the work goes on: pair after pair flares, its product runs to the sum,
 * and the sum hands on to the answer. The same sums, at an easy pace, round and round. Every
 * light in a round comes from nothing and goes back to nothing, so no round has a start to see.
 */
const AGAIN = { from: 0.3, each: 0.5, flight: 1.05, hand: 3.75, period: 5.6 };
const wait = waiting();

export function paint22(c: Ctx, f: Frame) {
  const { t } = f;
  const T = T22;
  const s2 = T.cues[1];
  /** The two passes: when each starts, and how long a pair takes. */
  const passes = [
    { from: s2 + 1.5, each: 0.56 },
    { from: s2 + 5.75, each: 0.17 },
  ];
  const word = [passes[0].from + 6.1 * passes[0].each + 0.35, passes[1].from + 6.7 * passes[1].each + 0.25];
  const swap = seg(t, passes[1].from - 0.5, passes[1].from - 0.1, ease.io);
  const pass = t < passes[1].from - 0.3 ? 0 : 1;
  const fs = size(f, 27, 11.5);
  const num = size(f, 38, 12);
  const melt = seg(t, 1.0, 2.2, ease.io);
  const others = seg(t, s2 + 0.1, s2 + 1.1, ease.out);
  const w = wait(f);
  /** Where the round that is going on now has got to, in seconds (less than 0: none yet). */
  const round = w > AGAIN.from ? (w - AGAIN.from) % AGAIN.period : -1;

  stage(c, f, { glow: 0.55 }, () => {
    // the question, as it was asked: it drifts to the left and comes apart into numbers
    if (melt < 1) {
      c.save();
      c.translate(lerp(800, AX, melt), lerp(300, 300, melt));
      const s = 1 - 0.25 * melt;
      c.scale(s, s);
      pill(c, CHAT.question, fs, 'ask', 1 - seg(melt, 0.35, 0.95), 1 - seg(melt, 0.2, 0.6));
      c.restore();
    }
    tag(c, 'your question', AX, 66, CHIP.pale, 0.75 * seg(t, 2.0, 2.7), 'center', size(f, 13, 10));
    tag(c, 'billions of others', BX + 8, 66, CHIP.pale, 0.75 * others, 'center', size(f, 13, 10));

    // how far through the pairs each pass is
    const done = passes.map((p) => (t - p.from) / p.each);
    A.forEach((a, i) => {
      const y = rowY(i);
      const born = seg(t, 1.25 + i * 0.09, 2.05 + i * 0.09, ease.out);
      if (born <= 0) return;
      // this pair's moment: both numbers flare, and their product leaves for the sum
      const d = done[pass] - i;
      const mine = round - i * AGAIN.each;
      const again = round < 0 || mine < 0 ? 0 : 0.85 * (mine < 0.3 ? ease.out(mine / 0.3) : Math.max(0, 1 - (mine - 0.3) / 1.2));
      const hot = Math.max(again, d < 0 ? 0 : d < 0.35 ? ease.out(d / 0.35) : Math.max(0, 1 - (d - 0.35) / 1.3));
      const used = pass === 1 || d > 0 ? 1 : 0;
      const ink = 0.62 + 0.38 * hot;
      const from = lerp(300, y, ease.out(born));
      figures(c, show(a), AX + 36, from + num * 0.35, num, hot > 0.4 ? CHIP.hot : CHIP.pale, born * ink, 'right');
      if (hot > 0) glow(c, AX, y, 70, CHIP.violet, 0.3 * hot);
      if (others > 0) {
        const mine = seg(others, i * 0.1, 0.5 + i * 0.1);
        c.save();
        c.globalAlpha = mine;
        figures(c, '×', (AX + BX) / 2 + 26, y + num * 0.3, num * 0.72, CHIP.line, 0.5 + 0.5 * hot);
        // the others change between the passes: there are billions of them
        if (swap < 1) figures(c, show(B[0][i]), BX + 60, y + num * 0.35, num, hot > 0.4 ? CHIP.hot : CHIP.pale, ink * (1 - swap), 'right');
        if (swap > 0) figures(c, show(B[1][i]), BX + 60, y + num * 0.35 - 10 * (1 - swap), num, hot > 0.4 && pass === 1 ? CHIP.hot : CHIP.pale, ink * swap, 'right');
        if (hot > 0) glow(c, BX + 20, y, 70, CHIP.violet, 0.3 * hot);
        c.restore();
      }
      // the product: a light that runs to the sum
      const go = round < 0 ? seg(d, 0.25, 1.0 + (pass === 0 ? 0.25 : 0.9), ease.io) : seg(mine, 0.15, AGAIN.flight, ease.io);
      if (go > 0 && go < 1 && used) {
        const x = lerp(BX + 90, SUM[0] - 70, go);
        const py = lerp(y, SUM[1], ease.in(go));
        glow(c, x, py, 34, CHIP.violet, 0.7 * Math.sin(Math.PI * go) ** 0.6);
        glow(c, x, py, 11, CHIP.hot, Math.sin(Math.PI * go) ** 0.6);
      }
    });

    // the sum: it counts as each product lands
    const landed = Math.max(0, Math.min(6, Math.floor(done[pass] - (pass === 0 ? 1.1 : 1.7))));
    const sumOn = seg(t, passes[0].from - 0.2, passes[0].from + 0.5, ease.out) * (1 - 0.0);
    if (sumOn > 0) {
      const dl = done[pass] - (pass === 0 ? 1.1 : 1.7);
      // (in a round, it takes each product as it lands)
      const since = round < 0 ? -1 : (round - AGAIN.flight) % AGAIN.each;
      const taking = round >= AGAIN.flight && round < AGAIN.flight + 6 * AGAIN.each ? 0.8 * Math.max(0, 1 - since * 2.6) * seg(since, 0, 0.06) : 0;
      const beat = Math.max(taking, dl > 0 && dl < 6.6 ? Math.max(0, 1 - (dl % 1) * 2.2) : 0);
      haze(c, SUM[0], SUM[1], 200, 130, CHIP.violet, sumOn * (0.14 + 0.2 * beat));
      const value = landed > 0 ? SUMS[pass][landed - 1] : 0;
      const fresh = pass === 1 && done[1] < 1.7 ? 1 - seg(t, passes[1].from - 0.5, passes[1].from - 0.15) : 1;
      figures(c, '+', SUM[0] - 112, SUM[1] + 18, size(f, 40, 12), CHIP.line, 0.8 * sumOn, 'center', 400);
      serif(c, show(pass === 1 && done[1] < 1.7 ? SUMS[0][5] : value, 2), SUM[0] + 14, SUM[1] + 22, size(f, 64, 16), CHIP.ink, sumOn * (pass === 1 && done[1] < 1.7 ? fresh : 1));
    }

    // a word of the answer comes out; then the next
    const first = seg(t, word[0], word[0] + 0.5, ease.back);
    const second = seg(t, word[1], word[1] + 0.4, ease.out);
    if (first > 0) {
      // (in a round, the answer takes what the sum hands it)
      const handed = round < 0 ? 0 : 0.7 * seg(round, AGAIN.hand + 0.4, AGAIN.hand + 0.6, ease.out) * (1 - seg(round, AGAIN.hand + 0.6, AGAIN.hand + 1.7, ease.io));
      const flash = (1 - seg(t, word[0], word[0] + 1.1)) + (second > 0 ? 1 - seg(t, word[1], word[1] + 1.0) : 0) + handed;
      haze(c, OUT[0], OUT[1], 240, 120, CHIP.violet, 0.16 + 0.3 * flash);
      c.save();
      c.translate(OUT[0], OUT[1]);
      c.scale(0.6 + 0.4 * first, 0.6 + 0.4 * first);
      pill(c, second > 0.5 ? `${WORDS[0]} ${WORDS[1]}` : WORDS[0], fs, 'answer', Math.min(1, first * 1.5));
      c.restore();
      // the light that carries it from the sum
      const carry = round < 0 ? seg(t, word[0] - 0.4, word[0] + 0.1, ease.io) : seg(round, AGAIN.hand, AGAIN.hand + 0.55, ease.io);
      if (carry > 0 && carry < 1) glow(c, lerp(SUM[0] + 110, OUT[0] - 100, carry), SUM[1], 26, CHIP.hot, Math.sin(Math.PI * carry));
    }
  });
}
