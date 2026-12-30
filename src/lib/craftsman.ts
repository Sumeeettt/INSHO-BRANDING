import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { startSmoothScroll } from './smooth-scroll';
import { routeCraftsmanConnector, type CraftsmanBox } from './craftsman-geometry';

export function initCraftsman(section: HTMLElement): () => void {
  if (section.hasAttribute('data-craft-ready')) return () => {};
  section.setAttribute('data-craft-ready', '');
  gsap.registerPlugin(ScrollTrigger);
  startSmoothScroll();

  const diagram = section.querySelector<HTMLElement>('.craft-diagram')!;
  const svg = section.querySelector<SVGSVGElement>('.craft-connectors')!;
  const center = section.querySelector<HTMLElement>('[data-craft-center]')!;
  const reference = section.querySelector<HTMLElement>('[data-craft-reference]')!;
  const cards = [...section.querySelectorAll<HTMLElement>('[data-craft-card]')];
  const edges = [...section.querySelectorAll<HTMLElement>('.craft-edge')];
  const paths = [...svg.querySelectorAll<SVGPathElement>('[data-connector-path]')];
  const nodes = [...svg.querySelectorAll<SVGCircleElement>('.craft-node')];
  const services = section.querySelector<HTMLElement>('.craft-services')!;
  const serviceItems = [...services.querySelectorAll<HTMLElement>('li')];
  const listeners = new AbortController();
  const { signal } = listeners;
  const media = gsap.matchMedia();
  let disposed = false;
  let refreshFrame = 0;

  // Layout offsets deliberately ignore animated transforms and hover lifts.
  function layoutBox(element: HTMLElement): CraftsmanBox {
    let x = 0;
    let y = 0;
    let current: HTMLElement | null = element;
    while (current && current !== diagram) {
      x += current.offsetLeft;
      y += current.offsetTop;
      current = current.offsetParent as HTMLElement | null;
    }
    return { x, y, width: element.offsetWidth, height: element.offsetHeight };
  }

  function drawConnections() {
    svg.setAttribute('viewBox', `0 0 ${diagram.clientWidth} ${diagram.clientHeight}`);
    const source = layoutBox(center);
    for (const group of svg.querySelectorAll<SVGGElement>('[data-connector]')) {
      const id = group.dataset.connector;
      const target = id === 'references' ? reference : cards.find(card => card.dataset.connection === id);
      if (!target) continue;
      const side = id === 'references' ? 'bottom' : target.dataset.side === 'left' ? 'left' : 'right';
      const route = routeCraftsmanConnector(source, layoutBox(target), side);
      const path = group.querySelector<SVGPathElement>('path')!;
      path.setAttribute('d', route.path);
      const start = group.querySelector('[data-node-start]')!;
      const end = group.querySelector('[data-node-end]')!;
      start.setAttribute('cx', String(route.start.x));
      start.setAttribute('cy', String(route.start.y));
      end.setAttribute('cx', String(route.end.x));
      end.setAttribute('cy', String(route.end.y));
      path.setAttribute('stroke-dasharray', String(path.getTotalLength()));
    }
  }

  drawConnections();
  ScrollTrigger.addEventListener('refreshInit', drawConnections);

  media.add({
    reduced: '(prefers-reduced-motion: reduce)',
    mobile: '(max-width: 760px)',
    all: 'all',
  }, context => {
    drawConnections();
    if (context.conditions?.reduced) return;

    if (context.conditions?.mobile) {
      const reveal = (element: Element | Element[], trigger: Element, extra: gsap.TweenVars = {}) => {
        gsap.from(element, {
          autoAlpha: 0, y: 12, duration: 0.42, ease: 'power2.out', ...extra,
          scrollTrigger: { trigger, start: 'top 100%', toggleActions: 'play none none reverse' },
        });
      };
      reveal(section.querySelector('.craft-heading')!, section.querySelector('.craft-heading')!);
      reveal(center, center, { scale: 0.97 });
      reveal(reference, reference);
      cards.forEach(card => reveal(card, card));
      reveal(serviceItems, services, { stagger: 0.035, y: 8 });
      return;
    }

    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: section,
        // Assemble during entry without a pin spacer holding back the next section.
        start: 'top 100%',
        end: 'top 5%',
        scrub: 0.18,
        invalidateOnRefresh: true,
      },
    });

    timeline.fromTo('.craft-eyebrow span', { autoAlpha: 0, y: 6, letterSpacing: '0.3em' },
      { autoAlpha: 1, y: 0, letterSpacing: '0.16em', duration: 12, ease: 'power1.out' }, 0);
    timeline.fromTo('.craft-title-text', { yPercent: 110, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, duration: 15, ease: 'power2.out' }, 0);
    timeline.fromTo(center, { autoAlpha: 0, scale: 0.9, filter: 'blur(3px)' },
      { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 15, ease: 'power1.out' }, 15);

    timeline.fromTo(paths, { strokeDashoffset: (_, target: SVGPathElement) => target.getTotalLength() },
      { strokeDashoffset: 0, duration: 12, stagger: 0.45 }, 30);
    timeline.fromTo(nodes, { autoAlpha: 0 }, { autoAlpha: 1, duration: 2, stagger: 0.12 }, 42);

    for (let row = 1; row <= 3; row++) {
      const pair = cards.filter(card => Number(card.dataset.row) === row);
      timeline.fromTo(pair, {
        autoAlpha: 0, x: (_, target: HTMLElement) => target.dataset.side === 'left' ? -40 : 40, scale: 0.97,
      }, { autoAlpha: 1, x: 0, scale: 1, duration: 10, stagger: 0.6, ease: 'power2.out' }, 45 + (row - 1) * 8);
    }
    timeline.fromTo(reference, { autoAlpha: 0, y: 12, scale: 0.97 },
      { autoAlpha: 1, y: 0, scale: 1, duration: 7, ease: 'power2.out' }, 68);
    // Four pixels of depth, on a separate axis from each card's reveal/hover.
    timeline.fromTo(cards, { y: 4 }, { y: 0, duration: 30, immediateRender: false }, 55);

    timeline.fromTo(edges, { '--edge-turn': '-100deg' },
      { '--edge-turn': '260deg', duration: 7, stagger: 1, immediateRender: false }, 75);
    timeline.to(edges, { '--edge-light': 0.65, duration: 1, stagger: 1 }, 75);
    timeline.to(edges, { '--edge-light': 0, duration: 1.5, stagger: 1 }, 81.5);
    timeline.fromTo(services, { autoAlpha: 0, y: 10 },
      { autoAlpha: 1, y: 0, duration: 5, ease: 'power1.out' }, 90);
    timeline.fromTo(serviceItems, { autoAlpha: 0, y: 6 },
      { autoAlpha: 1, y: 0, duration: 4, stagger: 0.4, ease: 'power1.out' }, 92.4);
    timeline.to({}, { duration: 0.1 }, 99.9);
  }, section);

  function connectHover(element: HTMLElement, id?: string) {
    const groups = [...svg.querySelectorAll<SVGGElement>(id ? `[data-connector="${id}"]` : '[data-connector]')];
    const update = () => groups.forEach(group => group.classList.toggle('is-highlighted',
      element.matches(':hover') || element.contains(document.activeElement)));
    for (const name of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) {
      element.addEventListener(name, update, { signal });
    }
  }
  cards.forEach(card => connectHover(card, card.dataset.connection));
  connectHover(center);
  connectHover(reference, 'references');

  let lastSize = '';
  const observer = new ResizeObserver(([entry]) => {
    const size = `${Math.round(entry.contentRect.width)}:${Math.round(entry.contentRect.height)}`;
    if (lastSize === size) return;
    lastSize = size;
    cancelAnimationFrame(refreshFrame);
    refreshFrame = requestAnimationFrame(() => {
      drawConnections();
      ScrollTrigger.refresh();
    });
  });
  observer.observe(diagram);
  document.fonts.ready.then(() => {
    if (!disposed) ScrollTrigger.refresh();
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    listeners.abort();
    observer.disconnect();
    cancelAnimationFrame(refreshFrame);
    ScrollTrigger.removeEventListener('refreshInit', drawConnections);
    media.revert();
    section.removeAttribute('data-craft-ready');
  }
  window.addEventListener('pagehide', event => { if (!event.persisted) dispose(); }, { signal });
  document.addEventListener('astro:before-swap', dispose, { signal });
  return dispose;
}
