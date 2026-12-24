/**
 * Draws hundreds of pictures in one go. Everything in Dream Wars lies on one
 * sheet, so a whole frame is a single order to the graphics chip, however much
 * is exploding at the same time. Only a boss brings a sheet of his own.
 */
const VERT = /* glsl */ `#version 300 es
layout(location=0) in vec2 corner;
layout(location=1) in vec4 box;    // x, y, width, height
layout(location=2) in vec3 turn;   // anchor x, anchor y, angle
layout(location=3) in vec4 cut;    // place on the sheet
layout(location=4) in vec4 tint;
layout(location=5) in vec4 more;   // additive, flash
uniform vec4 view;                 // scale x, scale y, shift x, shift y
out vec2 uv;
out vec4 col;
out vec2 fx;
void main() {
  vec2 p = (corner - turn.xy) * box.zw;
  float s = sin(turn.z), c = cos(turn.z);
  vec2 q = box.xy + vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  gl_Position = vec4(q * view.xy + view.zw, 0.0, 1.0);
  uv = mix(cut.xy, cut.zw, corner);
  col = tint;
  fx = more.xy;
}`;
const FRAG = /* glsl */ `#version 300 es
precision mediump float;
uniform sampler2D sheet;
in vec2 uv;
in vec4 col;
in vec2 fx;
out vec4 o;
void main() {
  vec4 t = texture(sheet, uv);
  vec3 c = mix(t.rgb * col.rgb, vec3(t.a), fx.y);
  o = vec4(c, t.a * (1.0 - fx.x)) * col.a;
}`;
const SKY_VERT = /* glsl */ `#version 300 es
out vec2 p;
void main() {
  p = vec2(gl_VertexID == 1 ? 2.0 : 0.0, gl_VertexID == 2 ? 2.0 : 0.0);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const SKY_FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform vec3 a, b, c;
in vec2 p;
out vec4 o;
void main() {
  float y = p.y;
  vec3 k = y < 0.45 ? mix(c, b, smoothstep(0.0, 0.45, y)) : mix(b, a, smoothstep(0.45, 1.0, y));
  // a grain of noise: no stripes in the gradient
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(k + (n - 0.5) / 160.0, 1.0);
}`;

const FLOATS = 13;
export type RGB = [number, number, number];

/** what to draw with a picture; every field is optional and stays as it was */
export interface Ink {
  rot?: number;
  a?: number;
  /** 0 = paint, 1 = light */
  add?: number;
  /** 1 = all white */
  flash?: number;
  tint?: RGB;
}
/** a picture on the sheet: uv corners, size in the sky, turning point */
export interface Pic {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
  /** which sheet it lies on: 0 = the big one, 1 = the boss (in Dudley Jump: the scenery) */
  tex?: number;
}

const WHITE: RGB = [1, 1, 1];

export class Batch {
  readonly gl: WebGL2RenderingContext;
  private prog!: WebGLProgram;
  private sky!: WebGLProgram;
  private vao!: WebGLVertexArrayObject;
  private none!: WebGLVertexArrayObject;
  private buf!: WebGLBuffer;
  private tex: (WebGLTexture | null)[] = [];
  /** the sheet of the pictures that are waiting */
  private on = 0;
  private data: Float32Array;
  private bytes: Uint8Array;
  private n = 0;
  private uView!: WebGLUniformLocation;
  private uSky!: (WebGLUniformLocation | null)[];
  private view: [number, number, number, number] = [1, 1, 0, 0];
  /** how many pictures the last frame had */
  count = 0;
  /** … and how many orders to the graphics chip that took */
  orders = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private max = 1600,
  ) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('no graphics');
    this.gl = gl;
    this.data = new Float32Array(max * FLOATS);
    this.bytes = new Uint8Array(this.data.buffer);
    this.setup();
  }

  private program(vs: string, fs: string) {
    const gl = this.gl;
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (import.meta.env.DEV && !gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('Dream Wars shader:', gl.getProgramInfoLog(p));
    return p;
  }

  /** everything the graphics chip has to know (again, after it lost its memory) */
  setup() {
    const gl = this.gl;
    this.prog = this.program(VERT, FRAG);
    this.sky = this.program(SKY_VERT, SKY_FRAG);
    this.uView = gl.getUniformLocation(this.prog, 'view')!;
    this.uSky = ['a', 'b', 'c'].map((n) => gl.getUniformLocation(this.sky, n));
    this.none = gl.createVertexArray()!;
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    const step = FLOATS * 4;
    const at = (loc: number, size: number, type: number, norm: boolean, offset: number) => {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, type, norm, step, offset);
      gl.vertexAttribDivisor(loc, 1);
    };
    at(1, 4, gl.FLOAT, false, 0);
    at(2, 3, gl.FLOAT, false, 16);
    at(3, 4, gl.FLOAT, false, 28);
    at(4, 4, gl.UNSIGNED_BYTE, true, 44);
    at(5, 4, gl.UNSIGNED_BYTE, true, 48);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  upload(sheet: TexImageSource, slot = 0) {
    const gl = this.gl;
    if (this.tex[slot]) gl.deleteTexture(this.tex[slot]);
    this.tex[slot] = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex[slot]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  /** `scale`: canvas dots per unit, `ox/oy`: where 0,0 of the sky lies on the canvas (in dots) */
  begin(scale: number, ox: number, oy: number, a: RGB, b: RGB, c: RGB) {
    const gl = this.gl;
    const { width, height } = this.canvas;
    gl.viewport(0, 0, width, height);
    gl.disable(gl.BLEND);
    gl.useProgram(this.sky);
    gl.uniform3fv(this.uSky[0], a);
    gl.uniform3fv(this.uSky[1], b);
    gl.uniform3fv(this.uSky[2], c);
    gl.bindVertexArray(this.none);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    this.view = [(2 * scale) / width, (-2 * scale) / height, (2 * ox) / width - 1, 1 - (2 * oy) / height];
    this.n = 0;
    this.on = 0;
    this.count = 0;
    this.orders = 1;
  }

  /** `sx`, `sy`: how much bigger than its own size */
  put(p: Pic, x: number, y: number, sx: number, sy: number, k?: Ink) {
    const tex = p.tex ?? 0;
    if (this.n >= this.max || tex !== this.on) {
      this.flush();
      this.on = tex;
    }
    const o = this.n * FLOATS;
    const d = this.data;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = p.w * sx;
    d[o + 3] = p.h * sy;
    d[o + 4] = p.ax;
    d[o + 5] = p.ay;
    d[o + 6] = k?.rot ?? 0;
    d[o + 7] = p.u0;
    d[o + 8] = p.v0;
    d[o + 9] = p.u1;
    d[o + 10] = p.v1;
    const t = k?.tint ?? WHITE;
    const q = (o + 11) * 4;
    const u = this.bytes;
    const a = k?.a ?? 1;
    u[q] = t[0] * 255;
    u[q + 1] = t[1] * 255;
    u[q + 2] = t[2] * 255;
    u[q + 3] = a <= 0 ? 0 : a >= 1 ? 255 : a * 255;
    u[q + 4] = (k?.add ?? 0) * 255;
    u[q + 5] = Math.min(1, k?.flash ?? 0) * 255;
    this.n++;
  }

  flush() {
    const tex = this.tex[this.on];
    if (!this.n || !tex) return void (this.n = 0);
    const gl = this.gl;
    gl.useProgram(this.prog);
    gl.uniform4fv(this.uView, this.view);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    // a fresh piece of memory every time, so nobody has to wait for the previous picture
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * FLOATS);
    gl.bindVertexArray(this.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    this.count += this.n;
    this.orders++;
    this.n = 0;
  }

  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
