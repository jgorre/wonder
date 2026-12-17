/**
 * volcanoes: the coast, in one slice. The sea floor slides in from the left and goes down under
 * the land; its water gets out deep under the mountains and lets the hot rock there melt; the
 * melt climbs, at a slant, to collect a few miles under the mountain. Not to scale: the mountain
 * is drawn several times too tall, as slices of the Earth always are.
 *
 * World units are kilometres: x to the east (right), y down from sea level.
 */
import { cached, offscreen, type Ctx } from '../../../src/engine/draw';
import { MORNING } from '../look';
import { shade } from './gl';
import { mountainStill, type Camera } from './mountain';
import { CRYSTALS } from './rock';

const SRC = CRYSTALS + `
uniform vec3 view;    // the world point in the middle of the box; stage units per km
uniform float slide;  // how far the sea floor has moved, km
uniform vec2 water;   // how far up the water has got; how much of it shows
uniform float melt, rise, pool, feed;
uniform vec3 mtn;     // the mountain's x; the depth of the store under it; how tall the mountain is drawn, km
const float XT = -60.0, TAN = 0.45, WH = 22.0, TH = 16.0;
float hinge(float u){ return 0.5*(u + sqrt(u*u + WH*WH)); }
float plateTop(float x){ return 9.0 + TAN*hinge(x-XT); }
float land(float x){ return -0.8 + 18.5*smoothstep(-2.0, -70.0, x) + (noise(vec2(x*0.05, 2.0))-0.5)*0.5; }
float wig(float y, float k){ return sin(y*0.15 + k*2.0)*1.1 + sin(y*0.064 + k*1.3)*1.2; }
const vec3 HOT = vec3(1.0,0.66,0.22), EMBER = vec3(0.95,0.26,0.05), WATER = vec3(0.43,0.76,1.0);
void main(){
  vec2 px = (uv-0.5)*size;
  vec2 w = view.xy + px/view.z;
  float aa = 1.2/view.z;
  float pt = plateTop(w.x), ld = land(w.x);
  float v = w.y - pt;
  float u0 = w.x - XT;
  float sl = TAN*0.5*(1.0 + u0/sqrt(u0*u0 + WH*WH));
  float cs = 1.0/sqrt(1.0 + sl*sl);
  float perp = v*cs;
  float ground = min(ld, pt);
  if(w.y < min(ground, 0.0) - aa){ frag = vec4(0.0); return; }
  vec3 col;
  if(w.y < ground){
    // the sea
    float d = w.y/max(ground, 0.5);
    col = mix(vec3(0.16,0.40,0.62), vec3(0.03,0.10,0.24), smoothstep(0.0, 1.0, d));
    col += vec3(0.5,0.7,0.9)*exp(-w.y/0.25)*0.5;
    col *= 0.9 + 0.2*noise(vec2(w.x*0.4 + t*0.3, w.y*1.5));
  } else if(perp >= 0.0 && perp < TH){
    // the sea floor: a plate of dark rock, its top soaked
    float am = w.x + (sqrt(1.0+TAN*TAN)-1.0)*hinge(u0) - slide;
    float band = noise(vec2(am*0.06, perp*0.8));
    col = mix(vec3(0.085,0.100,0.145), vec3(0.170,0.195,0.265), band);
    float crack = abs(fract(am/8.5 + (noise(vec2(perp*0.35, floor(am/8.5)))-0.5)*0.5) - 0.5);
    col *= 1.0 - 0.55*(1.0 - smoothstep(0.0, 0.035, crack))*smoothstep(TH, TH*0.2, perp);
    float soak = 1.0 - smoothstep(1.6, 3.2, perp);
    float left = 1.0 - smoothstep(70.0, 100.0, w.y);     // (its water has gone by here)
    col = mix(col, vec3(0.13,0.24,0.38), soak*0.85*mix(0.3, 1.0, left));
    vec2 q = vec2(am/1.5, perp/1.0);
    vec2 id = floor(q);
    float dot_ = 1.0 - smoothstep(0.12, 0.3, length(fract(q)-0.5 - (hash2(id)-0.5)*0.4));
    col = mix(col, WATER*0.95, dot_*step(0.42, hash(id+9.0))*soak*left*0.9);
    col += vec3(0.25,0.3,0.4)*exp(-perp/0.35)*0.35;
    col *= 1.0 - 0.5*smoothstep(TH-3.0, TH, perp);
  } else {
    // the hot green rock of the mantle, and over it the land's own crust
    float ed; col = crystal(w/4.6, ed);
    col *= 0.75 + 0.5*fbm3(w*0.02+5.0);
    col = mix(col, vec3(0.006,0.018,0.018), (1.0 - smoothstep(0.0, 0.06, ed))*0.9);
    if(perp >= TH) col *= 0.62;
    float base = 33.0*smoothstep(-48.0, 30.0, w.x) + (fbm3(vec2(w.x*0.03, 7.0))-0.5)*5.0;
    if(perp < 0.0){
      float inCrust = 1.0 - smoothstep(base-1.2, base+1.2, w.y);
      float lay = (w.y-ld)*0.42 + fbm3(w*0.035)*2.6;
      float bd = noise(vec2(lay*1.7, 3.0))*0.7 + noise(vec2(lay*8.0, w.x*0.2))*0.3;
      vec3 cr = mix(vec3(0.062,0.058,0.080), vec3(0.200,0.176,0.196), smoothstep(0.2,0.85,bd));
      cr *= 0.74 + 0.5*fbm(w*0.3);
      cr += vec3(0.5,0.52,0.6)*exp(-(w.y-ld)/0.4)*0.3;
      col = mix(col, cr, inCrust);
    }
  }
  // the water that gets out, the melt it makes, and the melt's way up
  vec2 store = vec2(mtn.x + 1.5, mtn.y);
  for(int i=0;i<6;i++){
    float k = float(i);
    float x0 = 103.0 + k*9.5 + (hash(vec2(k,1.0))-0.5)*5.0;
    float ys = plateTop(x0);
    float yt = 55.0 + hash(vec2(k,2.0))*9.0;
    float wp = clamp(water.x*1.35 - hash(vec2(k,3.0))*0.35, 0.0, 1.0);
    float yh = mix(ys, yt, wp);
    if(wp > 0.0 && w.y > yh-3.0 && w.y < ys+2.0){
      float d = w.x - (x0 + wig(w.y, k));
      float ends = smoothstep(yh-0.6, yh+2.5, w.y)*(1.0 - smoothstep(ys-1.5, ys+1.0, w.y));
      float bead = 0.6 + 0.4*sin(w.y*1.3 + t*2.6 + k);
      col = mix(col, WATER, exp(-d*d/0.30)*bead*ends*water.y);
      col += WATER*exp(-abs(d)/1.6)*0.12*ends*water.y;
    }
    float mx = x0 + wig(yt, k);
    float mp = clamp(melt*1.4 - hash(vec2(k,4.0))*0.4, 0.0, 1.0);
    if(mp > 0.0){
      float dd = length(w - vec2(mx, yt));
      float r = 0.5 + 1.3*mp;
      col = mix(col, HOT, smoothstep(r, r*0.55, dd)*mp);
      col += EMBER*exp(-dd/(1.2 + 2.6*mp))*0.55*mp;
    }
    float rp = clamp(rise*1.3 - hash(vec2(k,5.0))*0.3, 0.0, 1.0);
    float u = (yt - w.y)/(yt - store.y);
    if(rp > 0.0 && u > -0.02 && u < 1.0){
      float xe = store.x + (k-2.5)*1.5;
      float bend = pow(clamp(u,0.0,1.0), 0.85);
      float xp = mix(mx, xe, bend) + wig(w.y*1.2, k*1.9+3.0)*1.5*sin(3.1416*clamp(u,0.0,1.0));
      float d = (w.x - xp)*0.78;
      float on = smoothstep(rp+0.02, rp-0.04, u)*smoothstep(-0.02, 0.02, u);
      float bead = 0.7 + 0.3*sin(w.y*1.5 + t*3.2 + k*1.7);
      float wd = 0.10 + 0.22*u;
      col = mix(col, HOT*bead, exp(-d*d/wd)*on);
      col += EMBER*exp(-abs(d)/1.5)*0.22*on;
    }
  }
  if(pool > 0.001){
    vec2 rad = vec2(13.5, 4.3)*sqrt(pool);
    vec2 q = (w - store)/rad;
    float d = length(q) + (fbm3(w*0.22)-0.5)*0.5;
    float in_ = smoothstep(1.0, 0.82, d);
    // a slush: more crystals than melt, the melt glowing between them
    vec2 id, r; vec3 vv = voro(w/0.95, id, r);
    float grain = smoothstep(0.05, 0.22, vv.x)*step(0.3, hash(id+2.0));
    vec3 mush = mix(HOT*(0.8 + 0.4*noise(w*0.6 + t*0.15)), vec3(0.30,0.075,0.03), grain*0.88);
    col = mix(col, mush, in_);
    col += EMBER*exp(-max(d-0.9, 0.0)*2.2)*0.5*(1.0-in_)*pool;
  }
  if(feed > 0.001){
    float topY = land(mtn.x) + 0.3;
    float u = (store.y - 2.0 - w.y)/(store.y - 2.0 - topY);
    float xp = store.x + (mtn.x - store.x)*clamp(u,0.0,1.0) + sin(w.y*0.8)*0.35;
    float d = w.x - xp;
    float on = smoothstep(feed+0.02, feed-0.05, u)*step(-0.1, u);
    col = mix(col, HOT, exp(-d*d/0.16)*on);
    col += EMBER*exp(-abs(d)/1.1)*0.25*on;
  }
  float a = smoothstep(-aa, aa, w.y - min(ground, 0.0));
  frag = vec4(col*a, a);
}`;

export interface Slice {
  /** The world point in the middle of the picture (km), and stage units per km. */
  at: [number, number];
  k: number;
  slide: number;
  water?: number;
  melt?: number;
  rise?: number;
  pool?: number;
  feed?: number;
  t?: number;
}

/** Where things are, in km. */
export const COAST = { mountain: 70, store: 11.5, tall: 26, wide: [-150, 200] as [number, number], k: 4.57, at: [25, 61.3] as [number, number] };

export const FAR: Camera = { eye: [0.2, 1.3, 17], look: [0.2, 1.05, 0], fov: 0.3 };
/** As far off, from the north-east: the side that went faces us, a little to the right. */
const FAR_NE: Camera = { eye: [0.2 + 17 * Math.sin(0.82), 1.3, 17 * Math.cos(0.82)], look: [0.2, 1.05, 0], fov: 0.3 };
/** The mountain as it stands far off: the lit ground, its edges let go into the air. `after`: with its north side gone. */
export function standing(after = false): HTMLCanvasElement {
  return cached('vol-slice-mountain' + (after ? '-after' : ''), () => {
    const [cv, g] = offscreen(1600, 900);
    mountainStill(g, after ? 'far-after' : 'far', after ? { cam: FAR_NE, light: MORNING, snowline: 0.62, bulge: 1, slide: 12, dirt: 0.5 } : { cam: FAR, light: MORNING, snowline: 0.62 }, after ? 1.6 : 1);
    g.globalCompositeOperation = 'destination-out';
    for (const [x0, x1] of [[0, 330], [1600, 1270]]) {
      const m = g.createLinearGradient(x0, 0, x1, 0);
      m.addColorStop(0, 'rgba(0,0,0,1)');
      m.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = m;
      g.fillRect(Math.min(x0, x1), 0, 330, 900);
    }
    return cv;
  });
}

/** Stage point of a world point in a slice's view. */
export const onSlice = (o: { at: [number, number]; k: number }, x: number, y: number): [number, number] => [800 + (x - o.at[0]) * o.k, 450 + (y - o.at[1]) * o.k];

/**
 * What stands behind a slice of the ground: far hills, pale with distance, and the mountain.
 * `sx, sy` is the stage point of the mountain's foot, `z` the scale (1: the mountain is about
 * 120 units tall), and the hills run from `from` to the right-hand edge.
 */
export function skyline(c: Ctx, sx: number, sy: number, z: number, from: number, after = false) {
  c.save();
  for (const [h, col, seed] of [[26, '#3d5c8c', 1.3], [15, '#2c466f', 4.1]] as const) {
    c.beginPath();
    c.moveTo(from, sy + 4);
    for (let x = from; x <= 1640; x += 16) {
      const u = (x - sx) / z;
      const rise = Math.min(1, Math.max(0, (x - from) / (120 * z)));
      c.lineTo(x, sy - z * rise * h * (0.55 + 0.45 * Math.sin(u * 0.011 + seed) * Math.sin(u * 0.027 + seed * 2) + 0.3 * Math.sin(u * 0.06 + seed * 3)));
    }
    c.lineTo(1640, sy + 4);
    c.fillStyle = col;
    c.fill();
  }
  // the mountain (the picture's foothills stand at y = 612)
  const s = (COAST.tall * COAST.k * z) / 500;
  c.drawImage(standing(after), sx - 800 * s, sy - 612 * s, 1600 * s, 900 * s);
  c.restore();
}

/** The whole slice: the far hills and the mountain standing behind, then the cut ground. */
export function slice(c: Ctx, o: Slice): boolean {
  const [sx, sy] = onSlice(o, COAST.mountain, -0.8);
  skyline(c, sx, sy, o.k / COAST.k, onSlice(o, -6, 0)[0]);
  return shade(c, 'slice', SRC, [0, 0, 1600, 900], {
    view: [o.at[0], o.at[1], o.k], slide: o.slide, water: [o.water ?? 0, 1], melt: o.melt ?? 0, rise: o.rise ?? 0, pool: o.pool ?? 0, feed: o.feed ?? 0,
    mtn: [COAST.mountain, COAST.store, COAST.tall], t: o.t ?? 0,
  }, { res: 1 });
}
