/**
 * The wall, and the light the cards throw on it. The wall is dark plaster lit by nothing but the cards: each card's
 * light is added up in linear light, spread at four distances (close and coloured, far and faint), grazing the
 * plaster, and only then turned back into screen colours. All of it on the graphics card, every frame.
 *
 * Every card has a small cell in which its light is kept. A cell moves only part of the way to its scene each
 * frame, so the light follows softly and nothing quick in a scene can make the wall flicker.
 */
import { prng } from '../engine/draw';

const CELL = [192, 96] as const;
const COLS = 3;
/** How long the light takes to follow its scene, in seconds. */
const FOLLOW = 0.4;
/** How far the four spreads reach (stage units), how much light goes to each, and how coarse each is worked out. */
const REACH = [11, 33, 87, 227];
const MIX = [0.34, 0.56, 0.5, 0.24];
const GRID = [2, 4, 8, 16];

/** Where a card stands now, in stage units, and how much light it gives. */
export interface Lamp { x: number; y: number; w: number; h: number; r: number; gain: number }

const [W, H] = [1600, 900];
/** The wall's surface: long, shallow strokes of plaster, as a height. Only grazing light shows it. */
function relief(): Float32Array {
  const f = new Float32Array(W * H);
  const r = prng(77);
  const layer = (cx: number, cy: number, a: number) => {
    const nx = Math.ceil((W + H * 0.25) / cx) + 3;
    const g = Float32Array.from({ length: nx * (Math.ceil(H / cy) + 3) }, () => r());
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        // the strokes lean a little
        const [u, v] = [(x + y * 0.25) / cx, y / cy];
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [p, q] = [u - Math.floor(u), v - j].map((t) => t * t * (3 - 2 * t));
        f[y * W + x] += a * ((g[j * nx + i] * (1 - p) + g[j * nx + i + 1] * p) * (1 - q) + (g[(j + 1) * nx + i] * (1 - p) + g[(j + 1) * nx + i + 1] * p) * q);
      }
  };
  layer(130, 60, 12);
  layer(46, 20, 3.4);
  layer(17, 7, 0.8);
  return f;
}


const tint = (ring: string) => [1, 3, 5].map((i) => parseInt(ring.slice(i, i + 2), 16) / 255);
/** What a pixel of the scene throws on the wall: richer than the picture, and leaning to the scene's own colour. */
function thrown(rgb: number[], ring: number[]): number[] {
  const m = rgb.map((v, q) => Math.min(1, v + 0.3 * ring[q]) ** 2.2);
  const grey = (m[0] + m[1] + m[2]) / 3;
  const t = ring.map((v) => v ** 2.2);
  const tone = (t[0] + t[1] + t[2]) / 3;
  return m.map((v, q) => Math.max(0, (grey + (v - grey) * 1.45) * 0.5 + (grey * t[q] * 0.5) / tone));
}

const VERT = `#version 300 es
out vec2 uv;
void main() { uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;
const HEAD = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
`;
const following = (N: number, ROWS: number) => `${HEAD}
uniform sampler2D scenes; uniform vec3 ring[${N}]; uniform float part;
void main() {
  ivec2 g = ivec2(uv * vec2(${COLS}., ${ROWS}.));
  vec3 rg = ring[min(g.y * ${COLS} + g.x, ${N - 1})];
  vec3 m = pow(min(vec3(1.), texture(scenes, uv).rgb + .3 * rg), vec3(2.2));
  float grey = dot(m, vec3(1. / 3.));
  vec3 t = pow(rg, vec3(2.2));
  o = vec4(max(vec3(0.), (grey + (m - grey) * 1.45) * .5 + grey * t * .5 / dot(t, vec3(1. / 3.))), part);
}`;
const standing = (N: number, ROWS: number) => `${HEAD}
uniform sampler2D cells; uniform vec4 rect[${N}]; uniform vec2 more[${N}]; uniform vec2 from, size;
void main() {
  vec2 p = from + vec2(uv.x, 1. - uv.y) * size;
  vec3 s = vec3(0.);
  for (int i = 0; i < ${N}; i++) {
    vec2 q = (p - rect[i].xy) / rect[i].zw;
    vec2 d = abs(q - .5) * rect[i].zw - rect[i].zw * .5 + more[i].x;
    float a = clamp(.5 - (length(max(d, 0.)) + min(max(d.x, d.y), 0.) - more[i].x) / 2., 0., 1.);
    if (a <= 0.) continue;
    vec2 cell = vec2(i % ${COLS}, i / ${COLS});
    vec2 inside = (clamp(q, 0., 1.) * vec2(${CELL[0] - 1}., ${CELL[1] - 1}.) + .5) / vec2(${CELL[0]}., ${CELL[1]}.);
    s += texture(cells, (cell + inside) / vec2(${COLS}., ${ROWS}.)).rgb * a * more[i].y;
  }
  o = vec4(s, 1.);
}`;
const COPY = `${HEAD}
uniform sampler2D src;
void main() { o = texture(src, uv); }`;
const SPREAD = `${HEAD}
uniform sampler2D src; uniform vec2 dir; uniform float sigma;
void main() {
  vec3 s = vec3(0.); float n = 0.;
  int r = int(ceil(sigma * 2.7));
  for (int i = -r; i <= r; i++) {
    float k = exp(-.5 * float(i * i) / (sigma * sigma));
    vec2 q = uv + dir * float(i);
    n += k;
    if (q == clamp(q, 0., 1.)) s += texture(src, q).rgb * k;
  }
  o = vec4(s / n, 1.);
}`;
const WALL = `${HEAD}
uniform sampler2D a, b, c, d, plaster; uniform vec2 from, size, mid;
float wide(vec2 q) { return dot(texture(c, q).rgb * ${MIX[2]} + texture(d, q).rgb * ${MIX[3]}, vec3(1.)); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 p = from + vec2(uv.x, 1. - uv.y) * size;
  vec3 light = texture(a, uv).rgb * ${MIX[0]} + texture(b, uv).rgb * ${MIX[1]} + texture(c, uv).rgb * ${MIX[2]} + texture(d, uv).rgb * ${MIX[3]};
  vec2 e = 8. / size;
  vec2 g = vec2(wide(uv + vec2(e.x, 0.)) - wide(uv - vec2(e.x, 0.)), wide(uv - vec2(0., e.y)) - wide(uv + vec2(0., e.y)));
  g /= length(g) + wide(uv) * .05 + 1e-6;
  float lit = 1. - dot(texture(plaster, p / vec2(1600., 900.)).rg, g) * .2;
  float deep = 1. - .35 * dot((p - mid) / vec2(1000., 620.), (p - mid) / vec2(1000., 620.));
  vec3 v = 1. - exp(-(light * max(.3, lit) + vec3(.0024, .0021, .0046) * max(.2, deep)));
  float grain = (hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 71.7) - 1.) * 1.1 / 255.;
  o = vec4(pow(v, vec3(1. / 2.2)) + grain, 1.);
}`;

interface Target { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number }

export class WallLight {
  /** The scenes, small, one to a cell: painted by the page, read by the wall. */
  readonly cells = document.createElement('canvas');
  readonly c: CanvasRenderingContext2D;
  private gl: WebGL2RenderingContext;
  private prog: Record<'follow' | 'stand' | 'copy' | 'spread' | 'wall', WebGLProgram>;
  private scenes: WebGLTexture;
  private plaster: WebGLTexture;
  private kept: Target;
  private grids: [Target, Target][] = [];
  private from = [0, 0];
  private size = [1600, 900];
  private mid = [800, 420];
  private fresh = true;
  private cv: HTMLCanvasElement;
  private rings: string[];
  private rows: number;

  constructor(cv: HTMLCanvasElement, rings: string[]) {
    this.cv = cv;
    this.rings = rings;
    this.rows = Math.ceil(rings.length / COLS);
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('The wall needs WebGL 2');
    this.gl = gl;
    [this.cells.width, this.cells.height] = [CELL[0] * COLS, CELL[1] * this.rows];
    this.c = this.cells.getContext('2d')!;
    const shader = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const program = (src: string) => {
      const p = gl.createProgram()!;
      gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, src));
      gl.linkProgram(p);
      return p;
    };
    this.prog = { follow: program(following(rings.length, this.rows)), stand: program(standing(rings.length, this.rows)), copy: program(COPY), spread: program(SPREAD), wall: program(WALL) };
    gl.bindVertexArray(gl.createVertexArray());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.scenes = this.texture();
    this.kept = this.target(this.cells.width, this.cells.height);
    // which way the plaster leans at every point
    const z = relief();
    const lean = new Float32Array(1600 * 900 * 2);
    for (let y = 2; y < 898; y++)
      for (let x = 2; x < 1598; x++) {
        const p = y * 1600 + x;
        lean[p * 2] = z[p + 2] - z[p - 2];
        lean[p * 2 + 1] = z[p + 3200] - z[p - 3200];
      }
    this.plaster = this.texture(gl.MIRRORED_REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, 1600, 900, 0, gl.RG, gl.FLOAT, lean);
    gl.useProgram(this.prog.follow);
    gl.uniform3fv(gl.getUniformLocation(this.prog.follow, 'ring'), rings.flatMap(tint));
  }

  private texture(wrap?: number): WebGLTexture {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap ?? gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, wrap ?? gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  private target(w: number, h: number): Target {
    const gl = this.gl;
    const tex = this.texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  }

  /** Which part of the wall shows, in stage units: its corner (it moves when the wall is scrolled), and the middle of the wall's own faint light. */
  look(from: [number, number], mid: [number, number]) {
    [this.from, this.mid] = [from, mid];
  }
  /** The wall fills the window, `size` of it in stage units. */
  resize(w: number, h: number, size: [number, number]) {
    [this.cv.width, this.cv.height] = [w, h];
    this.size = size;
    for (const t of this.grids.flat()) {
      this.gl.deleteTexture(t.tex);
      this.gl.deleteFramebuffer(t.fb);
    }
    this.grids = GRID.map((g) => [0, 1].map(() => this.target(Math.ceil(size[0] / g), Math.ceil(size[1] / g))) as [Target, Target]);
  }

  /** Round five evened bright and dark scenes out. How much to give a card whose cell looks like this. */
  even(i: number): number {
    const small = document.createElement('canvas');
    [small.width, small.height] = CELL;
    const g = small.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(this.cells, -(i % COLS) * CELL[0], -Math.floor(i / COLS) * CELL[1]);
    const d = g.getImageData(0, 0, ...CELL).data;
    const ring = tint(this.rings[i]);
    let sum = 0;
    for (let p = 0; p < d.length; p += 4) for (const v of thrown([d[p] / 255, d[p + 1] / 255, d[p + 2] / 255], ring)) sum += v / 3;
    return 0.84 * (0.13 / (sum / (d.length / 4) + 0.01)) ** 0.72;
  }
  /** Run `draw` in card i's cell, whose corners are the corners (0,0) to (w,h). */
  cell(i: number, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
    const c = this.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.save();
    c.beginPath();
    c.rect((i % COLS) * CELL[0], Math.floor(i / COLS) * CELL[1], ...CELL);
    c.clip();
    c.fillStyle = '#000';
    c.fillRect(0, 0, this.cells.width, this.cells.height);
    c.setTransform(CELL[0] / w, 0, 0, CELL[1] / h, (i % COLS) * CELL[0], Math.floor(i / COLS) * CELL[1]);
    draw(c);
    c.restore();
  }

  private run(p: WebGLProgram, to: Target | null, textures: Record<string, WebGLTexture>, set: (u: (n: string) => WebGLUniformLocation | null) => void = () => {}) {
    const gl = this.gl;
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fb ?? null);
    gl.viewport(0, 0, to?.w ?? this.cv.width, to?.h ?? this.cv.height);
    Object.entries(textures).forEach(([name, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(gl.getUniformLocation(p, name), i);
    });
    set((n) => gl.getUniformLocation(p, n));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  render(lamps: Lamp[], dt: number) {
    const gl = this.gl;
    const { follow, stand, copy, spread, wall } = this.prog;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.scenes);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.cells);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.run(follow, this.kept, { scenes: this.scenes }, (u) => gl.uniform1f(u('part'), this.fresh ? 1 : 1 - Math.exp(-dt / FOLLOW)));
    gl.disable(gl.BLEND);
    this.fresh = false;
    const where = (u: (n: string) => WebGLUniformLocation | null) => {
      gl.uniform2fv(u('from'), this.from);
      gl.uniform2fv(u('size'), this.size);
    };
    this.run(stand, this.grids[0][0], { cells: this.kept.tex }, (u) => {
      where(u);
      gl.uniform4fv(u('rect'), lamps.flatMap((l) => [l.x, l.y, l.w, l.h]));
      gl.uniform2fv(u('more'), lamps.flatMap((l) => [l.r, l.gain]));
    });
    for (let i = 1; i < GRID.length; i++) this.run(copy, this.grids[i][0], { src: this.grids[i - 1][0].tex });
    this.grids.forEach(([p, q], i) => {
      const sigma = (u: (n: string) => WebGLUniformLocation | null) => gl.uniform1f(u('sigma'), REACH[i] / GRID[i]);
      this.run(spread, q, { src: p.tex }, (u) => (gl.uniform2f(u('dir'), 1 / p.w, 0), sigma(u)));
      this.run(spread, p, { src: q.tex }, (u) => (gl.uniform2f(u('dir'), 0, 1 / p.h), sigma(u)));
    });
    const [a, b, c, d] = this.grids.map((g) => g[0].tex);
    this.run(wall, null, { a, b, c, d, plaster: this.plaster }, (u) => (where(u), gl.uniform2fv(u('mid'), this.mid)));
  }
}
