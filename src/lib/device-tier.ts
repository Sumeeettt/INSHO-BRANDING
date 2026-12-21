export type DeviceTier = 'low' | 'mid' | 'high';

export function getDeviceTier(): DeviceTier {
  if (typeof window === 'undefined') return 'mid';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'low';
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;
  const mobile = window.matchMedia('(pointer: coarse)').matches;
  if (memory <= 2 || cores <= 4) return 'low';
  if (mobile || memory <= 4) return 'mid';
  return 'high';
}

export function getMaxPixelRatio(tier: DeviceTier): number {
  return tier === 'high' ? 2 : tier === 'mid' ? 1.5 : 1;
}
