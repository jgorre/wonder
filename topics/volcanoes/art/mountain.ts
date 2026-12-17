/**
 * The mountain, lit: a camera over the ground in ./ground, drawn by a shader. The same mountain
 * stands in every chapter; a shot asks only where the camera is, how far the north side has
 * swollen or slid, what the light is, and whether the near half is cut away to see inside.
 *
 * The sky is left clear, so a shot paints its own sky behind and its ash in front or behind.
 */
import { cached, offscreen, type Ctx } from '../../../src/engine/draw';
import { GROUND, SPAN } from './ground';
import { rgb, shade } from './gl';

export interface Camera {
  eye: [number, number, number];
  look: [number, number, number];
  /** Height of the picture at distance 1 (smaller is a longer lens). */
  fov: number;
}

export interface Light {
  name?: string;
  /** Towards the sun. */
  sun: [number, number, number];
  /** Colours as hex: the sun's light, the light of the sky, and the air things fade into. */
  key: string;
  fill: string;
  haze: string;
  /** How soon things fade into the air (per km). */
  thick: number;
  snow: string;
  rock: string;
  forest: string;
  /** Overall strength. */
  gain?: number;
}

const FRAG = `
uniform sampler2D map;
uniform vec3 eye, look, sun, key, fill, haze, snowC, rockC, forestC, heatAt;
uniform vec3 slides; uniform vec4 body; uniform vec3 pipe; uniform float full, flow;
uniform float fov, thick, gain, bulge, cut, dirt, glow, span, snowline;
vec4 tex(vec2 p){ return texture(map, p/span + 0.5); }
// ground height, and in y how much of it is the sliding part
vec2 ground(vec2 p){
  vec4 a = tex(p);
  float d = a.g;
  float moved = max(slides.x, max(slides.y, slides.z));
  if(moved > 0.0){
    // three great blocks, the lowest first; each stretches and thins as it runs out
    d = 0.0;
    for(int k=0;k<3;k++){
      float s = k==0 ? slides.x : k==1 ? slides.y : slides.z;
      float lo = k==0 ? 0.78 : k==1 ? 0.18 : -9.0;
      float hi = k==0 ? 9.0 : k==1 ? 0.78 : 0.18;
      float sp = clamp(s/4.0, 0.0, 1.0);
      float st = 1.0 + 1.5*sp;
      float x0 = k==2 ? -0.62 : lo;
      vec2 q = vec2(x0 + (p.x - x0 - s)/st, p.y/(1.0+0.5*sp));
      float w = smoothstep(lo-0.16, lo+0.16, q.x)*(1.0-smoothstep(hi-0.16, hi+0.16, q.x));
      float rough = 1.0 + 0.7*sp*(noise(q*3.2 + float(k)*3.0)-0.5);
      float th = tex(q).g * w / (st*(1.0+0.5*sp));
      // (a block that has run out is a low, lumpy sheet, not a peak)
      float cap = mix(1.5, 0.15, smoothstep(0.0, 2.0, s));
      d += min(th, cap + (th-cap)*0.12) * rough;
    }
  }
  return vec2(a.r + d + bulge*a.b*0.5*(1.0-clamp(moved*2.0,0.0,1.0)), d);
}
float H(vec2 p){ return ground(p).x; }
vec3 normal(vec2 p, float e){
  return normalize(vec3(H(p-vec2(e,0))-H(p+vec2(e,0)), 2.0*e, H(p-vec2(0,e))-H(p+vec2(0,e))));
}
void main(){
  vec2 s = vec2((uv.x-0.5)*size.x/size.y, 0.5-uv.y)*fov;
  vec3 f = normalize(look-eye);
  vec3 r = normalize(cross(f, vec3(0,1,0)));
  vec3 u = cross(r, f);
  vec3 d = normalize(f + s.x*r + s.y*u);
  float tn = 0.0;
  vec3 col; float a = 1.0;
  // the cut: everything nearer than the slice (z > cut) is taken away
  bool face = false;
  if(cut < 50.0 && eye.z > cut){
    tn = (cut - eye.z)/d.z;
    if(tn < 0.0){ frag = vec4(0.0); return; }
    vec3 p = eye + d*tn;
    if(p.y < H(p.xz)) face = true;
  }
  // start where the ray comes under the highest ground
  if(!face && d.y < 0.0 && eye.y + d.y*tn > 3.2) tn = (3.2 - eye.y)/d.y;
  if(!face && d.y >= 0.0 && eye.y + d.y*tn > 3.2){ frag = vec4(0.0); return; }
  float tt = tn, prev = tn; bool hit = face;
  if(!face){
    float far = 34.0;
    for(int i=0;i<190;i++){
      vec3 p = eye + d*tt;
      float gap = p.y - H(p.xz);
      if(gap < 0.0005*tt){ hit = true; break; }
      prev = tt;
      tt += max(gap*0.42, 0.008 + 0.0026*tt);
      if(tt > far || p.y > 3.6 && d.y > 0.0) break;
    }
    if(hit){ for(int i=0;i<7;i++){ float m=(prev+tt)*0.5; vec3 p=eye+d*m; if(p.y<H(p.xz)) tt=m; else prev=m; } }
  }
  if(!hit){ frag = vec4(0.0); return; }
  vec3 p = eye + d*tt;
  if(face){
    // inside the mountain: layers of old lava and ash, laid down one on another, parallel to its slopes
    float h = H(p.xz);
    float deep = h - p.y;
    float w = fbm(p.xy*vec2(1.3,2.2)+3.0);
    float lay = (deep*(1.0 + 0.10*abs(p.x)) + (w-0.5)*0.30)*6.0;
    float band = noise(vec2(lay*1.7, 3.0));
    float fine = noise(vec2(lay*8.0, p.x*1.5));
    float grit = fbm(p.xy*26.0);
    vec3 c1 = rockC*vec3(0.40,0.42,0.50), c2 = rockC*vec3(0.92,0.90,0.94);
    col = mix(c1, c2, smoothstep(0.2,0.85,band*0.7+fine*0.3));
    col *= 0.72 + 0.5*grit;
    col *= mix(1.0, 0.34, smoothstep(0.0, 2.4, deep));
    col *= fill*1.5 + key*0.28;
    col += key*0.16*exp(-deep*30.0)*(0.6+0.8*grit);   // the cut edge catches the light
    // magma: a body pushed up under the swelling, and the pipe that feeds it
    if(full > 0.001){
      float wob = (fbm3(p.xy*5.0 + 11.0)-0.45)*0.22 + (fbm3(p.xy*14.0)-0.45)*0.05;
      float rz = sqrt(max(body.z*body.z - cut*cut, 0.0));
      float db = length((p.xy-body.xy)*vec2(0.88,1.0)) - rz + wob*body.z*1.6;
      // the pipe bends up from the dark to the body
      float top = body.y - body.z*0.4;
      float v = clamp((top - p.y)/(top - pipe.y), 0.0, 1.0);
      float px = mix(body.x-0.05, pipe.x, v*v*(3.0-2.0*v)) + (fbm3(vec2(p.y*2.2, 4.0))-0.45)*0.16;
      float dp = p.y < top ? abs(p.x-px) - pipe.z*(0.75+0.6*noise(vec2(p.y*4.0,9.0))) + wob*0.10 : 9.0;
      dp = abs(cut) < 0.3 ? dp : 9.0;
      float lift = mix(pipe.y, body.y + body.z*1.6, full);     // it fills from below
      float dm = min(db, dp);
      dm = max(dm, (p.y - lift + wob*0.3));
      float inside = smoothstep(0.012, -0.012, dm);
      vec2 fl = p.xy*vec2(5.0,3.6) + vec2(0.0, -flow);
      float m = fbm(fl + 1.4*fbm3(fl*0.8+vec2(flow*0.4,0.0)));
      float core = smoothstep(0.0, -0.22, dm);
      vec3 hot = mix(vec3(0.62,0.10,0.02), vec3(1.0,0.46,0.10), smoothstep(0.30,0.62,m));
      hot = mix(hot, vec3(1.0,0.80,0.42), smoothstep(0.52,0.80,m)*(0.35+0.65*core));
      hot *= mix(0.72, 1.08, core);
      float near = exp(-max(dm,0.0)*7.5), wide = exp(-max(dm,0.0)*2.4);
      col += (vec3(1.0,0.34,0.08)*near*0.95 + vec3(0.9,0.22,0.06)*wide*0.22)*(0.30+0.9*grit)*(0.35+0.65*band)*glow;
      col = mix(col, hot*1.12, inside);
    }
    frag = vec4(pow(col*gain, vec3(0.92)), 1.0);
    return;
  }
  vec2 gd = ground(p.xz);
  float e = 0.018 + 0.0016*tt;
  vec3 n = normal(p.xz, e);
  // finer ground than the map holds
  vec2 q = p.xz*16.0;
  float fine = fbm(q), fx = fbm(q+vec2(0.35,0.0)), fz = fbm(q+vec2(0.0,0.35));
  float near = clamp(1.6 - tt*0.06, 0.25, 1.0);
  n = normalize(n + vec3(fine-fx, 0.0, fine-fz)*0.75*near);
  float shelter = tex(p.xz).a;
  float k = max(dot(n, sun), 0.0);
  // is the sun hidden behind something?
  float sh = 1.0, st = 0.03;
  for(int i=0;i<34;i++){
    vec3 sp = p + sun*st + vec3(0.0,0.006,0.0);
    float g = sp.y - H(sp.xz);
    sh = min(sh, 9.0*g/st + 0.25);
    if(sh <= 0.0 || sp.y > 3.0) break;
    st += clamp(g*0.7, 0.03, 0.5);
  }
  sh = clamp(sh, 0.0, 1.0);
  // what the ground is: snow high up, forest low down, bare rock where it is steep
  float up = p.y + (fine-0.5)*0.5 + (shelter-0.5)*-0.5;
  float steep = 1.0 - n.y;
  float snow = smoothstep(snowline, snowline+0.42, up) * (1.0 - smoothstep(0.34, 0.60, steep + (fine-0.5)*0.35));
  float wood = (1.0 - smoothstep(snowline-0.42, snowline-0.02, up)) * (1.0 - smoothstep(0.45,0.7,steep));
  vec3 alb = rockC*(0.6+0.7*fine);
  // trees: thousands of dark points
  float tree = noise(p.xz*62.0)*0.6 + noise(p.xz*118.0)*0.4;
  alb = mix(alb, forestC*(0.45+1.1*tree), wood);
  vec3 sn = mix(snowC, rockC*1.15, dirt*smoothstep(0.35,0.75,fbm(p.xz*3.2+8.0)));
  alb = mix(alb, sn, snow);
  // fresh broken rock: the crater's walls and the slide
  float slide = max(slides.x, max(slides.y, slides.z));
  float raw = slide > 0.0 ? clamp(tex(p.xz).g*5.0,0.0,1.0)*(1.0-clamp(gd.y*6.0,0.0,1.0)) : 0.0;
  alb = mix(alb, rockC*vec3(1.05,0.95,0.88)*(0.5+0.8*fine), raw);
  float rub = slide > 0.0 ? clamp(gd.y*5.0,0.0,1.0)*smoothstep(0.1,1.2,slide) : 0.0;
  alb = mix(alb, rockC*(0.35+1.1*fbm(p.xz*9.0)), rub*0.85);
  float ao = mix(0.5, 1.12, shelter) * (1.0 + 0.5*raw);
  col = alb*(key*k*sh + fill*(0.45+0.55*n.y)*ao);
  if(heatAt.z > 0.0){ float dd = length(p-vec3(heatAt.x, heatAt.y, 0.0)); col += (0.15+alb)*vec3(1.0,0.36,0.10)*glow*exp(-dd/heatAt.z); }
  // the air between
  float air = 1.0 - exp(-max(tt-tn*0.0,0.0)*thick*(0.55+0.9*exp(-p.y*1.1)));
  col = mix(col*gain, haze, clamp(air,0.0,1.0));
  // far edge of the map melts into the air, then into the sky
  float off = max(abs(p.x),abs(p.z))/(span*0.5);
  float edge = 1.0 - smoothstep(0.86, 0.985, off);
  col = pow(max(col,0.0), vec3(0.90));
  frag = vec4(col*edge, edge);
}`;

/** Draw a still view once and keep it: for a camera that only drifts a little, the picture is moved instead. */
export function mountainStill(c: Ctx, key: string, o: Scene3, res = 1.75) {
  const cv = cached(`vol-mt-${key}`, () => {
    const [made, g] = offscreen(1600 * res, 900 * res);
    g.scale(res, res);
    mountain(g, { ...o, res, box: undefined, alpha: 1 });
    return made;
  });
  c.drawImage(cv, 0, 0, 1600, 900);
}

export interface Scene3 {
  cam: Camera;
  light: Light;
  box?: [number, number, number, number];
  bulge?: number;
  /** How far the north side has slid, in km: all of it, or each of its three blocks (the lowest first). */
  slide?: number | [number, number, number];
  /** Take away everything east of this z. */
  cut?: number;
  dirt?: number;
  snowline?: number;
  /** Magma inside: how far it has filled the mountain (0..1), how bright its light on the rock is, and how far it has flowed. */
  magma?: { full: number; glow?: number; flow?: number };
  /** Heat on open ground: where, how far it reaches, how strong. */
  heat?: { x: number; y: number; reach: number; a: number };
  res?: number;
  alpha?: number;
}

/** Where the magma stands inside the mountain: the body under the north side, and the foot and half-width of its pipe. */
export const MAGMA = { body: [0.62, 1.12, 0.36] as [number, number, number], pipe: [0.0, -1.7, 0.05] as [number, number, number] };

export function mountain(c: Ctx, o: Scene3): boolean {
  const s = Math.hypot(...o.light.sun);
  return shade(c, 'mountain', FRAG, o.box ?? [0, 0, 1600, 900], {
    eye: o.cam.eye, look: o.cam.look, fov: o.cam.fov,
    sun: o.light.sun.map((v) => v / s), key: rgb(o.light.key).map((v) => v * 1.55), fill: rgb(o.light.fill).map((v) => v * 0.75), haze: rgb(o.light.haze), thick: o.light.thick,
    snowC: rgb(o.light.snow), rockC: rgb(o.light.rock), forestC: rgb(o.light.forest), gain: o.light.gain ?? 1,
    bulge: o.bulge ?? 0, slides: typeof o.slide === 'number' ? [o.slide, o.slide, o.slide] : (o.slide ?? [0, 0, 0]), cut: o.cut ?? 99, dirt: o.dirt ?? 0, snowline: o.snowline ?? 0.95,
    heatAt: [o.heat?.x ?? 0, o.heat?.y ?? 0, o.heat?.reach ?? 0], glow: o.heat?.a ?? o.magma?.glow ?? 1, span: SPAN,
    body: [...MAGMA.body, 0], pipe: MAGMA.pipe, full: o.magma?.full ?? 0, flow: o.magma?.flow ?? 0,
  }, { res: o.res ?? 1, alpha: o.alpha, maps: { map: GROUND } });
}

/** Where a point of the world lands in the picture (the same camera the shader uses), and how big a kilometre is there. */
export function project(cam: Camera, p: [number, number, number], box: [number, number, number, number] = [0, 0, 1600, 900]): { x: number; y: number; s: number } {
  const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const unit = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]); return a.map((v) => v / l); };
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const f = unit(sub(cam.look, cam.eye));
  const r = unit(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const q = sub(p, cam.eye);
  const z = dot(q, f);
  const k = box[3] / cam.fov / z;
  return { x: box[0] + box[2] / 2 + dot(q, r) * k, y: box[1] + box[3] / 2 - dot(q, u) * k, s: k };
}
