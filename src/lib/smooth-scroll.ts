import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let lenis: Lenis | null = null;

export function startSmoothScroll(): Lenis | null {
  if (lenis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return lenis;
  gsap.registerPlugin(ScrollTrigger);
  lenis = new Lenis({
    lerp: 0.085,
    wheelMultiplier: 0.9,
    syncTouch: false,
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis!.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function holdScroll(hold: boolean) {
  const l = startSmoothScroll();
  if (l) {
    if (hold) l.stop();
    else l.start();
  }
  document.documentElement.style.overflow = hold ? 'hidden' : '';
}
