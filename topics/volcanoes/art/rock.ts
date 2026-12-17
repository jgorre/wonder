/**
 * volcanoes: the deep rock. Under the crust the Earth is solid: green crystals, locked together.
 * One shader draws it at any depth and any closeness, with what the story adds to it: the red
 * sea a viewer imagines (and that goes out), the heat in the seams, the squeeze that keeps it
 * shut, and the water that runs in along the seams.
 */
import type { Ctx } from '../../../src/engine/draw';
import { shade } from './gl';

/** The crystals, shared with the coast slice. `w` is in units of one crystal. */
export const CRYSTALS = `
vec3 voro(vec2 x, out vec2 id, out vec2 mr){
  vec2 n = floor(x), f = fract(x);
  vec2 mg = vec2(0.0); mr = vec2(0.0); float md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
    vec2 g = vec2(float(i),float(j));
    vec2 r = g + hash2(n+g) - f;
    float d = dot(r,r);
    if(d<md){ md=d; mr=r; mg=g; }
  }
  float ed = 8.0;
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){
    vec2 g = mg + vec2(float(i),float(j));
    vec2 r = g + hash2(n+g) - f;
    if(dot(mr-r,mr-r)>0.00001) ed = min(ed, dot(0.5*(mr+r), normalize(r-mr)));
  }
  id = n+mg;
  return vec3(ed, sqrt(md), 0.0);
}
// one crystal's colour at a point: a few flat faces, each lit across, in bottle greens
vec3 crystal(vec2 x, out float ed){
  vec2 id, r; vec3 v = voro(x, id, r); ed = v.x;
  float h = hash(id+3.1), h2 = hash(id+7.7);
  float ang = atan(-r.y, -r.x)/6.2832 + h;
  float nf = 3.0 + floor(h2*2.0);
  float face = floor(fract(ang)*nf);
  float fh = hash(id + face*1.37 + 0.5);
  vec3 dark = vec3(0.022,0.085,0.068), mid = vec3(0.060,0.205,0.158), lite = vec3(0.17,0.44,0.31);
  vec3 col = mix(dark, mid, smoothstep(0.0,0.7,fh));
  col = mix(col, lite, smoothstep(0.8,1.0,fh)*0.75);
  col = mix(col, vec3(0.13,0.17,0.06), step(0.86,h)*0.6);     // (a few are another mineral)
  col = mix(col, vec3(0.016,0.04,0.05), step(h,0.12)*0.75);
  float across = dot(-r, vec2(cos(fh*6.2832), sin(fh*6.2832)));
  col *= 0.82 + 0.55*across;
  col *= 0.5 + 0.5*smoothstep(0.0, 0.11, ed);
  return col;
}
`;

const SRC = CRYSTALS + `
uniform vec3 view;     // the world point in the middle of the box, and the zoom
uniform float cell;    // the size of a crystal, in world units
uniform float moho;    // the depth at which the crust gives way to the green rock
uniform float top;     // above this depth nothing is drawn
uniform float edge;    // how soft that edge is
uniform vec2 sea;      // the sea of fire a viewer imagines: its level, and how far it is believed
uniform float warm, tight, wet;
uniform vec4 pipe;     // the magma's path down: x, from, to, how bright
uniform float lean;    // which way it is going as it starts (x for each unit down)
void main(){
  vec2 px = (uv-0.5)*size;
  vec2 w = view.xy + px/view.z;
  float ed; vec3 col = crystal(w/cell, ed);
  col *= 0.72 + 0.56*fbm3(w*0.0045+5.0);
  float grain = noise(w/cell*9.0);
  col *= 0.9 + 0.2*grain;
  float seamW = mix(0.085, 0.022, tight);
  float seam = 1.0 - smoothstep(0.0, seamW, ed);
  col = mix(col, vec3(0.006,0.018,0.018), seam*0.92);
  if(warm > 0.001){
    float flick = 0.6 + 0.4*noise(w/cell*1.3 + t*0.25);
    col += vec3(1.0,0.34,0.07)*exp(-ed/0.045)*warm*flick*mix(1.0,0.5,tight);
    col += vec3(0.22,0.05,0.0)*warm*0.22;
  }
  if(wet > 0.001){
    float f = (px.x*0.8 - px.y*0.6)/1500.0 + 0.5 + (fbm3(w/cell*0.35)-0.5)*0.55;
    float wv = smoothstep(0.0, 0.07, wet*1.75 - 0.4 - f);
    float thread = exp(-ed*ed/0.0007);
    float run = 0.75 + 0.25*sin((w.x+w.y)/cell*7.0 - t*2.6);
    vec3 water = vec3(0.43,0.76,1.0);
    col = mix(col, water*run, wv*thread*0.95);
    col += water*wv*exp(-ed/0.07)*0.16;
  }
  if(moho > -90000.0){
    float m = moho + (fbm3(vec2(w.x*0.004, 3.0)) - 0.5)*140.0;
    float inCrust = 1.0 - smoothstep(m-26.0, m+26.0, w.y);
    float lay = w.y*0.011 + fbm3(w*0.0028)*2.6;
    float band = noise(vec2(lay*1.7, 3.0))*0.7 + noise(vec2(lay*8.0, w.x*0.01))*0.3;
    vec3 cr = mix(vec3(0.062,0.058,0.080), vec3(0.200,0.176,0.196), smoothstep(0.2,0.85,band));
    cr *= 0.74 + 0.5*fbm(w*0.02);
    col = mix(col, cr, inCrust);
  }
  if(pipe.w > 0.001){
    float u = clamp((w.y-pipe.y)/(pipe.z-pipe.y), 0.0, 1.0);
    float cx = pipe.x + lean*(w.y-pipe.y)*exp(-u*7.0) + (fbm3(vec2(w.y*0.005, 9.0))-0.5)*150.0*smoothstep(0.05,0.3,u);
    float wd = mix(7.0, 1.6, u);
    float dx = (w.x-cx)/wd;
    float on = pipe.w*(1.0-smoothstep(0.62,1.0,u))*smoothstep(pipe.y-40.0, pipe.y+40.0, w.y);
    float bead = 0.8 + 0.2*sin(w.y*0.05 + t*1.5);
    col += (vec3(1.0,0.62,0.2)*exp(-dx*dx) + vec3(0.9,0.22,0.05)*exp(-abs(dx)/3.5)*0.5)*on*bead;
  }
  if(sea.y > 0.001){
    float lvl = sea.x + sin(w.x*0.011 + t*0.5)*7.0 + sin(w.x*0.027 - t*0.35)*3.5;
    float d = w.y - lvl;
    vec3 lava = mix(vec3(1.0,0.74,0.26), vec3(0.62,0.09,0.01), smoothstep(0.0, 300.0, d));
    lava *= 0.72 + 0.56*fbm(vec2(w.x*0.005 + t*0.04, w.y*0.011 - t*0.02));
    lava += vec3(1.0,0.8,0.4)*exp(-max(d,0.0)/7.0)*0.5;
    float under = smoothstep(-2.5, 2.5, d);
    vec3 lit = col + vec3(1.0,0.4,0.1)*exp(min(d,0.0)/120.0)*0.42;
    col = mix(col, mix(lit, lava, under), sea.y);
  }
  float a = smoothstep(top-edge, top+edge, w.y);
  frag = vec4(col*a, a);
}`;

export interface Rock {
  /** The world point in the middle of the picture, and how close we are (1: a world unit is a stage unit). */
  at: [number, number];
  zoom?: number;
  cell?: number;
  moho?: number;
  top?: number;
  /** How soft the top edge is, in world units (90 when it is a fade into another picture). */
  edge?: number;
  sea?: [number, number];
  warm?: number;
  tight?: number;
  wet?: number;
  pipe?: [number, number, number, number];
  lean?: number;
  t?: number;
  res?: number;
  alpha?: number;
}

export function rock(c: Ctx, o: Rock): boolean {
  return shade(c, 'rock', SRC, [0, 0, 1600, 900], {
    view: [o.at[0], o.at[1], o.zoom ?? 1], cell: o.cell ?? 26, moho: o.moho ?? -1e6, top: o.top ?? -1e6, edge: o.edge ?? 90,
    sea: o.sea ?? [0, 0], warm: o.warm ?? 0, tight: o.tight ?? 0.6, wet: o.wet ?? 0, pipe: o.pipe ?? [0, 0, 1, 0], lean: o.lean ?? 0, t: o.t ?? 0,
  }, { res: o.res ?? 1, alpha: o.alpha ?? 1 });
}
