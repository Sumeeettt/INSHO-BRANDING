/** Recorded views, shared playback speed and drag sensitivity across all objects. */
export function initEventTurntable(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const poster = root.querySelector('img')!;
  const figure = root.closest('figure')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const count = Number(root.dataset.count);
  const sheet = new Image();
  let loaded = false, loading = false, near = false;
  let playing = !reduced.matches;
  let frame = 0, timer = 0;
  let drag: { id: number; x: number; frame: number } | null = null;

  function draw() {
    if (!loaded) return;
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
    ctx!.drawImage(sheet, 0, frame * canvas.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    canvas.setAttribute('aria-valuenow', String(frame + 1));
    canvas.setAttribute('aria-valuetext', `View ${frame + 1} of ${count}`);
  }
  function select(next: number) { frame = ((next % count) + count) % count; draw(); }
  function sync() {
    clearTimeout(timer);
    const active = figure.classList.contains('is-active');
    if (near && active && !loading) {
      loading = true;
      sheet.onload = () => {
        loaded = true;
        canvas.hidden = false;
        poster.hidden = true;
        draw(); sync();
      };
      sheet.src = root.dataset.frames!;
    }
    if (loaded && near && active && playing && !drag && !document.hidden) {
      timer = window.setTimeout(() => { select(frame + 1); sync(); }, 180);
    }
  }
  canvas.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', ' '].includes(e.key)) return;
    e.preventDefault();
    if (e.key === ' ') playing = !playing;
    else {
      playing = false;
      select(e.key === 'Home' ? 0 : e.key === 'End' ? count - 1 : frame + (e.key === 'ArrowRight' ? 1 : -1));
    }
    sync();
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, frame };
    canvas.setPointerCapture(e.pointerId);
    sync();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    select(drag.frame + Math.round((e.clientX - drag.x) / Math.max(1, canvas.clientWidth) * count));
  });
  const release = () => { drag = null; sync(); };
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('pointercancel', release);
  const visibility = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; sync(); });
  visibility.observe(root);
  const state = new MutationObserver(sync);
  state.observe(figure, { attributes: true, attributeFilter: ['class'] });
  const motionChange = () => { if (reduced.matches) playing = false; sync(); };
  reduced.addEventListener('change', motionChange);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', (event) => {
    clearTimeout(timer);
    if (event.persisted) return;
    visibility.disconnect(); state.disconnect();
    reduced.removeEventListener('change', motionChange);
    document.removeEventListener('visibilitychange', sync);
  });
  window.addEventListener('pageshow', sync);
}
