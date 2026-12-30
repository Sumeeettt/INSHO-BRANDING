// A perspective preview for event artwork supplied as a single transparent image.
export function mountEventArtViewer(container: HTMLElement) {
  let image: HTMLImageElement | null = null;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointers = new Map<number, { x: number; y: number }>();
  let angle = 0;
  let angleTarget = 0;
  let tilt = 0;
  let tiltTarget = 0;
  let zoom = 1;
  let zoomTarget = 1;
  let velocity = 0;
  let pinchDistance = 0;
  let lastInteraction = 0;
  let visible = false;
  let frame = 0;
  let activation = 0;
  let disposeModel: (() => void) | undefined;

  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

  function wake() {
    if (!frame && visible && image) frame = requestAnimationFrame(render);
  }

  function render(now: number) {
    frame = 0;
    if (!image) return;
    const idle = !motion.matches && !pointers.size && now - lastInteraction > 2000;
    if (!pointers.size) {
      angleTarget = clamp(angleTarget + velocity, -36, 36);
      velocity *= 0.86;
    }
    const idleAngle = idle ? Math.sin(now / 2450) * 12 : 0;
    const float = idle ? Math.sin(now / 1050) * 3 : 0;
    const easing = motion.matches ? 1 : 0.2;
    angle += (angleTarget + idleAngle - angle) * easing;
    tilt += (tiltTarget - tilt) * easing;
    zoom += (zoomTarget - zoom) * easing;
    image.style.transform = `perspective(800px) translateY(${float}px) rotateX(${tilt}deg) rotateY(${angle}deg) scale(${zoom})`;
    if (!motion.matches) wake();
  }

  function activate(figure: HTMLElement) {
    const current = ++activation;
    disposeModel?.();
    disposeModel = undefined;
    image?.style.removeProperty('transform');
    image = figure.querySelector('img');
    pointers.clear();
    angle = angleTarget = tilt = tiltTarget = velocity = pinchDistance = 0;
    zoom = zoomTarget = 1;
    lastInteraction = performance.now();
    wake();

    const url = figure.dataset.modelUrl;
    const model = figure.querySelector<HTMLElement>('.object-model');
    if (!url || !model) return;
    const showFallback = () => {
      if (current !== activation) return;
      model.classList.remove('is-ready');
      image = figure.querySelector('img');
      wake();
    };
    import('../components/home/ModelViewer.jsx').then(({ mountModelViewer }) => {
      if (current !== activation) return;
      const unmount = mountModelViewer(model, url, () => {
        if (current !== activation) return;
        model.classList.add('is-ready');
        image?.style.removeProperty('transform');
        image = null;
      }, showFallback);
      disposeModel = () => {
        model.classList.remove('is-ready');
        unmount();
      };
    }).catch(showFallback);
  }

  function interacted() {
    lastInteraction = performance.now();
    wake();
  }

  function distanceBetweenPointers() {
    const [first, second] = pointers.values();
    return second ? Math.hypot(first.x - second.x, first.y - second.y) : 0;
  }

  container.addEventListener('pointerdown', (event) => {
    if (!image || event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    container.setPointerCapture(event.pointerId);
    pinchDistance = distanceBetweenPointers();
    velocity = 0;
    interacted();
  });
  container.addEventListener('pointermove', (event) => {
    if (!image) return;
    const previous = pointers.get(event.pointerId);
    if (previous) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const distance = distanceBetweenPointers();
      if (distance && pinchDistance) {
        zoomTarget = clamp(zoomTarget * distance / pinchDistance, 0.7, 1.4);
        velocity = 0;
      } else if (pointers.size === 1) {
        const delta = (event.clientX - previous.x) * 0.32;
        angleTarget = clamp(angleTarget + delta, -36, 36);
        velocity = motion.matches ? 0 : clamp(delta, -4, 4);
      }
      pinchDistance = distance;
      interacted();
    } else if (!motion.matches && event.pointerType === 'mouse') {
      const bounds = container.getBoundingClientRect();
      tiltTarget = clamp((0.5 - (event.clientY - bounds.top) / bounds.height) * 10, -5, 5);
      wake();
    }
  });
  function endPointer(event: PointerEvent) {
    if (!pointers.delete(event.pointerId)) return;
    pinchDistance = distanceBetweenPointers();
    if (event.type === 'pointercancel') velocity = 0;
    interacted();
  }
  container.addEventListener('pointerup', endPointer);
  container.addEventListener('pointercancel', endPointer);
  container.addEventListener('lostpointercapture', endPointer);
  container.addEventListener('pointerleave', () => { tiltTarget = 0; wake(); });
  container.addEventListener('wheel', (event) => {
    if (!image || (!event.ctrlKey && !event.metaKey)) return;
    event.preventDefault();
    zoomTarget = clamp(zoomTarget * Math.exp(-event.deltaY * 0.003), 0.7, 1.4);
    interacted();
  }, { passive: false });

  function reset() {
    angleTarget = tiltTarget = velocity = 0;
    zoomTarget = 1;
    interacted();
  }

  container.addEventListener('dblclick', reset);
  container.addEventListener('keydown', (event) => {
    if (!image) return;
    switch (event.key) {
      case 'ArrowLeft': angleTarget = clamp(angleTarget - 8, -36, 36); break;
      case 'ArrowRight': angleTarget = clamp(angleTarget + 8, -36, 36); break;
      case '+':
      case '=': zoomTarget = clamp(zoomTarget + 0.1, 0.7, 1.4); break;
      case '-': zoomTarget = clamp(zoomTarget - 0.1, 0.7, 1.4); break;
      case '0': reset(); break;
      default: return;
    }
    event.preventDefault();
    interacted();
  });

  motion.addEventListener('change', reset);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }).observe(container);

  return activate;
}
