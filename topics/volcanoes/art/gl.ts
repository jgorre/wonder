/**
 * volcanoes: a small WebGL layer for what a 2D canvas draws badly: lit ground, rock, molten
 * rock. One shared off-screen GL canvas runs a fragment shader and is laid into the painter's
 * 2D canvas like any other picture, so a scene stays a pure function of the moment.
 *
 * Nothing here knows about time passing: every uniform comes from the caller. Where WebGL is
 * missing, `shade` draws nothing and says so (false); the scene keeps its sky, words and light.
 */
import type { Ctx } from '../../../src/engine/draw';

const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = vec2(p.x*0.5+0.5, 0.5-p.y*0.5); gl_Position = vec4(p,0.0,1.0); }`;

/** Value noise and its sums, shared by every shader. `uv` runs 0..1 from the top left. */
const COMMON = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 frag;
uniform vec2 size;   // the box, in stage units
uniform float t;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash2(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973)); q += dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*f*(f*(f*6.0-15.0)+10.0);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y);
}
const mat2 R = mat2(0.8,0.6,-0.6,0.8);
float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s+=a*noise(p); p=R*p*2.03+17.1; a*=0.5; } return s; }
float fbm3(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<3;i++){ s+=a*noise(p); p=R*p*2.03+17.1; a*=0.5; } return s; }
`;

export type Uniforms = Record<string, number | number[]>;
/** A map of numbers for a shader to read: four to a texel. */
export interface DataMap {
  key: string;
  n: number;
  data: () => Float32Array;
}

let cv: HTMLCanvasElement | null = null;
let gl: WebGL2RenderingContext | null = null;
let failed = false;
interface Prog { p: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }
const programs = new Map<string, Prog | null>();
const textures = new Map<string, WebGLTexture>();

function context(): WebGL2RenderingContext | null {
  if (gl || failed) return gl;
  cv = document.createElement('canvas');
  gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) {
    failed = true;
    return null;
  }
  cv.addEventListener('webglcontextlost', () => {
    gl = null;
    cv = null;
    programs.clear();
    textures.clear();
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return gl;
}

function program(g: WebGL2RenderingContext, name: string, src: string): Prog | null {
  if (programs.has(name)) return programs.get(name)!;
  const p = g.createProgram()!;
  for (const [type, text] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, COMMON + src]] as const) {
    const s = g.createShader(type)!;
    g.shaderSource(s, text);
    g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.error(`${name}: ${g.getShaderInfoLog(s)}`);
    g.attachShader(p, s);
  }
  g.bindAttribLocation(p, 0, 'p');
  g.linkProgram(p);
  const ok = g.getProgramParameter(p, g.LINK_STATUS);
  if (!ok) console.error(`${name}: ${g.getProgramInfoLog(p)}`);
  const made = ok ? { p, at: new Map() } : null;
  programs.set(name, made);
  return made;
}

function texture(g: WebGL2RenderingContext, m: DataMap): WebGLTexture {
  let tx = textures.get(m.key);
  if (tx) return tx;
  tx = g.createTexture()!;
  g.bindTexture(g.TEXTURE_2D, tx);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, m.n, m.n, 0, g.RGBA, g.FLOAT, m.data());
  for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]] as const) g.texParameteri(g.TEXTURE_2D, k, v);
  textures.set(m.key, tx);
  return tx;
}

export interface ShadeOpts {
  /** Shader pixels per stage unit. Soft things need half a pixel; ground wants one or more. */
  res?: number;
  alpha?: number;
  blend?: GlobalCompositeOperation;
  maps?: Record<string, DataMap>;
}

/** Run a shader over a box of the stage and lay it into the picture. */
export function shade(c: Ctx, name: string, src: string, box: [number, number, number, number], uniforms: Uniforms, opts: ShadeOpts = {}): boolean {
  if ((opts.alpha ?? 1) <= 0.003) return true;
  const g = context();
  const prog = g && program(g, name, src);
  if (!g || !prog || !cv) return false;
  const res = opts.res ?? 0.6;
  const w = Math.max(2, Math.round(box[2] * res));
  const h = Math.max(2, Math.round(box[3] * res));
  // (the shared canvas only ever grows: resizing one every frame is slow)
  if (cv.width < w || cv.height < h) {
    cv.width = Math.max(cv.width, w);
    cv.height = Math.max(cv.height, h);
  }
  g.viewport(0, cv.height - h, w, h);
  g.enable(g.SCISSOR_TEST);
  g.scissor(0, cv.height - h, w, h);
  g.clearColor(0, 0, 0, 0);
  g.clear(g.COLOR_BUFFER_BIT);
  g.useProgram(prog.p);
  const at = (k: string) => {
    if (!prog.at.has(k)) prog.at.set(k, g.getUniformLocation(prog.p, k));
    return prog.at.get(k)!;
  };
  let unit = 0;
  for (const [k, m] of Object.entries(opts.maps ?? {})) {
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(g.TEXTURE_2D, texture(g, m));
    g.uniform1i(at(k), unit++);
  }
  const all: Uniforms = { size: [box[2], box[3]], ...uniforms };
  for (const [k, v] of Object.entries(all)) {
    const l = at(k);
    if (!l) continue;
    if (typeof v === 'number') g.uniform1f(l, v);
    else if (v.length === 2) g.uniform2f(l, v[0], v[1]);
    else if (v.length === 3) g.uniform3f(l, v[0], v[1], v[2]);
    else g.uniform4f(l, v[0], v[1], v[2], v[3]);
  }
  g.drawArrays(g.TRIANGLES, 0, 3);
  c.save();
  c.globalAlpha *= opts.alpha ?? 1;
  if (opts.blend) c.globalCompositeOperation = opts.blend;
  c.imageSmoothingQuality = 'high';
  c.drawImage(cv, 0, 0, w, h, box[0], box[1], box[2], box[3]);
  c.restore();
  return true;
}

export const rgb = (hex: string): number[] => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255));
