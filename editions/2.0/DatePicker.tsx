/** @jsxImportSource react */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useFieldOverlay } from './FloatingLayer';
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
  /** Auto-position the overlay by default. Contained calendars always stay in flow. */
  portal?: boolean;
  portalContainer?: HTMLElement | null;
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
  inverse = false,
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
  portal,
  portalContainer,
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
  const [internalOpen, setInternalOpen] = useState(defaultOpen && !props.disabled);
  const open = !props.disabled && (controlledOpen ?? internalOpen);
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    else if (open !== next) onOpenChange?.(next);
  };
  const previousOpen = useRef(open);
  useEffect(() => {
    if (previousOpen.current !== open) {
      previousOpen.current = open;
      if (controlledOpen === undefined) onOpenChange?.(open);
    }
  }, [open, onOpenChange, controlledOpen]);
  useEffect(() => {
    if (props.disabled) setInternalOpen(false);
  }, [props.disabled]);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const initial = parseDate(value ?? defaultValue) ?? new Date();
    return { year: year ?? initial.getFullYear(), month: month ?? initial.getMonth() + 1 };
  });
  const root = useRef<HTMLDivElement>(null);
  const { ref: popupRef, host } = useFieldOverlay(
    open && calendarLayout === 'overlay', root, '.zr-date-control', setOpen, portal, portalContainer,
  );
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
    const close = (event: Event) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !root.current?.contains(target) &&
        !popupRef.current?.contains(target) &&
        !keepOpenOnPointerDownWithin?.contains(target)
      )
        setOpen(false);
    };
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('focusin', close, true);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      document.removeEventListener('focusin', close, true);
    };
  }, [open, keepOpenOnPointerDownWithin, controlledOpen, onOpenChange, popupRef]);
  useEffect(() => {
    const date = parseDate(selected);
    if (date) setVisibleMonth({ year: date.getFullYear(), month: date.getMonth() + 1 });
  }, [selected]);
  const popup = (
    <div
      ref={popupRef}
      className="zr-date-picker-popup"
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
  );
  return (
    <div
      ref={root}
      className={`zr-date-picker ${className}`}
      data-calendar-layout={calendarLayout}
      data-open={open || undefined}
      data-calendar-current={year === undefined && month === undefined ? '' : undefined}
      onClick={(event) => {
        if (!props.disabled && event.target instanceof HTMLInputElement) setOpen(true);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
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
            popupRef.current
              ?.querySelector<HTMLButtonElement>('[data-zr-calendar] [data-date][tabindex="0"]')
              ?.focus(),
          );
        }
      }}
    >
      <DateField
        {...props}
        inverse={inverse}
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
      {host ? createPortal(popup, host) : popup}
    </div>
  );
}
