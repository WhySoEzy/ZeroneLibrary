/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { useEffect, useRef, useState, type HTMLAttributes } from 'react';
import './Calendar.css';
import { CalendarCell } from './CalendarCell';
import { Icon } from './Icon';
import { Button } from './Button';
import {
  calendarDays,
  dateKey,
  moveDate,
  parseDate,
  nextCalendarRange,
  type CalendarRange,
} from './CalendarModel';

export interface CalendarProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect' | 'defaultValue'> {
  year?: number;
  month?: number; // 1–12; omit year/month for a live local calendar.
  defaultMonth?: string; // Initial YYYY-MM; month navigation remains uncontrolled.
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  range?: { start: string; end: string };
  selectionMode?: 'single' | 'range';
  defaultRange?: CalendarRange;
  onRangeChange?: (range: CalendarRange) => void;
  firstWeekday?: number;
  locale?: string;
  showToday?: boolean;
  monthYearLabel?: string;
  datesOnly?: boolean;
  today?: string | null; // Override the current-day marker, or hide it with null.
  onValueChange?: (value: string) => void;
  onMonthChange?: (year: number, month: number) => void;
}
export function Calendar({
  year,
  month,
  defaultMonth,
  value,
  defaultValue = '',
  min,
  max,
  range,
  defaultRange,
  selectionMode = 'single',
  onRangeChange,
  firstWeekday,
  locale = 'en-US',
  showToday = false,
  monthYearLabel,
  datesOnly = false,
  today,
  onValueChange,
  onMonthChange,
  className = '',
  ...props
}: CalendarProps) {
  const labels = useZeroneLabels();
  const [localToday, setLocalToday] = useState(() => new Date());
  const [visible, setVisible] = useState(
    () =>
      parseDate(defaultMonth ? defaultMonth + '-01' : '') ??
      parseDate(value ?? defaultValue) ??
      new Date(),
  );
  const [internal, setInternal] = useState(defaultValue);
  const [internalRange, setInternalRange] = useState(defaultRange);
  const currentRange = range ?? internalRange,
    isRange = selectionMode === 'range' || Boolean(range || defaultRange);
  const [focus, setFocus] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const navigated = useRef(false);
  const y = year ?? visible.getFullYear(),
    m = month ?? visible.getMonth() + 1;
  const todayDate = parseDate(today ?? '') ?? localToday;
  const todayKey = dateKey(todayDate);
  const selected = value ?? internal;
  const title = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(y, m - 1, 1),
  );
  const disabled = (key: string) => Boolean((min && key < min) || (max && key > max));
  const navigate = (date: Date) => {
    navigated.current = true;
    setVisible(date);
    onMonthChange?.(date.getFullYear(), date.getMonth() + 1);
  };
  const choose = (key: string) => {
    if (!disabled(key)) {
      if (isRange) {
        const next = nextCalendarRange(currentRange, key);
        setInternalRange(next);
        onRangeChange?.(next);
      }
      setInternal(key);
      setFocus(key);
      onValueChange?.(key);
    }
  };
  useEffect(() => {
    const refresh = () => {
      const now = new Date();
      setLocalToday(now);
      if (!navigated.current && !defaultMonth && year === undefined && month === undefined)
        setVisible(now);
    };
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [year, month, defaultMonth]);
  useEffect(() => {
    if (focus) root.current?.querySelector<HTMLButtonElement>(`[data-date="${focus}"]`)?.focus();
  }, [focus, y, m]);
  const days = calendarDays(y, m, firstWeekday);
  const active = [focus, selected, todayKey, ...days.map(dateKey)].find(
    (key) =>
      parseDate(key)?.getMonth() === m - 1 && parseDate(key)?.getFullYear() === y && !disabled(key),
  );
  return (
    <div
      {...props}
      ref={root}
      data-zr-calendar="" className={`zr-calendar ${className}`}
      data-dates-only={datesOnly || undefined}
      data-calendar-live={
        year === undefined && month === undefined && !defaultMonth ? '' : undefined
      }
      data-year={y}
      data-month={m}
      data-value={selected}
      data-min={min}
      data-max={max}
      data-selection-mode={isRange ? 'range' : 'single'}
      data-range-start={currentRange?.start}
      data-range-end={currentRange?.end}
      data-locale={locale}
    >
      {!datesOnly && (
        <>
          <header>
            <Button
              tone="neutral"
              variant="ghost"
              className="zr-calendar-nav"
              aria-label={labels.previousMonth}
              startIcon={
                <Icon
                  name="caretLeft"
                  size={20}
                />
              }
              onClick={() => navigate(new Date(y, m - 2, 1))}
            />
            <button
              type="button"
              className="zr-calendar-heading"
              aria-label={labels.chooseMonthYear}
              onClick={() => {
                const panel = root.current?.querySelector<HTMLElement>('[data-calendar-jump]');
                if (panel) panel.hidden = !panel.hidden;
              }}
            >
              <strong aria-live="polite">{monthYearLabel ?? title}</strong>
            </button>
            <Button
              tone="neutral"
              variant="ghost"
              className="zr-calendar-nav"
              aria-label={labels.nextMonth}
              startIcon={
                <Icon
                  name="caretRight"
                  size={20}
                />
              }
              onClick={() => navigate(new Date(y, m, 1))}
            />
          </header>
          <div
            data-calendar-jump
            hidden
          >
            <select
              aria-label={labels.month}
              value={m}
              onChange={(e) => navigate(new Date(y, +e.target.value - 1, 1))}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option
                  key={i}
                  value={i + 1}
                >
                  {new Intl.DateTimeFormat(locale, { month: 'long' }).format(new Date(y, i, 1))}
                </option>
              ))}
            </select>
            <input
              aria-label={labels.year}
              type="number"
              min="100"
              max="9999"
              value={y}
              onChange={(e) => {
                const next = +e.target.value;
                if (next >= 100 && next <= 9999) navigate(new Date(next, m - 1, 1));
              }}
            />
          </div>
        </>
      )}
      <table
        role="grid"
        aria-label={title}
      >
        {!datesOnly && (
          <thead>
            <tr>
              {Array.from({ length: 7 }, (_, i) => (
                <th
                  key={i}
                  scope="col"
                >
                  {new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(
                    new Date(2024, 0, i + 1),
                  )}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {Array.from({ length: days.length / 7 }, (_, row) => (
            <tr key={row}>
              {days.slice(row * 7, row * 7 + 7).map((date) => {
                const key = dateKey(date),
                  outside = date.getMonth() !== m - 1;
                const rangeEdge =
                  key === currentRange?.start
                    ? 'start'
                    : key === currentRange?.end
                      ? 'end'
                      : undefined;
                const inRange = Boolean(
                  currentRange?.end && key >= currentRange.start && key <= currentRange.end,
                );
                return (
                  <td
                    key={key}
                    data-in-range={inRange || undefined}
                  >
                    <CalendarCell
                      data-date={key}
                      outside={outside}
                      inRange={inRange}
                      rangeEdge={rangeEdge}
                      aria-label={new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(
                        date,
                      )}
                      today={today !== null && key === todayKey}
                      disabled={disabled(key)}
                      tabIndex={key === active ? 0 : -1}
                      selected={isRange ? Boolean(rangeEdge) : key === selected}
                      onClick={() => {
                        if (outside) navigate(date);
                        choose(key);
                      }}
                      onKeyDown={(e) => {
                        if (
                          ![
                            'ArrowLeft',
                            'ArrowRight',
                            'ArrowUp',
                            'ArrowDown',
                            'Home',
                            'End',
                            'PageUp',
                            'PageDown',
                          ].includes(e.key)
                        )
                          return;
                        e.preventDefault();
                        let next = moveDate(date, e.key, e.shiftKey);
                        const key = dateKey(next);
                        if (disabled(key)) return;
                        navigate(next);
                        setFocus(key);
                      }}
                    >
                      {date.getDate()}
                    </CalendarCell>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {showToday && !datesOnly && (
        <footer>
          <Button
            tone="neutral"
            variant="outline"
            size="small"
            disabled={disabled(todayKey)}
            onClick={() => {
              navigate(todayDate);
              choose(todayKey);
            }}
          >
            {labels.today}
          </Button>
        </footer>
      )}
    </div>
  );
}
