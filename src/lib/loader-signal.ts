const EVENT = 'insho:loader-done';
const root = () => document.documentElement;

export function markLoaderDone() {
  if (root().dataset.loaderDone) return;
  root().dataset.loaderDone = 'true';
  document.dispatchEvent(new Event(EVENT));
}

export function onLoaderDone(run: () => void) {
  if (root().dataset.loaderDone) run();
  else document.addEventListener(EVENT, run, { once: true });
}
