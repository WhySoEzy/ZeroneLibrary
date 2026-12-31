export function progressPercent(value: number, max = 100) {
  return Math.max(0, Math.min(100, Number.isFinite(value) && max > 0 ? (value / max) * 100 : 0));
}
