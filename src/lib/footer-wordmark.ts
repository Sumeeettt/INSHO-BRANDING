const MARGIN = 24;
const TRACK = 0.03;
const HEADROOM = 28;
const CROP = 0.1;
const MAX_CROP = 0.3;
const RING_MS = 900;
const STRIDE = 8;
const OFFSCREEN = -1e5;
const TAU = Math.PI * 2;

function readRgb(hex: string) {
  const value = Number.parseInt(hex.trim().slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function sampleWord(word: string, w: number, h: number, u: number) {
  const mask = document.createElement('canvas');
  mask.width = w;
  mask.height = h;
  const ctx = mask.getContext('2d', { willReadFrequently: true });
  if (!ctx || !word.trim()) return new Float32Array(0);

  // Measure each glyph with explicit tracking, including in browsers without canvas letterSpacing.
  const glyphs = Array.from(word.normalize('NFC'));
  ctx.font = '100px Anton, sans-serif';
  const metrics = glyphs.map((glyph) => ctx.measureText(glyph));
  let advance = 0;
  let left = Infinity;
  let right = -Infinity;
  let ascent = 0;
  let descent = 0;

  for (const metric of metrics) {
    left = Math.min(left, advance - metric.actualBoundingBoxLeft);
    right = Math.max(right, advance + metric.actualBoundingBoxRight);
    ascent = Math.max(ascent, metric.actualBoundingBoxAscent);
    descent = Math.max(descent, metric.actualBoundingBoxDescent);
    advance += metric.width + 100 * TRACK;
  }

  const inkHeight = ascent + descent;
  const scaleX = (w - 2 * MARGIN * u) / (right - left);
  if (!(inkHeight > 0 && scaleX > 0)) return new Float32Array(0);

  const availableHeight = h - HEADROOM * u;
  const scaleY = Math.min(scaleX, availableHeight / (inkHeight * (1 - MAX_CROP)));
  const crop = Math.max(CROP, 1 - availableHeight / (inkHeight * scaleY));
  const baseline = h - (descent - inkHeight * crop) * scaleY;
  ctx.setTransform(scaleX, 0, 0, scaleY, (w - (left + right) * scaleX) / 2, baseline);
  advance = 0;
  glyphs.forEach((glyph, i) => {
    ctx.fillText(glyph, advance, 0);
    advance += metrics[i].width + 100 * TRACK;
  });

  const pixels = ctx.getImageData(0, 0, w, h).data;
  const gap = Math.max(3, 6 * u);
  const radius = gap * 0.4;
  const dots: number[] = [];

  for (let y = gap / 2; y <= h - gap / 2; y += gap) {
    for (let x = gap / 2; x <= w - gap / 2; x += gap) {
      let alpha = 0;
      for (let row = -1; row <= 1; row++) {
        for (let col = -1; col <= 1; col++) {
          const sampleX = Math.floor(x + col * gap / 3);
          const sampleY = Math.floor(y + row * gap / 3);
          alpha += pixels[(sampleY * w + sampleX) * 4 + 3];
        }
      }
      if (alpha >= 9 * 255 * 0.5) {
        const delay = (1 - Math.abs(x - w / 2) / (w / 2)) * 0.5;
        dots.push(x, y, 0, 0, x, y, radius, delay);
      }
    }
  }

  return new Float32Array(dots);
}

export function mountFooterWordmark(canvas: HTMLCanvasElement, footer: HTMLElement, word: string) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const context = ctx;
  const palette = getComputedStyle(canvas);
  const stops = ['--color-script-blue', '--color-iris-cyan', '--color-iris-lilac', '--color-navy']
    .map((token) => palette.getPropertyValue(token).trim());
  const colors = stops.map(readRgb);
  const [navyR, navyG, navyB] = colors[colors.length - 1];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  const { deviceMemory } = navigator as Navigator & { deviceMemory?: number };
  const lowTier = (deviceMemory ?? Infinity) <= 2 || (navigator.hardwareConcurrency || Infinity) <= 4;
  const interactive = () => !reduced.matches && fine.matches && !lowTier;

  let w = 0;
  let h = 0;
  let u = 0;
  let dots = new Float32Array(0);
  let px = OFFSCREEN;
  let py = OFFSCREEN;
  let visible = false;
  let frame = 0;
  let layoutVersion = 0;
  let restingColor: CanvasGradient;
  const ring = { x: 0, y: 0, t: -Infinity };

  function wake() {
    if (visible && w && h && !frame) frame = requestAnimationFrame(draw);
  }

  async function layout() {
    const version = ++layoutVersion;
    await document.fonts.load('100px Anton', word).catch(() => []);
    if (version !== layoutVersion) return;

    const bounds = canvas.getBoundingClientRect();
    w = Math.round(bounds.width);
    h = Math.round(bounds.height);
    u = bounds.height / 660;
    if (!w || !h) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    context.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
    restingColor = context.createLinearGradient(0, 0, w, 0);
    stops.forEach((color, i) => restingColor.addColorStop(i / (stops.length - 1), color));
    dots = sampleWord(word, w, h, u);
    wake();
  }

  function draw(now: number) {
    frame = 0;
    const bounds = canvas.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (window.innerHeight - bounds.top) / bounds.height));
    const rise = reduced.matches ? 1 : progress * 1.5;
    const physics = interactive();
    const age = now - ring.t;
    const ringActive = physics && age < RING_MS;
    const ringR = age * 0.9 * Math.max(u, 0.5);
    const reach = 90 * u;
    let moving = false;
    let displaced = false;

    context.clearRect(0, 0, w, h);
    context.beginPath();
    for (let i = 0; i < dots.length; i += STRIDE) {
      let x = dots[i];
      let y = dots[i + 1];
      let vx = dots[i + 2];
      let vy = dots[i + 3];
      const hx = dots[i + 4];
      const hy = dots[i + 5];
      let cursorForce = false;

      if (physics) {
        if (ringActive) {
          const dx = x - ring.x;
          const dy = y - ring.y;
          const d = Math.hypot(dx, dy);
          const band = 1 - Math.min(1, Math.abs(d - ringR) / 26);
          if (d > 0 && band > 0) {
            const force = band * 3.2 * (1 - age / RING_MS) / d;
            vx += dx * force;
            vy += dy * force;
          }
        }

        if (px !== OFFSCREEN) {
          const dx = x - px;
          const dy = y - py;
          const d = Math.hypot(dx, dy);
          if (d > 0 && d < reach) {
            const force = (1 - d / reach) * 2.6 / d;
            vx += dx * force;
            vy += dy * force;
            cursorForce = true;
          }
        }

        vx = (vx + (hx - x) * 0.05) * 0.84;
        vy = (vy + (hy - y) * 0.05) * 0.84;
        x += vx;
        y += vy;
      }

      const speed = Math.abs(vx) + Math.abs(vy);
      const offset = Math.abs(x - hx) + Math.abs(y - hy);
      if (physics && (speed > 0.02 || offset > 0.05)) {
        const acceleration = Math.abs(vx - dots[i + 2]) + Math.abs(vy - dots[i + 3]);
        if (!cursorForce || speed > 0.02 || acceleration > 0.02) moving = true;
      } else {
        x = hx;
        y = hy;
        vx = 0;
        vy = 0;
      }

      dots[i] = x;
      dots[i + 1] = y;
      dots[i + 2] = vx;
      dots[i + 3] = vy;

      if ((x - hx) ** 2 + (y - hy) ** 2 > (28 * 0.02) ** 2) {
        displaced = true;
      } else {
        drawDot(i);
      }
    }
    context.fillStyle = restingColor;
    context.fill();

    if (displaced) {
      for (let i = 0; i < dots.length; i += STRIDE) {
        const k = Math.min(1, Math.hypot(dots[i] - dots[i + 4], dots[i + 1] - dots[i + 5]) / 28);
        if (k <= 0.02) continue;
        context.beginPath();
        if (drawDot(i)) {
          const position = Math.max(0, Math.min(1, dots[i] / w)) * (colors.length - 1);
          const segment = Math.min(colors.length - 2, Math.floor(position));
          const mix = position - segment;
          const [r, g, b] = colors[segment];
          const [nextR, nextG, nextB] = colors[segment + 1];
          const red = (r + (nextR - r) * mix) * (1 - k) + navyR * k;
          const green = (g + (nextG - g) * mix) * (1 - k) + navyG * k;
          const blue = (b + (nextB - b) * mix) * (1 - k) + navyB * k;
          context.fillStyle = `rgb(${red}, ${green}, ${blue})`;
          context.fill();
        }
      }
    }

    if (moving || ringActive) wake();

    function drawDot(i: number) {
      const t = Math.min(1, Math.max(0, (rise - dots[i + 7]) / 0.5));
      const lift = (1 - t) ** 3 * h;
      if (lift >= h) return false;
      const x = dots[i];
      const y = dots[i + 1] + lift;
      const radius = dots[i + 6];
      if (y - radius >= h) return false;
      context.moveTo(x + radius, y);
      context.arc(x, y, radius, 0, TAU);
      return true;
    }
  }

  function clearPointer() {
    px = py = OFFSCREEN;
    wake();
  }

  canvas.addEventListener('pointermove', (event) => {
    if (!interactive() || event.pointerType === 'touch') return;
    const bounds = canvas.getBoundingClientRect();
    px = event.clientX - bounds.left;
    py = event.clientY - bounds.top;
    wake();
  });
  canvas.addEventListener('pointerleave', clearPointer);
  canvas.addEventListener('pointercancel', clearPointer);
  canvas.addEventListener('pointerdown', (event) => {
    if (!interactive() || event.pointerType === 'touch') return;
    const bounds = canvas.getBoundingClientRect();
    ring.x = event.clientX - bounds.left;
    ring.y = event.clientY - bounds.top;
    ring.t = performance.now();
    wake();
  });

  function onMediaChange() {
    ring.t = -Infinity;
    clearPointer();
  }

  reduced.addEventListener('change', onMediaChange);
  fine.addEventListener('change', onMediaChange);
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', layout, { passive: true });
  new ResizeObserver(layout).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      wake();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      clearPointer();
    }
  }).observe(footer);
}
