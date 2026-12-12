// Shared local-date arithmetic. No UTC conversion, so dates do not shift by timezone.
export const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export function parseDate(value = '') {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(+match[1], +match[2] - 1, +match[3]);
  return dateKey(date) === value ? date : null;
}
export function calendarDays(year: number, month: number, firstWeekday?: number) {
  const first = new Date(year, month - 1, 1);
  const offset = firstWeekday ?? (first.getDay() + 6) % 7;
  const count = Math.ceil((offset + new Date(year, month, 0).getDate()) / 7) * 7;
  return Array.from({ length: count }, (_, index) => new Date(year, month - 1, index - offset + 1));
}
export function moveDate(date: Date, key: string, shift = false) {
  const next = new Date(date);
  if (key === 'PageUp' || key === 'PageDown') {
    const day = next.getDate();
    next.setDate(1);
    next.setMonth(next.getMonth() + (key === 'PageUp' ? -1 : 1) * (shift ? 12 : 1));
    next.setDate(Math.min(day, new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()));
  } else
    next.setDate(
      next.getDate() +
        ({
          ArrowLeft: -1,
          ArrowRight: 1,
          ArrowUp: -7,
          ArrowDown: 7,
          Home: -(next.getDay() + 6) % 7,
          End: 6 - ((next.getDay() + 6) % 7),
        }[key] ?? 0),
    );
  return next;
}
export interface CalendarRange {
  start: string;
  end: string;
}
/** First click starts a new interval; second click completes it in date order. */
export function nextCalendarRange(current: CalendarRange | undefined, key: string): CalendarRange {
  if (!current?.start || current.end) return { start: key, end: '' };
  return key < current.start
    ? { start: key, end: current.start }
    : { start: current.start, end: key };
}
