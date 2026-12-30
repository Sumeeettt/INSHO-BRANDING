const waveCount = 8;
const lifetime = 1.25;

const vertexSource = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = vec2(position.x + 1.0, 1.0 - position.y) * 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentSource = `
precision mediump float;
varying vec2 uv;
uniform sampler2D photo;
uniform vec2 size;
uniform vec3 waves[${waveCount}];
uniform float time;

void main() {
  vec2 shift = vec2(0.0);
  for (int i = 0; i < ${waveCount}; i++) {
    float age = time - waves[i].z;
    if (age < 0.0 || age >= ${lifetime}) continue;

    vec2 delta = (uv - waves[i].xy) * size;
    float distance = length(delta);
    float band = (distance - (14.0 + age * 125.0)) / (19.0 + age * 18.0);
    float envelope = exp(-band * band * 1.7);
    float falloff = 1.0 - age / ${lifetime};
    float displacement = sin(band * 6.28) * envelope * falloff * falloff * 8.0;
    shift += delta / max(distance, 1.0) * displacement;
  }
  vec2 samplePoint = clamp(uv + shift / size, 0.0, 1.0);
  gl_FragColor = texture2D(photo, samplePoint);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;

  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  if (!buffer || !texture) return null;
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const size = gl.getUniformLocation(program, 'size');
  const time = gl.getUniformLocation(program, 'time');
  const waves = gl.getUniformLocation(program, 'waves[0]');
  let source = '';

  return {
    draw(image: HTMLImageElement, now: number, values: Float32Array) {
      if (gl.isContextLost() || !image.complete || !image.naturalWidth) return false;
      if (source !== image.currentSrc) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        source = image.currentSrc;
      }
      const width = image.clientWidth;
      const height = image.clientHeight;
      if (!width || !height) return false;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, 1400 / Math.max(width, height));
      const pixelsWide = Math.max(1, Math.round(width * scale));
      const pixelsHigh = Math.max(1, Math.round(height * scale));
      if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
        canvas.width = pixelsWide;
        canvas.height = pixelsHigh;
      }
      gl.viewport(0, 0, pixelsWide, pixelsHigh);
      gl.uniform2f(size, width, height);
      gl.uniform1f(time, now);
      gl.uniform3fv(waves, values);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
  };
}

export function addMoodboardRipple(moodboard: HTMLElement) {
  const image = moodboard.querySelector('img');
  const canvas = moodboard.querySelector('canvas');
  if (!image || !canvas) return;

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const waves = new Float32Array(waveCount * 3).fill(-10);
  let renderer: ReturnType<typeof createRenderer> | undefined;
  let nextWave = 0;
  let frame = 0;
  let firstTime = 0;
  let latestTime = 0;
  let previousX = 0;
  let previousY = 0;

  function hide() {
    cancelAnimationFrame(frame);
    frame = 0;
    canvas!.hidden = true;
  }

  function render(now: number) {
    if (preference.matches || (now - latestTime) / 1000 >= lifetime) {
      hide();
      return;
    }

    try {
      if (!renderer?.draw(image!, (now - firstTime) / 1000, waves)) {
        hide();
        return;
      }
      canvas!.hidden = false;
      frame = requestAnimationFrame(render);
    } catch {
      renderer = null;
      hide();
    }
  }

  function ripple(event: PointerEvent) {
    if (preference.matches || !image!.complete || !image!.naturalWidth) return;
    const now = performance.now();
    if (frame && (now - latestTime < 55 || Math.hypot(event.clientX - previousX, event.clientY - previousY) < 18)) return;
    if (renderer === undefined) renderer = createRenderer(canvas!);
    if (!renderer) return;

    if (!frame) {
      waves.fill(-10);
      firstTime = now;
    }
    const bounds = image!.getBoundingClientRect();
    const offset = nextWave * 3;
    waves[offset] = (event.clientX - bounds.left) / bounds.width;
    waves[offset + 1] = (event.clientY - bounds.top) / bounds.height;
    waves[offset + 2] = (now - firstTime) / 1000;
    nextWave = (nextWave + 1) % waveCount;
    latestTime = now;
    previousX = event.clientX;
    previousY = event.clientY;
    if (!frame) frame = requestAnimationFrame(render);
  }

  moodboard.addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch') ripple(event);
  }, { passive: true });
  moodboard.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') ripple(event);
  }, { passive: true });
  preference.addEventListener('change', hide);
  canvas.addEventListener('webglcontextlost', hide);
}
