/**
 * "One horizon": the wall is a single panorama. Every topic is a slit onto its own film at full
 * size, and every film stands on the same horizon, so the line runs unbroken from world to world.
 * Opening a topic is the slit sliding open: the picture in it never scales and never moves.
 */
import { DISPLAY, HALF, SANS, canvas, el, px } from '../kit/page';
import { HZ, NOTE, QUESTIONS, ease, grain, lerp, scene, type SceneName } from '../kit/scenes';

const DARK = '7,5,12';
const GAP = 8;
const END = 846;
const DPR = 2;

interface Slit {
  name: SceneName;
  x: number;
  w: number;
  /** How far the picture is slid sideways, so its subject stands in the slit. 0 is the shot as it is. */
  slide: number;
  size: number;
  a: number;
}

function wall(host: HTMLElement, slits: Slit[], o: { words: number; chrome: number; dim: number; hair: number }) {
  host.style.background = `rgb(${DARK})`;
  const [, c] = canvas(host, 0, 0, 1600, 900);
  c.fillStyle = `rgb(${DARK})`;
  c.fillRect(0, 0, 1600, 900);
  for (const s of slits) {
    const cv = scene(s.name, DPR);
    c.save();
    c.beginPath();
    c.rect(s.x, 0, s.w, END + 54);
    c.clip();
    c.drawImage(cv, s.slide, 0, 1600, 900);
    if (s.name !== 'cattle' && o.dim > 0) {
      // (multiplied, so a colour goes down as itself and not through grey)
      const q = 1 - o.dim;
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = `rgb(${255 * q},${225 * q},${245 * q})`;
      c.fillRect(s.x, 0, s.w, 900);
      c.globalCompositeOperation = 'source-over';
    }
    // each world's ground falls to the wall's own dark, where the words stand
    const g = c.createLinearGradient(0, 600, 0, 770);
    g.addColorStop(0, `rgba(${DARK},0)`);
    g.addColorStop(0.5, `rgba(${DARK},0.74)`);
    g.addColorStop(1, `rgba(${DARK},1)`);
    c.globalAlpha = s.name === 'cattle' ? s.a : 1;
    c.fillStyle = g;
    c.fillRect(s.x, 590, s.w, 310);
    c.globalAlpha = 1;
    // and its sky to the same dark at the very top, for the name
    const top = c.createLinearGradient(0, 0, 0, 150);
    top.addColorStop(0, `rgba(${DARK},0.62)`);
    top.addColorStop(1, `rgba(${DARK},0)`);
    c.globalAlpha = s.name === 'cattle' ? s.a : 1;
    c.fillStyle = top;
    c.fillRect(s.x, 0, s.w, 150);
    c.restore();
  }
  // the one line they share
  c.globalCompositeOperation = 'lighter';
  const line = c.createLinearGradient(0, 0, 1600, 0);
  line.addColorStop(0, 'rgba(255,226,190,0)');
  line.addColorStop(0.2, `rgba(255,226,190,${o.hair})`);
  line.addColorStop(0.8, `rgba(255,226,190,${o.hair})`);
  line.addColorStop(1, 'rgba(255,226,190,0)');
  c.fillStyle = line;
  c.fillRect(0, HZ - 0.5, 1600, 1);
  c.globalCompositeOperation = 'source-over';

  for (const s of slits) {
    const big = s.name === 'cattle';
    const pad = big ? 30 : 17;
    el(
      host,
      {
        left: px(s.x + pad),
        top: px(big ? 692 : 695),
        width: px(s.w - pad * (big ? 2 : 1.3)),
        font: `${big ? 420 : 430} ${s.size}px/${big ? 1.04 : 1.14} ${DISPLAY}`,
        letterSpacing: big ? '-0.018em' : '-0.008em',
        color: '#fff3e4',
        opacity: String(big ? o.words : o.words * o.chrome),
        textWrap: 'balance',
        whiteSpace: 'pre-line',
      },
      QUESTIONS[s.name],
    );
  }
  name(host, o.chrome);
}

function name(host: HTMLElement, a: number) {
  el(host, { left: '40px', top: '30px', font: `480 27px/1 ${DISPLAY}`, letterSpacing: '-0.01em', color: '#fff3e4', opacity: String(a) }, 'iWonder');
  el(host, { left: '0', width: '1600px', top: '866px', textAlign: 'center', font: `450 13.5px/1 ${SANS}`, letterSpacing: '0.015em', color: '#a89a9c', opacity: String(a) }, NOTE);
}

const L = 588;
const R = 1212;
function row(open: number): Slit[] {
  const l = lerp(L, 0, open);
  const r = lerp(R, 1600, open);
  const left = (L - GAP * 3) / 3;
  const right = (1600 - R - GAP * 2) / 2;
  const out: Slit[] = [{ name: 'cattle', x: l, w: r - l, slide: 0, size: 50, a: 1 - open }];
  (['bank', 'sky', 'chip'] as SceneName[]).forEach((n, i) => {
    const x = l - (3 - i) * (left + GAP);
    out.push({ name: n, x, w: left, slide: x + left / 2 - { bank: 836, sky: 822, chip: 800 }[n as 'bank'], size: 25, a: 1 });
  });
  (['ranch', 'after'] as SceneName[]).forEach((n, i) => {
    const x = r + GAP + i * (right + GAP);
    out.push({ name: n, x, w: right, slide: x + right / 2 - { ranch: 812, after: 800 }[n as 'ranch'], size: 25, a: 1 });
  });
  return out;
}

/** One topic: a single opening in the dark, and the horizon running on through the wall from it. */
export function one(host: HTMLElement) {
  const x = 404;
  const w = 792;
  wall(host, [{ name: 'cattle', x, w, slide: 0, size: 0, a: 1 }], { words: 0, chrome: 1, dim: 0, hair: 0.5 });
  const c = host.querySelector('canvas')!.getContext('2d')!;
  // its light lies on the wall to either side: the same picture, with nothing left of it but its colour
  const pic = scene('cattle', DPR);
  const spill = document.createElement('canvas');
  spill.width = 1600;
  spill.height = 900;
  const g = spill.getContext('2d')!;
  g.filter = 'blur(38px) saturate(1.2)';
  g.drawImage(pic, x * DPR, 0, 60, 900 * DPR, x - 420, 0, 420, 900);
  g.drawImage(pic, (x + w) * DPR - 60, 0, 60, 900 * DPR, x + w, 0, 420, 900);
  g.filter = 'none';
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createLinearGradient(0, 0, 1600, 0);
  for (let i = 0; i <= 10; i++) {
    const a = 0.36 * (i / 10) ** 2.4;
    fade.addColorStop((x * i) / 10 / 1600, `rgba(0,0,0,${a})`);
    fade.addColorStop(1 - ((1600 - x - w) * i) / 10 / 1600, `rgba(0,0,0,${a})`);
  }
  g.fillStyle = fade;
  g.fillRect(0, 0, 1600, 900);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(255,112,52,0.72)';
  g.fillRect(0, 0, 1600, 900);
  g.globalCompositeOperation = 'destination-in';
  const low = g.createLinearGradient(0, 120, 0, 720);
  for (const [u, a] of [[0, 0], [0.4, 0.55], [0.68, 1], [0.8, 0.4], [1, 0]]) low.addColorStop(u, `rgba(0,0,0,${a})`);
  g.fillStyle = low;
  g.fillRect(0, 0, 1600, 900);
  c.save();
  c.beginPath();
  c.rect(0, 0, x, 900);
  c.rect(x + w, 0, 1600 - x - w, 900);
  c.clip();
  c.globalCompositeOperation = 'lighter';
  c.drawImage(spill, 0, 0);
  c.restore();
  grain(c);
  el(host, { left: '200px', width: '1200px', top: '702px', textAlign: 'center', font: `400 62px/1.04 ${DISPLAY}`, letterSpacing: '-0.02em', color: '#fff3e4', whiteSpace: 'pre-line' }, 'How did a dozen riders walk\n3,000 half-wild cattle 800 miles?');
}

export function six(host: HTMLElement) {
  wall(host, row(0), { words: 1, chrome: 1, dim: 0, hair: 0.35 });
}

export function expand(host: HTMLElement) {
  const u = ease.sine(HALF);
  wall(host, row(u), { words: 0.42, chrome: 0.35, dim: 0.52, hair: 0.2 });
}
