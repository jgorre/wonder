/**
 * The hero frame, cinematic lens: the same bank on the same street, seen straight-on from
 * the far pavement.
 *
 * It is literally the same world as the diorama: the same model, lights, people, tram and
 * trees, drawn by the same code through the same moods. Only three things differ: the
 * camera (level with the street, looking square at the front), the bank (whole, with its
 * street front, instead of cut open), and a sky. Depth of field is by layer here: what is
 * far and what is near the camera are drawn soft, and the bank's own row is sharp.
 */
import { clamp, ease, H, lerp, prng, TAU, W, type Ctx } from '../canvas';
import type { Env } from '../types';
import { C, city, courier, entrance, ground, groundLight, GZ, RD, RW, street, WH, WT, type Put } from './bank';
import { archPath, camera, css, Iso, mixc, norm, scl, UP, XP, YP, type RGB } from './iso';
import { SERIF } from './captions';
import type { Mood } from './moods';
import { bokeh, finish, glow, grain, pool, soft, streak, texture } from './post';
import { boxShadow, person, personShadow, type Guy, type Item } from './props';


/** The street front's windows: two tall round-headed ones each side of the door. */
const FRONT_WINS = [0.55, 2.45, 8.55, 10.45].map((c) => ({ a0: c - 0.7, a1: c + 0.7, b0: 1.45, b1: 4.85 }));
const FX = RW + WT;

/** How brightly the front windows show the room: its lamps after dark, the low sun coming through it at golden hour. */
const frontLight = (m: Mood, t: number) => Math.max(m.spill, m.lamp(0, t) * 0.5, m.shafts * (m.id === 'golden' ? 0.62 : 0.3));

export function paintStreet(c: Ctx, env: Env, m: Mood, caption?: (c: Ctx) => void) {
  drawStreet(c, env.t, m);
  finish(c, { focusY: 450, sharp: 9999, blur1: 9999, blur2: 9999, bloom: m.bloom, bloomMode: m.bloomMode, gradeTop: m.gradeTop, gradeBottom: m.gradeBottom, grade: m.grade, vignette: m.vignette * 1.1, grain: m.grain, t: env.t });
  caption?.(c);
  grain(c, m.grain, env.t);
}

export function drawStreet(g: Ctx, t: number, m: Mood) {
  // a slow push towards the door, and the slightest drift along the street
  const push = ease.sine(clamp(t / 10));
  const cam = camera(88.6 + 0.5 * Math.sin(t * 0.3 + 1), 8, lerp(48.5, 51.5, push), [FX, 5.5 - 0.4 * push + 0.2 * Math.sin(t * 0.25), 3.3], 800, 502);
  const iso = new Iso(g, cam, m);
  // aerial perspective is the depth cue here: everything behind the bank's row goes most of the way to the haze
  const fogAt = (x: number) => (x < -4.5 ? lerp(0.5, 0.93, clamp((-4.5 - x) / 30)) : m.fog * clamp((10 - x) / 50) ** 0.8);
  const ox = -m.key[0] / m.key[2];
  const oy = -m.key[1] / m.key[2];

  const all: (Item & { x: number })[] = [];
  const out: Put = (x, y, draw, sh, big) => {
    // the buildings on the camera's side of the street are behind us; the far city is the sky's
    if ((big && x > 26) || x < -42) return;
    // nothing near the camera may stand in front of the subject
    if (x > 24 && y > -2.5 && y < 13 && !sh) return;
    if (x > 27 && y > -2.5 && y < 13) return;
    all.push({
      x,
      d: iso.depth(x, y),
      draw: () => {
        iso.fog = fogAt(x);
        draw();
        iso.fog = 0;
      },
      sh,
    });
  };
  city(iso, t, out);
  // the tram is not allowed to park in front of the subject: it arrives late, from the right
  street(iso, t, out, -44 + t * 3.4);
  // a few more people on the bank's own pavement
  const strollers: Guy[] = [
    { x: 17.1, y: 10.5 - t * 0.7, z: GZ, coat: C.uniform, face: -Math.PI / 2, walk: t * 6, seed: 71, long: true },
    { x: 17.7, y: -4 + t * 0.8, z: GZ, coat: [0.79, 0.6, 0.18], face: Math.PI / 2, walk: t * 6.2 + 2, seed: 72, hat: 'fedora' },
    { x: 30.5, y: 16 - t * 1.0, z: GZ, coat: [0.5, 0.2, 0.3], face: -Math.PI / 2, walk: t * 6.1 + 1, seed: 73, long: true },
  ];
  for (const p of strollers) all.push({ x: p.x, d: iso.depth(p.x, p.y), draw: () => person(iso, p, t), sh: (g, ox, oy) => personShadow(g, p, ox, oy) });
  const gp = courier(t);
  if (gp.x <= RW + 0.5) out(FX + 0.1, gp.y, () => person(iso, { ...gp, x: Math.max(gp.x, FX + 0.1) }, t));
  out(FX - 0.01, 5.5, () => bankFront(iso, t));
  all.sort((a, b) => a.d - b.d);

  // ---- ground, its shadows, its light
  g.fillStyle = css(m.hazeTop);
  g.fillRect(0, 0, W, H);
  ground(iso, false);
  soft(
    g,
    'shadow-out',
    m.soft,
    '#fff',
    (s) =>
      iso.on(s, () =>
        iso.ground(GZ, (s) => {
          const tint = css(iso.shadowTint(UP, m.shadow));
          s.fillStyle = tint;
          s.strokeStyle = tint;
          s.lineCap = 'round';
          for (const it of all) it.sh?.(s, ox, oy);
          boxShadow(s, -WT, -WT, FX, RD + WT, WH + 1.2 - GZ, ox, oy);
        }),
      ),
    'multiply',
  );
  groundLight(iso, t);
  const lit = frontLight(m, t);
  if (lit > 0.01) {
    iso.ground(GZ, (g) => {
      for (const w of FRONT_WINS) pool(g, FX + 1.9, (w.a0 + w.a1) / 2, 3.2, 1.3, m.lampCol, 0.5 * lit);
      pool(g, FX + 2.6, 5.5, 4.6, 1.9, m.lampCol, 0.6 * lit);
    });
    // the road is a little wet: the windows and the door stand in it, smeared
    const y0 = iso.sy(18.6, 0, GZ);
    const y1 = iso.sy(27.4, 0, GZ);
    for (const w of FRONT_WINS) pool(g, iso.sx(FX, (w.a0 + w.a1) / 2), (y0 + y1) / 2, 0.62 * cam.zoom, (y1 - y0) * 0.62, m.lampCol, 0.2 * lit, 'screen');
    pool(g, iso.sx(FX, 5.5), (y0 + y1) / 2, 1.0 * cam.zoom, (y1 - y0) * 0.7, m.lampCol, 0.3 * lit, 'screen');
  }

  // ---- the sky comes down to meet the ground in the haze behind the bank's row
  const hz = iso.sy(-40, 0, GZ);
  const meet = iso.sy(-7, 0, GZ);
  soft(g, 'sky', 2, null, (s) => {
    sky(s, t, m, cam.ox, hz);
    s.globalCompositeOperation = 'destination-in';
    const mk = s.createLinearGradient(0, hz - 6, 0, meet);
    mk.addColorStop(0, 'rgba(0,0,0,1)');
    mk.addColorStop(0.4, 'rgba(0,0,0,0.82)');
    mk.addColorStop(1, 'rgba(0,0,0,0)');
    s.fillStyle = mk;
    s.fillRect(0, 0, W, H);
    s.globalCompositeOperation = 'source-over';
  }, 'source-over');
  heavens(g, t, m);

  // ---- three layers: far (soft), the bank's row (sharp), near the camera (softer still)
  const far = all.filter((it) => it.x < -4.5);
  const mid = all.filter((it) => it.x >= -4.5 && it.x <= 24);
  const near = all.filter((it) => it.x > 24);
  soft(g, 'layer-far', 2.4, null, (s) => iso.on(s, () => far.forEach((it) => it.draw())), 'source-over');
  for (const it of mid) it.draw();
  soft(g, 'layer-near', 3.2, null, (s) => iso.on(s, () => near.forEach((it) => it.draw())), 'source-over');

  // the near pavement falls into shade: a base for the frame, and for a caption
  const fg = g.createLinearGradient(0, iso.sy(27, 0, GZ), 0, H);
  fg.addColorStop(0, css(scl(m.gradeBottom, 0.16), 0));
  fg.addColorStop(1, css(scl(m.gradeBottom, 0.16), m.id === 'day' ? 0.42 : 0.72));
  g.fillStyle = fg;
  g.fillRect(0, 0, W, H);

  // light in the lens: out-of-focus points drifting through the foreground
  if (m.windows > 0.15) {
    const rand = prng(505);
    for (let i = 0; i < 8; i++) {
      const x = ((rand() * 1900 + t * (6 + rand() * 9)) % 1900) - 150;
      const y = 760 + rand() * 150;
      const col: RGB = i % 3 === 0 ? [1, 0.7, 0.36] : i % 3 === 1 ? [0.5, 0.6, 1] : [1, 0.86, 0.6];
      bokeh(g, x, y, 22 + rand() * 44, col, (0.04 + rand() * 0.06) * m.windowLight);
    }
  }
}

// ------------------------------------------------------------------ sky

/** The soft part of the sky: its gradient, the low sun or afterglow, clouds, and the city behind. */
function sky(g: Ctx, t: number, m: Mood, drift: number, horizon: number) {
  const gr = g.createLinearGradient(0, 0, 0, horizon);
  gr.addColorStop(0, css(m.zenith));
  gr.addColorStop(0.6, css(mixc(m.zenith, m.hazeTop, 0.6)));
  gr.addColorStop(1, css(m.hazeTop));
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);

  if (m.id === 'golden') {
    pool(g, 300, horizon - 40, 820, 400, [1, 0.6, 0.24], 0.8, 'screen');
    glow(g, 300, horizon - 40, 260, [1, 0.86, 0.55], 0.9);
    glow(g, 300, horizon - 40, 64, [1, 0.98, 0.9], 1);
    streak(g, 300, horizon - 40, 640, 8, [1, 0.8, 0.5], 0.45);
  } else if (m.id === 'dusk') {
    pool(g, 330, horizon + 30, 950, 230, [1, 0.5, 0.4], 0.75, 'screen');
    pool(g, 1300, horizon + 30, 700, 150, [0.9, 0.5, 0.7], 0.35, 'screen');
  } else if (m.id === 'night') {
    pool(g, 1290, 120, 560, 400, [0.3, 0.42, 0.9], 0.36, 'screen');
    pool(g, 800, horizon + 40, 1100, 190, [0.5, 0.36, 0.5], 0.3, 'screen');
  } else {
    pool(g, 1450, -60, 900, 460, [1, 0.96, 0.82], 0.6, 'screen');
  }
  // clouds: long, soft, lit from the horizon side
  const rand = prng(57);
  const tint: RGB = m.id === 'golden' ? [1, 0.72, 0.5] : m.id === 'dusk' ? [0.9, 0.52, 0.62] : m.id === 'night' ? [0.22, 0.28, 0.52] : [1, 1, 1];
  for (let i = 0; i < 7; i++) {
    const x = ((rand() * 2200 + t * (3 + rand() * 4)) % 2200) - 300;
    const y = 40 + rand() * (horizon - 110);
    const w = 220 + rand() * 300;
    for (let k = 0; k < 4; k++) pool(g, x + (k - 1.5) * w * 0.3, y + Math.sin(k * 2 + i) * 9, w * 0.42, 14 + rand() * 16, tint, m.id === 'night' ? 0.2 : 0.34, 'screen');
  }
  // the city behind: two ranks of roofs, each fainter than the one in front
  for (let layer = 0; layer < 2; layer++) {
    const r2 = prng(900 + layer);
    const base = horizon + 30 + layer * 26;
    const shadeCol = css(mixc(m.hazeTop, mixc(m.haze, [0.08, 0.08, 0.2], 0.55), 0.22 + layer * 0.2));
    const shift = (drift % 400) * (0.02 + layer * 0.03);
    g.fillStyle = shadeCol;
    let x = -80 + shift;
    while (x < W + 80) {
      const w = 40 + r2() * 90;
      const h = (50 + r2() * 120) * (layer ? 0.9 : 1.2);
      g.fillRect(x, base - h, w, h + 200);
      if (r2() < 0.3) g.fillRect(x + w * 0.3, base - h - 14, w * 0.25, 14);
      for (let k = 0; k < 6; k++) {
        const wx = x + 6 + r2() * (w - 14);
        const wy = base - h + 8 + r2() * (h - 20);
        if (r2() > m.windows * 1.5) continue;
        g.fillStyle = css(mixc([1, 0.8, 0.5], m.hazeTop, 0.4), 0.85);
        g.fillRect(wx, wy, 3.5, 4.5);
        g.fillStyle = shadeCol;
      }
      x += w + r2() * 12;
    }
  }
}

/** The sharp part of the sky: stars and the moon. */
function heavens(g: Ctx, t: number, m: Mood) {
  const night = m.id === 'night' ? 1 : m.id === 'dusk' ? 0.5 : 0;
  if (night <= 0) return;
  const rand = prng(31);
  for (let i = 0; i < 80; i++) {
    const x = rand() * W;
    const y = rand() ** 1.6 * 250;
    const tw = 0.6 + 0.4 * Math.sin(t * (0.5 + rand()) + rand() * 6);
    const a = night * tw * (0.35 + rand() * 0.65) * (1 - y / 290);
    g.fillStyle = `rgba(230,236,255,${a})`;
    g.beginPath();
    g.arc(x, y, 0.7 + rand() * 0.9, 0, TAU);
    g.fill();
  }
  const mx = 1290;
  const my = 118;
  if (m.id === 'night') {
    glow(g, mx, my, 150, [0.72, 0.8, 1], 0.5);
    g.fillStyle = 'rgb(236,240,255)';
    g.beginPath();
    g.arc(mx, my, 24, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(160,175,215,0.5)';
    for (const [dx, dy, r] of [[-7, -5, 6], [8, 6, 4], [3, -11, 3]]) {
      g.beginPath();
      g.arc(mx + dx, my + dy, r, 0, TAU);
      g.fill();
    }
  } else {
    // a thin moon: a disc with a bite out of it, kept off the sky by drawing only the crescent
    glow(g, mx, my, 90, [0.8, 0.85, 1], 0.22);
    g.fillStyle = 'rgba(240,242,255,0.95)';
    g.beginPath();
    g.arc(mx, my, 20, -0.5 * Math.PI - 0.9, 0.5 * Math.PI - 0.9 + Math.PI, false);
    g.arc(mx + 7, my - 5, 17.5, 0.5 * Math.PI - 0.9 + Math.PI - 0.42, -0.5 * Math.PI - 0.9 + 0.42, true);
    g.closePath();
    g.fill();
  }
}

// ------------------------------------------------------------------ the bank, whole

function bankFront(iso: Iso, t: number) {
  const g = iso.g;
  const m = iso.m;
  const y0 = -WT;
  const y1 = RD + WT;
  const lit = frontLight(m, t);
  // the body and the attic above the cornice
  iso.box(-WT, y0, GZ, FX, y1, WH, { x: C.stone, t: C.stoneTrim });
  iso.box(-WT, y0 + 0.5, WH, FX - 0.5, y1 - 0.5, WH + 1.0, { x: C.stone, t: C.stoneTrim });
  // the copper roof: a low hip, seamed
  const rz = WH + 1.0;
  const hip = [[FX - 0.7, y0 + 0.7, rz], [FX - 0.7, y1 - 0.7, rz], [7.5, y1 - 3.6, rz + 2.3], [7.5, y0 + 3.6, rz + 2.3]] as const;
  iso.face(hip, iso.col(C.copper, norm([2.3, 0, 7.5])));
  g.save();
  iso.path(hip);
  g.clip();
  g.strokeStyle = iso.col(scl(C.copper, 0.8), norm([2.3, 0, 7.5]));
  g.lineWidth = 1.2;
  g.beginPath();
  for (let y = y0; y < y1; y += 0.55) {
    g.moveTo(iso.sx(FX - 0.7, y), iso.sy(FX - 0.7, y, rz));
    g.lineTo(iso.sx(7.5, lerp(y, 5.5, 0.48)), iso.sy(7.5, 0, rz + 2.3));
  }
  g.stroke();
  g.restore();
  // a flag, moving
  const fy = 5.5;
  iso.cyl(FX - 0.9, fy, rz, rz + 3.0, 0.045, [0.75, 0.75, 0.78], 1, undefined, null);
  g.fillStyle = iso.col(C.carpet, XP, 1, [0.3, 0.06, 0.06]);
  g.beginPath();
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const wy = fy - u * 1.5;
    const wz = rz + 2.95 + Math.sin(t * 2.4 - u * 5) * 0.09 * u;
    if (i) g.lineTo(iso.sx(FX - 0.9, wy), iso.sy(FX - 0.9, wy, wz));
    else g.moveTo(iso.sx(FX - 0.9, wy), iso.sy(FX - 0.9, wy, wz));
  }
  for (let i = 12; i >= 0; i--) {
    const u = i / 12;
    const wy = fy - u * 1.5;
    const wz = rz + 2.05 + Math.sin(t * 2.4 - u * 5 + 0.5) * 0.09 * u;
    g.lineTo(iso.sx(FX - 0.9, wy), iso.sy(FX - 0.9, wy, wz));
  }
  g.fill();

  // ---- the street front
  const len = y1 - y0;
  iso.plane([FX, y0, 0], YP, UP, (g) => {
    const stone = iso.shade(C.stone, XP);
    const trim = css(iso.shade(C.stoneTrim, XP));
    // texture, a rusticated base, courses
    g.save();
    g.globalCompositeOperation = 'soft-light';
    g.globalAlpha = 0.6;
    g.fillStyle = texture(g, 'stone', 30);
    g.fillRect(0, GZ, len, WH - GZ + 1);
    g.restore();
    g.fillStyle = css(scl(stone, 0.86));
    g.fillRect(0, GZ, len, 0.5 - GZ);
    g.fillStyle = 'rgba(30,16,30,0.12)';
    for (let b = 0.5; b < 5.1; b += 0.62) g.fillRect(0, b, len, 0.04);
    // pilasters
    g.fillStyle = css(iso.shade(C.stoneTrim, XP), 0.55);
    for (const a of [0.3, 2.1, 3.9, 8.3, 10.1, 11.9]) {
      g.fillRect(a - 0.26, 0.5, 0.52, 4.75);
      g.fillRect(a - 0.36, 4.95, 0.72, 0.3);
      g.fillRect(a - 0.34, 0.5, 0.68, 0.24);
    }
    // entablature: frieze, cornice, dentils
    g.fillStyle = trim;
    g.fillRect(-0.12, 5.25, len + 0.24, 0.95);
    g.fillStyle = 'rgba(30,16,30,0.22)';
    g.fillRect(-0.12, 5.2, len + 0.24, 0.06);
    for (let a = 0; a < len; a += 0.36) g.fillRect(a, 5.98, 0.18, 0.14);
    g.fillStyle = css(scl(iso.shade(C.stoneTrim, UP), 1));
    g.fillRect(-0.2, 6.12, len + 0.4, 0.1);
    // windows: by day they hold the sky, after dark they are the lantern
    for (const w of FRONT_WINS) {
      const a0 = w.a0 - y0;
      const a1 = w.a1 - y0;
      g.strokeStyle = trim;
      g.lineWidth = 0.2;
      g.beginPath();
      archPath(g, a0, w.b0, a1, w.b1);
      g.stroke();
      const gr = g.createLinearGradient(0, w.b1, 0, w.b0);
      const glass = mixc(iso.shade([0.16, 0.22, 0.36], XP), m.zenith, 0.5);
      const warm0 = mixc(glass, scl(m.lampCol, 1.05), lit);
      const warm1 = mixc(scl(glass, 0.8), mixc(m.lampCol, [1, 0.5, 0.2], 0.4), lit);
      gr.addColorStop(0, css(mixc(warm0, [1, 0.96, 0.84], lit * 0.35)));
      gr.addColorStop(1, css(warm1));
      g.fillStyle = gr;
      g.beginPath();
      archPath(g, a0, w.b0, a1, w.b1);
      g.fill();
      // the sky in the glass, where the room does not outshine it
      if (lit < 0.9) {
        g.save();
        g.beginPath();
        archPath(g, a0, w.b0, a1, w.b1);
        g.clip();
        g.globalAlpha = (1 - lit) * 0.5;
        g.fillStyle = css(mixc(m.zenith, [1, 1, 1], 0.35));
        g.beginPath();
        g.moveTo(a0, w.b1);
        g.lineTo(a0 + 0.75, w.b1);
        g.lineTo(a0 - 0.2, w.b0 + 0.6);
        g.lineTo(a0 - 0.2, w.b0 + 1.6);
        g.fill();
        g.beginPath();
        g.moveTo(a1 - 0.2, w.b1);
        g.lineTo(a1 + 0.2, w.b1);
        g.lineTo(a0 + 0.5, w.b0);
        g.lineTo(a0 + 0.1, w.b0);
        g.fill();
        g.restore();
      }
      // glazing bars and a blind's shadow
      g.strokeStyle = css(mixc(iso.shade(C.woodDark, XP), [0.12, 0.06, 0.05], lit * 0.6));
      g.lineWidth = 0.07;
      const c = (a0 + a1) / 2;
      const r = (a1 - a0) / 2;
      g.beginPath();
      g.moveTo(c, w.b0);
      g.lineTo(c, w.b1);
      for (const b of [2.3, 3.2]) {
        g.moveTo(a0, b);
        g.lineTo(a1, b);
      }
      g.moveTo(a0, w.b1 - r);
      g.lineTo(a1, w.b1 - r);
      g.stroke();
      g.fillStyle = trim;
      g.fillRect(a0 - 0.14, w.b0 - 0.16, a1 - a0 + 0.28, 0.16);
    }
    // the doorway: the room's light, behind glass and brass
    const d0 = 4.4 - y0;
    const d1 = 6.6 - y0;
    const dg = g.createLinearGradient(0, 3.5, 0, 0);
    dg.addColorStop(0, css(mixc([0.13, 0.1, 0.14], scl(m.lampCol, 1.1), lit)));
    dg.addColorStop(1, css(mixc([0.1, 0.07, 0.1], mixc(m.lampCol, [0.9, 0.4, 0.2], 0.5), lit * 0.9)));
    g.fillStyle = dg;
    g.fillRect(d0, 0, d1 - d0, 3.5);
    g.strokeStyle = iso.col(C.brass, XP, 1, [0.3, 0.24, 0.1]);
    g.lineWidth = 0.08;
    g.strokeRect(d0 + 0.12, 0.04, (d1 - d0) / 2 - 0.16, 2.9);
    g.strokeRect((d0 + d1) / 2 + 0.04, 0.04, (d1 - d0) / 2 - 0.16, 2.9);
    g.beginPath();
    g.moveTo(d0, 3.02);
    g.lineTo(d1, 3.02);
    g.stroke();
  });
  entrance(iso, t);
  // the name over the door, in brass: screen space, so it is never mirrored
  const sx = iso.sx(FX, 5.5);
  const sy = iso.sy(FX, 5.5, 5.62);
  g.save();
  g.font = `600 ${0.56 * iso.cam.zoom}px ${SERIF}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.letterSpacing = `${0.34 * iso.cam.zoom}px`;
  g.fillStyle = 'rgba(30,16,30,0.35)';
  g.fillText('BANK', sx + 0.17 * iso.cam.zoom + 1, sy + 1.5);
  g.fillStyle = iso.col(C.brass, XP, 1, [0.34, 0.27, 0.12]);
  g.fillText('BANK', sx + 0.17 * iso.cam.zoom, sy);
  g.restore();
  // after dark each window and the door throw a soft warm halo
  if (lit > 0.05) {
    for (const w of FRONT_WINS) glow(g, iso.sx(FX, (w.a0 + w.a1) / 2), iso.sy(FX, 0, 3.1), 4.2 * iso.cam.zoom, m.lampCol, 0.28 * lit);
    glow(g, iso.sx(FX, 5.5), iso.sy(FX, 5.5, 1.7), 4.6 * iso.cam.zoom, m.lampCol, 0.34 * lit);
  }
}
