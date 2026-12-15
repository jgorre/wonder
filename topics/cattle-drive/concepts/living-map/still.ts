/**
 * Concept 3, "The living map": the whole film is one sheet, a surveyor's map of 1867 engraved
 * in pale ink on the dark canvas, and the herd is the only thing on it that is alive. The camera
 * never cuts: it tilts and glides over the sheet from Texas to Kansas. Lettering and line do the
 * explaining; the cattle are flat cut-outs in every longhorn colour.
 *
 *   npx tsx scripts/draw.ts topics/cattle-drive/concepts/living-map/still.ts hero topics/cattle-drive/concepts/living-map/1.1-hero.png
 *   npx tsx scripts/draw.ts topics/cattle-drive/concepts/living-map/still.ts herd topics/cattle-drive/concepts/living-map/overhead-herd.png
 */
import { TAU, clamp, lerp, offscreen, prng, type Ctx } from '../../../../src/engine/draw';
import { caption, grain, herdAlong, horseTopBody, horseTopTail, riderSide, steerSide, steerSideRim, steerTopBody, steerTopHead, trail } from '../kit';

const SCRIM: [number, number, number] = [11, 6, 18];
const INK = '201,166,160';
const GOLD = '255,197,138';
const SANS = "'Instrument Sans Variable', 'Sora Variable', sans-serif";
const SERIF = "'Newsreader Variable', Georgia, serif";
const HIDES = ['#8f3f20', '#a8522a', '#5c2a1a', '#c08a55', '#e2c79b', '#3b241d', '#b5642f', '#f1e4c9', '#7a3219', '#d0a26c'];
const BONE = '#fff4dc';

function glow(c: Ctx, x: number, y: number, r: number, rgb: string, a: number, squash = 1) {
  c.save();
  c.translate(x, y);
  c.scale(1, squash);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.5, `rgba(${rgb},${a * 0.3})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
}

/** Contour rings round a rise: the same wobble on every ring, fading outward, as contours nest. */
function rise(rand: () => number, cx: number, cy: number, r0: number, rings: number, gap: number): [number, number][][] {
  const p1 = rand() * TAU;
  const p2 = rand() * TAU;
  const p3 = rand() * TAU;
  const out: [number, number][][] = [];
  for (let k = 0; k < rings; k++) {
    const r = r0 + k * gap * (1 + k * 0.08);
    const pts: [number, number][] = [];
    for (let i = 0; i <= 120; i++) {
      const a = (i / 120) * TAU;
      const w = 1 + 0.2 * Math.sin(2 * a + p1) + 0.11 * Math.sin(3 * a + p2 + k * 0.12) + 0.05 * Math.sin(5 * a + p3);
      pts.push([cx + Math.cos(a) * r * w * 1.25, cy + Math.sin(a) * r * w * 0.8]);
    }
    out.push(pts);
  }
  return out;
}

function label(c: Ctx, text: string, x: number, y: number, size: number, rgb: string, a: number, align: CanvasTextAlign = 'left') {
  c.font = `600 ${size}px ${SANS}`;
  c.letterSpacing = `${size * 0.22}px`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = `rgba(${rgb},${a})`;
  c.fillText(text, x, y);
  c.letterSpacing = '0px';
}

// ------------------------------------------------------------------ 1.1, the hero frame

export function hero(c: Ctx) {
  const HZ = 318;
  const F = 900;
  const CAM = 300;
  const SUNX = 1130;
  const rand = prng(31);
  /** A point on the sheet (x across, z away from us) to the screen. */
  const P = (x: number, z: number): [number, number, number] => [800 + (F * x) / z, HZ + (F * CAM) / z, F / z];

  // above the sheet: dark, and one low light at its far edge
  const sky = c.createLinearGradient(0, 0, 0, HZ);
  sky.addColorStop(0, '#090410');
  sky.addColorStop(1, '#1f0d20');
  c.fillStyle = sky;
  c.fillRect(0, 0, 1600, HZ);
  const land = c.createLinearGradient(0, HZ, 0, 900);
  land.addColorStop(0, '#2a1322');
  land.addColorStop(0.25, '#1a0c1d');
  land.addColorStop(1, '#0b0612');
  c.fillStyle = land;
  c.fillRect(0, HZ, 1600, 900 - HZ);
  c.globalCompositeOperation = 'lighter';
  glow(c, SUNX, HZ, 760, '232,120,70', 0.4, 0.34);
  glow(c, SUNX, HZ, 300, '255,180,110', 0.5, 0.5);
  glow(c, SUNX, HZ, 1500, '255,170,100', 0.6, 0.006);
  glow(c, SUNX - 150, HZ + 170, 700, '232,120,70', 0.3, 0.42); // the light lying across the sheet
  c.globalCompositeOperation = 'source-over';
  c.save();
  c.beginPath();
  c.rect(0, 0, 1600, HZ);
  c.clip();
  const sun = c.createRadialGradient(SUNX, HZ + 8, 0, SUNX, HZ + 8, 44);
  sun.addColorStop(0, '#fff6dc');
  sun.addColorStop(0.8, '#ffd596');
  sun.addColorStop(1, 'rgba(255,200,130,0)');
  c.fillStyle = sun;
  c.beginPath();
  c.arc(SUNX, HZ + 8, 44, 0, TAU);
  c.fill();
  c.restore();

  /** How brightly the ink shows at a place: nearer the light, and not too near the far edge. */
  const lit = (x: number, y: number) => clamp(1.15 - Math.hypot(x - (SUNX - 150), (y - (HZ + 120)) * 2.2) / 900) * clamp((y - HZ) / 14);
  const line = (pts: [number, number][], rgb: string, a: number, w: number) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[i + 1];
      if (z0 < 380 || z1 < 380) continue;
      const p = P(x0, z0);
      const q = P(x1, z1);
      c.strokeStyle = `rgba(${rgb},${a * (0.15 + 0.85 * lit((p[0] + q[0]) / 2, (p[1] + q[1]) / 2))})`;
      c.lineWidth = clamp(w * (p[2] + q[2]) * 1.1, 0.5, 2.4);
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.lineTo(q[0], q[1]);
      c.stroke();
    }
  };
  c.lineCap = 'round';
  // the graticule: the sheet's own ruled lines
  for (let x = -6000; x <= 6000; x += 500) line(Array.from({ length: 60 }, (_, i) => [x, 400 + i * 180] as [number, number]), INK, 0.16, 1);
  for (let z = 500; z <= 11000; z += 500) line(Array.from({ length: 60 }, (_, i) => [-7000 + i * 240, z] as [number, number]), INK, 0.16, 1);
  // contours of the low rises
  for (const [cx, cz, r0, n, gap] of [
    [2050, 1750, 110, 5, 130],
    [2600, 5200, 300, 6, 260],
    [-3200, 6000, 300, 6, 280],
    [-300, 8200, 400, 4, 380],
  ] as const)
    for (const ring of rise(rand, cx, cz, r0, n, gap)) line(ring, INK, 0.5, 1.5);
  // a creek, as a surveyor draws one: a line and its hatching
  const creek = trail([[-5200, 4300], [-3600, 3900], [-2700, 3200], [-2100, 2100], [-2300, 1300], [-1900, 700], [-2100, 380]], 30).map((p) => [p.x, p.y] as [number, number]);
  line(creek, GOLD, 0.55, 2.2);
  for (let i = 4; i < creek.length - 1; i += 3) {
    const [x, z] = creek[i];
    const a = Math.atan2(creek[i + 1][1] - z, creek[i + 1][0] - x) + Math.PI / 2;
    for (const s of [-1, 1]) line([[x + Math.cos(a) * 22 * s, z + Math.sin(a) * 22 * s], [x + Math.cos(a) * 62 * s, z + Math.sin(a) * 62 * s]], INK, 0.42, 1);
  }
  // grass, as the map's own sign for it
  for (let i = 0; i < 520; i++) {
    const z = 700 + rand() ** 1.5 * 6000;
    const x = (rand() - 0.5) * (2400 + z * 1.6);
    const [px, py, k] = P(x, z);
    if (px < -20 || px > 1620) continue;
    c.strokeStyle = `rgba(${INK},${0.4 * (0.12 + 0.88 * lit(px, py))})`;
    c.lineWidth = clamp(k * 2, 0.5, 1.2);
    for (const d of [-1, 0, 1]) {
      c.beginPath();
      c.moveTo(px + d * 5 * k, py);
      c.lineTo(px + d * 12 * k, py - (15 - Math.abs(d) * 5) * k);
      c.stroke();
    }
  }
  // the land's name, lettered on the sheet itself
  {
    const [tw, th] = [2000, 1000];
    const [cv, g] = offscreen(tw, th);
    g.fillStyle = '#ffc58a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `500 400px ${SERIF}`;
    g.letterSpacing = '110px';
    g.fillText('TEXAS', tw / 2 + 55, 330);
    g.font = `400 250px ${SERIF}`;
    g.letterSpacing = '120px';
    g.fillText('1867', tw / 2 + 60, 790);
    // world: x from X0 across W units; far edge of the lettering at ZF, near edge at ZN
    const [X0, WD, ZF, ZN] = [-1560, 1180, 2500, 1280];
    c.save();
    c.globalAlpha = 0.42;
    c.globalCompositeOperation = 'lighter';
    for (let y = Math.ceil(HZ + (F * CAM) / ZF); y <= HZ + (F * CAM) / ZN; y++) {
      const z = (F * CAM) / (y - HZ);
      const v = ((ZF - z) / (ZF - ZN)) * th;
      c.drawImage(cv, 0, v, tw, Math.max(1, (th / (ZF - ZN)) * ((z * z) / (F * CAM))), 800 + (F * X0) / z, y, (F * WD) / z, 1.05);
    }
    c.restore();
  }

  // the herd: cut-outs standing on the sheet, walking away north towards the light
  interface Fig {
    x: number;
    z: number;
    rider: boolean;
    lead: boolean;
    r: number[];
  }
  const figs: Fig[] = [];
  const AX: [number, number, number, number] = [-330, 880, 760, 3900];
  for (let tries = 0; figs.length < 430 && tries < 20000; tries++) {
    const u = rand() ** 0.85;
    const wide = 330 * Math.min(1, 0.15 + (1 - u) * 3.2) * (0.5 + 0.5 * Math.min(1, u * 5));
    const g = (rand() + rand() + rand()) / 1.5 - 1;
    const bend = Math.sin(u * 3.6 + 0.4) * 170 * (1 - u * 0.3);
    const x = lerp(AX[0], AX[2], u) + bend + g * wide * (rand() < 0.07 ? 1.9 : 1.1);
    const z = lerp(AX[1], AX[3], u) + (rand() - 0.5) * 60 - g * wide * 0.2;
    if (figs.some((f) => Math.abs(f.x - x) < 58 && Math.abs(f.z - z) < 40)) continue;
    figs.push({ x, z, rider: false, lead: u > 0.972, r: [rand(), rand(), rand(), rand()] });
  }
  for (const [x, z] of [[-640, 930], [900, 1560], [240, 3300]]) figs.push({ x, z, rider: true, lead: false, r: [rand(), rand(), rand(), rand()] });
  figs.sort((a, b) => b.z - a.z);
  const UNIT = 0.62; // a steer is 100 long in the kit; 62 on the sheet
  // the riders' marks, drawn on the sheet under them
  for (const f of figs) {
    if (!f.rider) continue;
    const [x, y, k] = P(f.x, f.z);
    c.strokeStyle = `rgba(${GOLD},0.85)`;
    c.lineWidth = clamp(k * 5, 1, 2);
    c.beginPath();
    c.ellipse(x, y, 92 * k, 92 * k * (CAM / f.z) * 1.02, 0, 0, TAU);
    c.stroke();
    c.globalCompositeOperation = 'lighter';
    glow(c, x, y, 150 * k, GOLD, 0.3, 0.4);
    c.globalCompositeOperation = 'source-over';
  }
  for (const f of figs) {
    const [x, y, k] = P(f.x, f.z);
    const s = k * UNIT * (0.92 + f.r[3] * 0.16);
    const pose = { phase: f.r[0], head: f.r[1] < 0.14 ? 0.6 + f.r[2] * 0.4 : f.r[2] * 0.15, horn: 0.85 + f.r[2] * 0.4, stride: 0.9 };
    const far = clamp((f.z - 900) / 3200);
    // its shadow on the sheet, falling towards us and away from the light
    c.save();
    c.translate(x, y);
    c.transform(s, 0, ((x - SUNX) / 520) * s, -s * 0.55, 0, 0);
    c.fillStyle = `rgba(6,2,10,${0.5 * (1 - far * 0.6)})`;
    if (f.rider) riderSide(c, pose);
    else steerSide(c, pose);
    c.restore();
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    if (f.rider) {
      c.fillStyle = '#e9c9a0';
      riderSide(c, pose);
    } else {
      // a flat hide, dimmed with distance, and the light along its back
      c.fillStyle = f.lead ? '#ffc58a' : HIDES[Math.floor(f.r[3] * HIDES.length)];
      steerSide(c, pose);
      c.fillStyle = `rgba(20,8,24,${f.lead ? 0 : 0.36 + far * 0.2})`;
      steerSide(c, pose);
      c.lineCap = 'round';
      c.strokeStyle = `rgba(255,236,196,${0.95 - far * 0.3})`;
      c.lineWidth = 1.6 / Math.sqrt(s);
      steerSideRim(c, pose, { back: false });
      c.strokeStyle = `rgba(255,200,130,${0.8 - far * 0.3})`;
      c.lineWidth = 1.3 / Math.sqrt(s);
      steerSideRim(c, pose, { horns: false });
    }
    c.restore();
    if (f.lead) {
      c.globalCompositeOperation = 'lighter';
      glow(c, x, y - 30 * s, 40 * k + 10, GOLD, 0.3);
      c.globalCompositeOperation = 'source-over';
    }
  }

  // the sheet falls to dark at its edges
  const vg = c.createRadialGradient(SUNX - 250, HZ + 190, 300, SUNX - 250, HZ + 190, 1250);
  vg.addColorStop(0, 'rgba(8,3,14,0)');
  vg.addColorStop(1, 'rgba(8,3,14,0.82)');
  c.fillStyle = vg;
  c.fillRect(0, 0, 1600, 900);
  caption(c, ['A dozen riders are about to walk 3,000 half-wild cattle north.'], SCRIM, '#fff1e2', 0.8);
  grain(c, 0.045);
}

// ------------------------------------------------------------------ the overhead herd

export function herd(c: Ctx) {
  const rand = prng(12);
  const bg = c.createLinearGradient(0, 0, 0, 900);
  bg.addColorStop(0, '#140a1d');
  bg.addColorStop(1, '#0e0715');
  c.fillStyle = bg;
  c.fillRect(0, 0, 1600, 900);

  const S = 0.5;
  const LINE: [number, number][] = [
    [-300, 870],
    [40, 800],
    [330, 668],
    [560, 566],
    [820, 502],
    [1030, 392],
    [1160, 262],
    [1262, 168],
  ];
  const animals = herdAlong({ line: LINE, half: 122, count: 176, gapAlong: 62, gapAcross: 31, leaders: 5, seed: 6 });
  const front = animals.filter((an) => an.lead);
  const fx = front.reduce((n, an) => n + an.x, 0) / front.length;
  const fy = front.reduce((n, an) => n + an.y, 0) / front.length;

  // the lamp over the sheet: light where the herd is
  c.globalCompositeOperation = 'lighter';
  glow(c, fx - 240, fy + 190, 900, '120,54,60', 0.42);
  glow(c, fx - 60, fy + 60, 420, '232,120,70', 0.16);
  c.globalCompositeOperation = 'source-over';
  const lit = (x: number, y: number) => clamp(1.2 - Math.hypot(x - (fx - 240), y - (fy + 190)) / 900);

  c.lineCap = 'round';
  c.lineJoin = 'round';
  const stroke = (pts: [number, number][], rgb: string, a: number, w: number) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      c.strokeStyle = `rgba(${rgb},${a * (0.2 + 0.8 * lit((x0 + x1) / 2, (y0 + y1) / 2))})`;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    }
  };
  // the graticule and the contours
  for (let x = 100; x < 1600; x += 250) stroke(Array.from({ length: 40 }, (_, i) => [x, i * 24] as [number, number]), INK, 0.13, 1);
  for (let y = 80; y < 900; y += 250) stroke(Array.from({ length: 70 }, (_, i) => [i * 24, y] as [number, number]), INK, 0.13, 1);
  for (const [cx, cy, r0, n, gap] of [
    [330, 250, 34, 6, 34],
    [1420, 640, 40, 6, 38],
    [820, 60, 30, 4, 40],
  ] as const)
    for (const ring of rise(rand, cx, cy, r0, n, gap)) stroke(ring, INK, 0.42, 1.1);
  // grass signs
  for (let i = 0; i < 300; i++) {
    const x = rand() * 1600;
    const y = rand() * 900;
    c.strokeStyle = `rgba(${INK},${0.42 * (0.15 + 0.85 * lit(x, y))})`;
    c.lineWidth = 1;
    for (const d of [-0.5, 0, 0.5]) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + d * 6, y - (8 - Math.abs(d) * 4));
      c.stroke();
    }
  }
  // the trail: beaten ground behind the herd, a dotted line ahead of it to the north
  const path = trail(LINE, 5);
  for (const p of path) {
    for (let j = 0; j < 5; j++) {
      const off = ((rand() + rand()) / 2 - 0.5) * 300;
      const x = p.x - Math.sin(p.a) * off + (rand() - 0.5) * 8;
      const y = p.y + Math.cos(p.a) * off + (rand() - 0.5) * 8;
      c.fillStyle = `rgba(${INK},${0.34 * lit(x, y)})`;
      c.fillRect(x, y, 1.4, 1.4);
    }
  }
  const ahead = trail([[fx + 40, fy - 34], [1352, 96], [1420, 30], [1470, -40]], 20);
  ahead.forEach((p, i) => {
    c.fillStyle = `rgba(${GOLD},${0.9 - i * 0.07})`;
    c.beginPath();
    c.arc(p.x, p.y, 2.6, 0, TAU);
    c.fill();
  });

  // the herd: cut-outs lying on the sheet, each with its own small shadow
  const draw = (an: (typeof animals)[number], shadow: boolean) => {
    const pose = { phase: an.phase, turn: (an.r3 - 0.5) * 0.3, horn: 0.85 + an.r2 * 0.35, stride: 1 };
    c.save();
    c.translate(an.x + (shadow ? 3.5 : 0), an.y + (shadow ? 5 : 0));
    c.rotate(an.a);
    c.scale(S, S);
    const base = shadow ? 'rgba(4,1,8,0.7)' : an.lead ? '#ffc58a' : HIDES[Math.floor(an.r1 * HIDES.length)];
    c.fillStyle = base;
    steerTopHead(c, pose, shadow ? base : BONE);
    c.fillStyle = base;
    steerTopBody(c, pose);
    c.fill();
    if (!shadow) {
      c.clip();
      if (!an.lead && an.r2 > 0.55) {
        const rp = prng(Math.floor(an.r3 * 1e6));
        c.fillStyle = an.r1 > 0.7 ? '#8f3f20' : '#f1e4c9';
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.ellipse(-36 + rp() * 60, (rp() - 0.5) * 30, 5 + rp() * 12, 4 + rp() * 8, rp() * 3, 0, TAU);
          c.fill();
        }
      }
      // a cut-out with a little form: the far flank a shade darker
      c.fillStyle = 'rgba(24,8,28,0.3)';
      c.fillRect(-60, 5, 120, 40);
    }
    c.restore();
  };
  const order = [...animals].sort((p, q) => p.y - q.y);
  for (const an of order) draw(an, true);
  c.globalCompositeOperation = 'lighter';
  for (const an of front) glow(c, an.x, an.y, 60, GOLD, 0.4);
  c.globalCompositeOperation = 'source-over';
  for (const an of order) draw(an, false);

  // the riders: a ringed mark each, and its name in the margin of the herd
  const riders: { x: number; y: number; a: number; side: number; name: string }[] = [];
  const beside = (u: number, side: number, out: number, name: string) => {
    const near = animals.filter((an) => Math.abs(an.u - u) < 0.025);
    const mid = near.reduce((n, an) => [n[0] + an.x / near.length, n[1] + an.y / near.length, n[2] + an.a / near.length], [0, 0, 0]);
    const a = mid[2];
    riders.push({ x: mid[0] - Math.sin(a) * side * out, y: mid[1] + Math.cos(a) * side * out, a: a - side * 0.1, side, name });
  };
  beside(0.985, -1, 92, 'POINT');
  beside(0.975, 1, 100, 'POINT');
  beside(0.72, -1, 172, 'SWING');
  beside(0.7, 1, 182, 'SWING');
  beside(0.44, -1, 182, 'FLANK');
  beside(0.47, 1, 190, 'FLANK');
  for (const r of riders) {
    if (r.y > 600) continue;
    c.fillStyle = 'rgba(4,1,8,0.7)';
    c.save();
    c.translate(r.x + 3.5, r.y + 5);
    c.rotate(r.a);
    c.scale(S, S);
    horseTopTail(c, { phase: 0.2 });
    c.fill();
    horseTopBody(c, { phase: 0.2 });
    c.fill();
    c.restore();
    c.save();
    c.translate(r.x, r.y);
    c.rotate(r.a);
    c.scale(S, S);
    c.fillStyle = '#c99a72';
    horseTopTail(c, { phase: 0.2 });
    c.fill();
    horseTopBody(c, { phase: 0.2 });
    c.fill();
    c.fillStyle = '#4a2a34';
    c.beginPath();
    c.ellipse(-3, 0, 8, 15, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#fff1e2';
    c.beginPath();
    c.arc(0, 0, 12.5, 0, TAU);
    c.fill();
    c.restore();
    c.globalCompositeOperation = 'lighter';
    glow(c, r.x, r.y, 60, GOLD, 0.22);
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = `rgba(${GOLD},0.9)`;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(r.x, r.y, 27, 0, TAU);
    c.stroke();
    // a hairline out to the name, away from the herd
    const ox = -Math.sin(r.a) * r.side;
    const oy = Math.cos(r.a) * r.side;
    const [ex, ey] = [r.x + ox * 27, r.y + oy * 27];
    const [tx, ty] = [r.x + ox * 62 + (ox < 0 ? -26 : 26), r.y + oy * 62];
    c.strokeStyle = `rgba(${GOLD},0.55)`;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(ex, ey);
    c.lineTo(r.x + ox * 62, ty);
    c.lineTo(tx, ty);
    c.stroke();
    label(c, r.name, tx + (ox < 0 ? -9 : 9), ty + 0.5, 13, GOLD, 0.95, ox < 0 ? 'right' : 'left');
  }
  // north
  c.strokeStyle = `rgba(${INK},0.5)`;
  c.lineWidth = 1;
  c.beginPath();
  c.arc(118, 120, 30, 0, TAU);
  c.stroke();
  c.fillStyle = `rgba(${GOLD},0.9)`;
  c.beginPath();
  c.moveTo(118, 78);
  c.lineTo(126, 122);
  c.lineTo(118, 114);
  c.lineTo(110, 122);
  c.closePath();
  c.fill();
  label(c, 'N', 119.5, 60, 13, GOLD, 0.9, 'center');

  const vg = c.createRadialGradient(fx - 300, fy + 210, 380, fx - 300, fy + 210, 1200);
  vg.addColorStop(0, 'rgba(8,3,14,0)');
  vg.addColorStop(1, 'rgba(8,3,14,0.7)');
  c.fillStyle = vg;
  c.fillRect(0, 0, 1600, 900);
  caption(c, ['So the riders steer the leaders, hold the edges,', 'and let the herd walk itself.'], SCRIM);
  grain(c, 0.045);
}
