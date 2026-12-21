import { gsap } from 'gsap';
import type { DeviceTier } from './device-tier';
import { getMaxPixelRatio } from './device-tier';

const VERTEX = `
attribute vec2 aUv;
uniform float uTime, uAmp, uReveal, uAspect, uPad;
uniform vec2 uMouse;
uniform vec2 uPoint;
uniform float uPress;
varying vec2 vUv;
varying float vShade;

float wave(vec2 p, float t) {
  return 0.055 * sin(p.x * 2.1 + t * 0.9)
       + 0.030 * sin(p.x * 3.7 - t * 1.3 + p.y * 1.4)
       + 0.020 * sin(p.y * 2.6 + t * 0.7);
}

float lift(vec2 uv, vec2 p) {
  float free = 1.0 - smoothstep(0.55, 1.0, uv.x) * 0.8;
  float z = wave(p, uTime) * uAmp * free;
  float front = 1.0 - uReveal;
  z += 0.16 * (1.0 - uReveal) * exp(-pow((uv.x - front) / 0.07, 2.0));
  vec2 d = (uv - uPoint) * vec2(uAspect, 1.0);
  z += 0.05 * uPress * exp(-dot(d, d) / 0.06);
  z += uMouse.x * p.x * 0.03 - uMouse.y * p.y * 0.04;
  return z;
}

void main() {
  vUv = aUv;
  vec2 p = vec2((aUv.x * 2.0 - 1.0) * uAspect, aUv.y * 2.0 - 1.0);
  float z = lift(aUv, p);
  float dz = (lift(aUv + vec2(0.01, 0.0), p + vec2(0.02 * uAspect, 0.0)) - z) / 0.02;
  vShade = dz;

  float persp = 3.0 / (3.0 - z);
  vec2 pos = vec2(aUv.x * 2.0 - 1.0, aUv.y * 2.0 - 1.0 + z * 0.35) * persp;
  gl_Position = vec4(pos / (1.0 + uPad), 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
uniform sampler2D uMap;
uniform float uReveal;
uniform float uWash;
uniform vec4 uLight;
varying vec2 vUv;
varying float vShade;

void main() {
  vec4 c = texture2D(uMap, vec2(vUv.x, 1.0 - vUv.y));
  c *= smoothstep(0.35, 0.8, c.a);
  c.rgb *= 1.0 + vShade * 0.35;
  float front = 1.0 - uReveal;
  c *= smoothstep(front - 0.02, front + 0.04, vUv.x);
  float d = length((vec2(vUv.x, 1.0 - vUv.y) - uLight.xy) / uLight.zw);
  float a = uWash * 0.74 * clamp((d - 0.45) / 0.55, 0.0, 1.0) * c.a;
  c.rgb = c.rgb * (1.0 - a) + a;
  gl_FragColor = c;
}`;

export interface PlanCloth {
  setReveal(value: number): void;
  setAmp(value: number): void;
  setWash(opacity: number, x: number, y: number, rx: number, ry: number): void;
  setPointer(clientX: number, clientY: number, inside: boolean): void;
  destroy(): void;
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
  return shader;
}

export function createPlanCloth(container: HTMLElement, image: HTMLImageElement, tier: DeviceTier): PlanCloth | null {
  const PAD = 0.12;
  const canvas = document.createElement('canvas');
  canvas.className = 'plan-cloth';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute',
    left: `${-PAD * 50}%`,
    top: `${-PAD * 50}%`,
    width: `${100 * (1 + PAD)}%`,
    height: `${100 * (1 + PAD)}%`,
    maxWidth: 'none',
    pointerEvents: 'none',
  });

  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) return null;

  let program: WebGLProgram;
  try {
    program = gl.createProgram()!;
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  } catch {
    return null;
  }
  gl.useProgram(program);

  const cols = tier === 'high' ? 180 : 110;
  const rows = tier === 'high' ? 60 : 36;
  const uvs: number[] = [];
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) uvs.push(x / cols, y / rows);
  const indices: number[] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * (cols + 1) + x;
      indices.push(i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1);
    }
  const uvBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
  const aUv = gl.getAttribLocation(program, 'aUv');
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  const ext = gl.getExtension('OES_element_index_uint');
  const big = uvs.length / 2 > 65535;
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big && ext ? new Uint32Array(indices) : new Uint16Array(indices), gl.STATIC_DRAW);
  const indexType = big && ext ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u = (name: string) => gl.getUniformLocation(program, name);
  const loc = {
    time: u('uTime'), amp: u('uAmp'), reveal: u('uReveal'), aspect: u('uAspect'), pad: u('uPad'),
    mouse: u('uMouse'), point: u('uPoint'), press: u('uPress'), wash: u('uWash'), light: u('uLight'),
  };
  gl.uniform1f(loc.pad, PAD);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const state = { wash: 0, lx: 0.5, ly: 0.5, lrx: 0.1, lry: 0.2, reveal: 0, amp: 1, ampTarget: 1, mx: 0, my: 0, tx: 0, ty: 0, px: 0.5, py: 0.5, press: 0, pressTarget: 0 };
  const maxDpr = getMaxPixelRatio(tier);

  const size = { cw: 1, ch: 1, w: 1, h: 1 };
  const ro = new ResizeObserver(() => {
    size.cw = canvas.clientWidth;
    size.ch = canvas.clientHeight;
    size.w = container.clientWidth;
    size.h = container.clientHeight;
  });
  ro.observe(container);
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = Math.round(size.cw * dpr);
    const h = Math.round(size.ch * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl!.viewport(0, 0, w, h);
    }
    gl!.uniform1f(loc.aspect, size.w / Math.max(size.h, 1));
  }

  const start = performance.now();
  const ease = (rate: number, dt: number) => 1 - Math.pow(1 - rate, Math.min(dt, 100) / (1000 / 60));
  function render(_time: number, dt: number) {
    resize();
    const k = ease(0.05, dt);
    state.mx += (state.tx - state.mx) * k;
    state.my += (state.ty - state.my) * k;
    state.press += (state.pressTarget - state.press) * ease(0.06, dt);
    state.amp += (state.ampTarget - state.amp) * ease(0.08, dt);
    gl!.uniform1f(loc.time, ((performance.now() - start) / 1000) * 0.7);
    gl!.uniform1f(loc.amp, state.amp);
    gl!.uniform1f(loc.reveal, state.reveal);
    gl!.uniform2f(loc.mouse, state.mx, state.my);
    gl!.uniform2f(loc.point, state.px, state.py);
    gl!.uniform1f(loc.press, state.press);
    gl!.uniform1f(loc.wash, state.wash);
    gl!.uniform4f(loc.light, state.lx, state.ly, state.lrx, state.lry);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.drawElements(gl!.TRIANGLES, indices.length, indexType, 0);
  }

  let visible = true;
  let running = false;
  const sync = () => {
    const should = visible && document.visibilityState === 'visible';
    if (should && !running) gsap.ticker.add(render);
    if (!should && running) gsap.ticker.remove(render);
    running = should;
  };
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  io.observe(container);
  document.addEventListener('visibilitychange', sync);

  container.appendChild(canvas);
  sync();

  return {
    setReveal: (v) => (state.reveal = v),
    setAmp: (v) => (state.ampTarget = v),
    setWash(opacity, x, y, rx, ry) {
      Object.assign(state, { wash: opacity, lx: x, ly: y, lrx: rx, lry: ry });
    },
    setPointer(clientX, clientY, inside) {
      state.tx = (clientX / window.innerWidth) * 2 - 1;
      state.ty = -((clientY / window.innerHeight) * 2 - 1);
      const r = container.getBoundingClientRect();
      state.px = (clientX - r.left) / r.width;
      state.py = 1 - (clientY - r.top) / r.height;
      state.pressTarget = inside ? 1 : 0;
    },
    destroy() {
      gsap.ticker.remove(render);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', sync);
      canvas.remove();
      gl!.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
