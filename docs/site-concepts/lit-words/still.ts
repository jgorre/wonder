/**
 * "Lit words": there are no boxes. The wall is dark, and the question itself is the window: its
 * letters are cut out of the dark, and what shows through them is the sky of that topic's scene.
 * They stand on the scene's horizon, and the scene goes about its life at their feet. Opening a
 * topic is the dark between the letters lifting, until the question has become its own sky.
 */
import { DISPLAY, DPR, HALF, SANS, canvas, el } from '../kit/page';
import { HZ, NOTE, grain, lerp, scene, type SceneName } from '../kit/scenes';

const DARK = '8,6,14';
type C = CanvasRenderingContext2D;

interface Words {
  name: SceneName;
  /** Where the picture stands: its left edge and its horizon on the page, and its size. */
  x: number;
  hz: number;
  s: number;
  lines: string[];
  size: number;
  /** The left edge of the words. */
  tx: number;
  /** The part of the page that is this topic's. */
  from: number;
  to: number;
  /** Where the dark is thin enough to see what stands beside the words (page units): middle and reach. */
  clear?: [x: number, y: number, rx: number, ry: number];
  /** How much light the letters are given over the sky's own, and the colour of what is added at the top of it. */
  lift: number;
  tint: [number, number, number];
  /** How far below the horizon its ground runs on before the dark. */
  ground: number;
}

const layer = (): [HTMLCanvasElement, C] => {
  const cv = document.createElement('canvas');
  cv.width = 1600 * DPR;
  cv.height = 900 * DPR;
  const c = cv.getContext('2d')!;
  c.scale(DPR, DPR);
  return [cv, c];
};

function type(c: C, w: Words, grow = 1) {
  c.font = `640 ${w.size}px ${DISPLAY}`;
  c.letterSpacing = `${-w.size * 0.024}px`;
  c.textBaseline = 'alphabetic';
  const lead = w.size * 0.95;
  w.lines.forEach((line, i) => {
    const y = w.hz - (w.lines.length - 1 - i) * lead - w.size * 0.035;
    c.fillText(line, w.tx, y);
    if (grow > 1) {
      c.lineJoin = 'miter';
      c.miterLimit = 3;
      c.lineWidth = w.size * (grow - 1);
      c.strokeText(line, w.tx, y);
    }
  });
}

/** One question and its scene. `open` 0 is the wall, 1 is the shot. */
function words(out: C, w: Words, a = 1, open = 0) {
  const pic = scene(w.name, Math.min(DPR, Math.max(0.6, w.s * DPR)));
  const place = (c: C) => c.drawImage(pic, w.x, w.hz - HZ * w.s, 1600 * w.s, 900 * w.s);
  const span = w.to - w.from;

  // the ground, and whatever stands clear of the words: soft at its sides, no edge anywhere
  const [gcv, g] = layer();
  place(g);
  if (w.name === 'cattle') {
    // the dark over the sky is a warm one, multiplied: a yellow goes down through amber, not olive
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = open > 0 ? `rgb(${lerp(0, 255, open ** 0.95)},${lerp(0, 255, open ** 1.65)},${lerp(0, 255, open ** 1.75)})` : 'rgb(255,130,96)';
    g.fillRect(0, 0, 1600, w.hz - 0.5);
  }
  g.globalCompositeOperation = 'destination-in';
  const [mcv, m] = layer();
  const down = m.createLinearGradient(0, w.hz, 0, w.hz + w.ground);
  down.addColorStop(0, 'rgba(0,0,0,1)');
  down.addColorStop(0.45, 'rgba(0,0,0,0.9)');
  down.addColorStop(1, 'rgba(0,0,0,0)');
  m.fillStyle = down;
  m.fillRect(0, w.hz - 0.5, 1600, 900);
  // the sky behind the letters, all but gone
  m.fillStyle = `rgba(0,0,0,${lerp(0.075, 1, Math.min(1, open * 2))})`;
  m.fillRect(0, 0, 1600, w.hz - 0.5);
  if (w.clear) {
    const [x, y, rx, ry] = w.clear;
    m.save();
    m.beginPath();
    m.rect(0, 0, 1600, w.hz - 0.5);
    m.clip();
    m.translate(x, y);
    m.scale(rx, ry);
    const r = m.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (let i = 0; i <= 12; i++) r.addColorStop(i / 12, `rgba(0,0,0,${(1 - (i / 12) ** 2) ** 1.2})`);
    m.fillStyle = r;
    m.fillRect(-1, -1, 2, 2);
    m.restore();
  }
  if (open < 1) {
    // (an edge is soft while it is on the page, and gone once the picture has grown past it)
    const [l0, r0] = [w.from > 0 ? 0 : open, w.to < 1600 ? 0 : open];
    const t0 = w.hz - HZ * w.s > 0 ? 0 : open;
    m.globalCompositeOperation = 'destination-in';
    const side = m.createLinearGradient(w.from, 0, w.to, 0);
    const soft = Math.min(0.3, 74 / span);
    side.addColorStop(0, `rgba(0,0,0,${l0})`);
    side.addColorStop(soft, 'rgba(0,0,0,1)');
    side.addColorStop(1 - soft, 'rgba(0,0,0,1)');
    side.addColorStop(1, `rgba(0,0,0,${r0})`);
    m.fillStyle = side;
    m.fillRect(0, 0, 1600, 900);
    const up = m.createLinearGradient(0, w.hz - HZ * w.s, 0, w.hz - HZ * w.s * 0.8);
    up.addColorStop(0, `rgba(0,0,0,${t0})`);
    up.addColorStop(1, 'rgba(0,0,0,1)');
    m.fillStyle = up;
    m.fillRect(0, 0, 1600, 900);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(mcv, 0, 0);

  // the letters: the same picture, seen clearly
  const [lcv, l] = layer();
  l.fillStyle = l.strokeStyle = '#000';
  type(l, w, 1 + open * 0.03);
  l.globalCompositeOperation = 'source-in';
  l.filter = `brightness(${lerp(w.lift, 1, open)})`;
  if (w.name === 'cattle') place(l);
  // (a small question is filled with its sky alone, drawn down behind the whole of its letters)
  else l.drawImage(pic, 0, 0, pic.width, ((HZ - 66) / 900) * pic.height, Math.min(w.x, w.tx - 24), w.hz - HZ * w.s, 1600 * w.s, HZ * w.s + w.size * 0.3);
  l.filter = 'none';
  // the top of a sky is dark: the words there are given light, until the dark has lifted
  const first = w.hz - w.lines.length * w.size * 0.95;
  const more = l.createLinearGradient(0, first, 0, w.hz);
  const [r, gr, b] = w.tint;
  more.addColorStop(0, `rgba(${r},${gr},${b},${0.85 * (1 - open)})`);
  const rest = w.name === 'cattle' ? 0 : 0.5;
  more.addColorStop(0.45, `rgba(${r},${gr},${b},${Math.max(0.42, rest) * (1 - open)})`);
  more.addColorStop(1, `rgba(${r},${gr},${b},${rest})`);
  // (screened on a copy, so it lands on the letters and not between them)
  const [tcv, tc] = layer();
  tc.setTransform(1, 0, 0, 1, 0, 0);
  tc.drawImage(lcv, 0, 0);
  tc.setTransform(DPR, 0, 0, DPR, 0, 0);
  tc.globalCompositeOperation = 'source-in';
  tc.fillStyle = more;
  tc.fillRect(0, 0, 1600, 900);
  l.globalCompositeOperation = 'screen';
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.drawImage(tcv, 0, 0);

  out.save();
  out.setTransform(1, 0, 0, 1, 0, 0);
  out.globalAlpha = a;
  out.drawImage(gcv, 0, 0);
  // their light in the air, and on the ground in front of them
  out.globalCompositeOperation = 'lighter';
  for (const [r, q] of [[0.5, 0.34], [0.14, 0.3]]) {
    // (a yellow light spills warm: left as it is, it goes olive in the dark)
    out.filter = `blur(${w.size * r * DPR}px)${w.name === 'cattle' ? ' sepia(0.5) hue-rotate(-22deg) saturate(1.7)' : ''}`;
    out.globalAlpha = a * q * (1 - open * 0.7);
    out.drawImage(lcv, 0, 0);
  }
  out.filter = 'none';
  out.globalCompositeOperation = 'source-over';
  out.globalAlpha = a;
  out.drawImage(lcv, 0, 0);
  out.restore();
}

function page(host: HTMLElement, chrome = 1): C {
  host.style.background = `rgb(${DARK})`;
  const [, c] = canvas(host, 0, 0, 1600, 900);
  c.fillStyle = `rgb(${DARK})`;
  c.fillRect(0, 0, 1600, 900);
  el(host, { left: '64px', top: '40px', font: `480 27px/1 ${DISPLAY}`, letterSpacing: '-0.01em', color: '#f6e9dc', opacity: String(chrome) }, 'iWonder');
  el(host, { left: '0', width: '1600px', top: '862px', textAlign: 'center', font: `450 13.5px/1 ${SANS}`, letterSpacing: '0.015em', color: '#94888f', opacity: chrome < 1 ? '0' : '1' }, NOTE);
  return c;
}

const CATTLE = ['How did a dozen riders', 'walk 3,000 half-wild', 'cattle 800 miles?'];
const ALONE: Words = { name: 'cattle', x: 0, hz: HZ, s: 1, lines: CATTLE, size: 127, tx: 128, from: -200, to: 1800, lift: 1.1, tint: [196, 92, 120], ground: 300 };
const FEATURED: Words = { name: 'cattle', x: 34, hz: 446, s: 0.655, lines: CATTLE, size: 94, tx: 62, from: 34, to: 1082, lift: 1.1, tint: [196, 92, 120], ground: 205 };

/** A small question: its words on the left, what it is about standing on the right, one horizon under both. */
const small = (name: SceneName, x: number, hz: number, w: number, s: number, lines: string[], at: number, sx: number, clear: [number, number, number, number], lift: number, tint: [number, number, number]): Words => ({
  name,
  x: x + at - sx * s,
  hz,
  s,
  lines,
  size: 40,
  tx: x,
  from: Math.max(x - 60, x + at - sx * s),
  to: Math.min(x + w + 40, x + at + (1600 - sx) * s),
  clear: [x + at + clear[0], hz - clear[1], clear[2], clear[3]],
  lift,
  tint,
  ground: 96,
});
const REST: Words[] = [
  small('sky', 1180, 262, 370, 0.5, ['Why is', 'the sky', 'blue?'], 250, 800, [16, 120, 175, 215], 1.1, [60, 110, 190]),
  small('chip', 1180, 524, 380, 0.38, ['How does', 'the chip that', 'powers AI', 'get made?'], 296, 800, [0, 70, 100, 190], 2.3, [128, 110, 255]),
  small('bank', 62, 768, 440, 0.48, ['How does', 'a bank', 'actually', 'work?'], 272, 800, [8, 56, 170, 150], 2.1, [70, 190, 130]),
  small('ranch', 580, 768, 440, 0.46, ['How does', 'a ranch make', 'money?'], 330, 842, [0, 70, 165, 175], 1.15, [140, 130, 70]),
  small('after', 1100, 768, 470, 0.46, ['What happens', 'to a chip after', 'it leaves the', 'factory?'], 372, 800, [0, 80, 170, 140], 1.8, [60, 190, 200]),
];

export function one(host: HTMLElement) {
  const c = page(host);
  words(c, ALONE);
  grain(c);
}

export function six(host: HTMLElement) {
  const c = page(host);
  for (const w of REST) words(c, w);
  words(c, FEATURED);
  grain(c);
}

/**
 * Half way. The growing leads and the light follows: the scene is most of the way to the shot's own
 * size and place, the other questions are on their way out past the edges, and the dark between the
 * letters is half gone.
 */
export function expand(host: HTMLElement) {
  const c = page(host, 0.3);
  const u = 0.74;
  for (const w of REST) {
    const [dx, dy] = w.hz > 700 ? [w.x > 700 ? 210 : w.tx > 400 ? 0 : -150, 190] : [330, w.hz < 300 ? -60 : 20];
    const clear = w.clear && ([w.clear[0] + dx, w.clear[1] + dy, w.clear[2], w.clear[3]] as Words['clear']);
    words(c, { ...w, x: w.x + dx, tx: w.tx + dx, from: w.from + dx, to: w.to + dx, hz: w.hz + dy, clear }, 0.45);
  }
  const s = lerp(FEATURED.s, 1, u);
  const big = s / FEATURED.s;
  const x = lerp(FEATURED.x, 0, u);
  words(
    c,
    { ...FEATURED, s, x, hz: lerp(FEATURED.hz, HZ, u), size: FEATURED.size * big, tx: x + (FEATURED.tx - FEATURED.x) * big, from: x, to: x + 1600 * s, ground: 300 * s },
    1,
    HALF,
  );
  grain(c);
}
