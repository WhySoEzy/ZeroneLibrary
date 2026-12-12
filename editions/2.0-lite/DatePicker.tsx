/** @jsxImportSource react */
import { useEffect, useRef, useState } from 'react';
import { DateField, type DateFieldProps } from './DateField';
import { Calendar } from './Calendar';
import { parseDate, type CalendarRange } from './CalendarModel';
import './DatePicker.css';

export interface DatePickerProps
  extends Omit<
    DateFieldProps,
    'value' | 'defaultValue' | 'onChange' | 'range' | 'onCalendarClick' | 'min' | 'max'
  > {
  value?: string;
  defaultValue?: string;
  defaultOpen?: boolean;
  open?: boolean;
  range?: boolean;
  onEndValueChange?: (value: string) => void;
  onRangeChange?: (range: CalendarRange) => void;
  calendarLayout?: 'overlay' | 'contained';
  year?: number;
  month?: number;
  min?: string;
  max?: string;
  locale?: string;
  firstWeekday?: number;
  onValueChange?: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
  keepOpenOnPointerDownWithin?: HTMLElement | null;
}
const displayDate = (value: string) =>
  parseDate(value) ? value.split('-').reverse().join('/') : value;
export function DatePicker({
  value,
  defaultValue = '',
  endValue,
  defaultEndValue = '',
  range = false,
  onEndValueChange,
  onEndChange,
  onRangeChange,
  open: controlledOpen,
  defaultOpen = false,
  calendarLayout = 'overlay',
  year,
  month,
  min,
  max,
  locale,
  firstWeekday,
  onValueChange,
  onOpenChange,
  keepOpenOnPointerDownWithin,
  className = '',
  ...props
}: DatePickerProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [internalEnd, setInternalEnd] = useState(defaultEndValue);
  const [internalOpen, setOpen] = useState(defaultOpen && !props.disabled);
  const open = !props.disabled && (controlledOpen ?? internalOpen);
  const previousOpen = useRef(open);
  useEffect(() => {
    if (previousOpen.current !== open) {
      previousOpen.current = open;
      onOpenChange?.(open);
    }
  }, [open, onOpenChange]);
  useEffect(() => {
    if (props.disabled) setOpen(false);
  }, [props.disabled]);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const initial = parseDate(value ?? defaultValue) ?? new Date();
    return { year: year ?? initial.getFullYear(), month: month ?? initial.getMonth() + 1 };
  });
  const root = useRef<HTMLDivElement>(null);
  const selected = value ?? internalValue;
  const selectedEnd = endValue ?? internalEnd;
  const select = (next: string) => {
    setInternalValue(next);
    onValueChange?.(next);
  };
  const selectEnd = (next: string) => {
    setInternalEnd(next);
    onEndValueChange?.(next);
  };
  const parseText = (text: string) => {
    const key = text.split('/').reverse().join('-');
    return parseDate(key) ? key : text;
  };
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !root.current?.contains(target) &&
        !keepOpenOnPointerDownWithin?.contains(target)
      )
        setOpen(false);
    };
    document.addEventListener('pointerdown', close, true);
    return () => document.removeEventListener('pointerdown', close, true);
  }, [open, keepOpenOnPointerDownWithin]);
  useEffect(() => {
    const date = parseDate(selected);
    if (date) setVisibleMonth({ year: date.getFullYear(), month: date.getMonth() + 1 });
  }, [selected]);
  return (
    <div
      ref={root}
      className={`date-picker ${className}`}
      data-calendar-layout={calendarLayout}
      data-open={open || undefined}
      data-calendar-current={year === undefined && month === undefined ? '' : undefined}
      onClick={(event) => {
        if (!props.disabled && event.target instanceof HTMLInputElement) setOpen(true);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false);
          root.current?.querySelector('input')?.focus();
        }
        if (
          !props.disabled &&
          event.key === 'ArrowDown' &&
          event.target instanceof HTMLInputElement
        ) {
          event.preventDefault();
          setOpen(true);
          requestAnimationFrame(() =>
            root.current
              ?.querySelector<HTMLButtonElement>('.calendar [data-date][tabindex="0"]')
              ?.focus(),
          );
        }
      }}
    >
      <DateField
        {...props}
        range={range}
        value={displayDate(selected)}
        endValue={range ? displayDate(selectedEnd) : undefined}
        onCalendarClick={() => setOpen(!open)}
        onChange={(event) => select(parseText(event.target.value))}
        onEndChange={(event) => {
          selectEnd(parseText(event.target.value));
          onEndChange?.(event);
        }}
      />
      <div
        className="date-picker-popup"
        hidden={!open}
      >
        <Calendar
          {...visibleMonth}
          value={selected}
          min={min}
          max={max}
          locale={locale}
          firstWeekday={firstWeekday}
          showToday
          selectionMode={range ? 'range' : 'single'}
          range={range ? { start: selected, end: selectedEnd } : undefined}
          onRangeChange={(next) => {
            select(next.start);
            selectEnd(next.end);
            onRangeChange?.(next);
            if (next.end) {
              setOpen(false);
              root.current?.querySelector('input')?.focus();
            }
          }}
          onMonthChange={(year, month) => setVisibleMonth({ year, month })}
          onValueChange={(next) => {
            if (range) return;
            select(next);
            setOpen(false);
            root.current?.querySelector('input')?.focus();
          }}
        />
      </div>
    </div>
  );
}
