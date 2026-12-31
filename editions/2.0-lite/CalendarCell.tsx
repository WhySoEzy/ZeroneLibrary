/** @jsxImportSource react */
import { useState, type ButtonHTMLAttributes } from 'react';
import './CalendarCell.css';
export interface CalendarCellProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  today?: boolean;
  defaultSelected?: boolean;
  outside?: boolean;
  inRange?: boolean;
  rangeEdge?: 'start' | 'end';
}
export function CalendarCell({
  selected,
  today,
  'aria-current': ariaCurrent,
  defaultSelected = false,
  outside,
  inRange,
  rangeEdge,
  className = '',
  onClick,
  children,
  ...props
}: CalendarCellProps) {
  const [active, setActive] = useState(defaultSelected);
  return (
    <button
      {...props}
      type="button"
      className={`zr-calendar-cell ${className}`}
      data-outside={outside || undefined}
      data-in-range={inRange || undefined}
      data-range-edge={rangeEdge}
      aria-current={today === undefined ? ariaCurrent : today ? 'date' : undefined}
      aria-pressed={selected ?? active}
      onClick={(event) => {
        if (selected === undefined) setActive(!active);
        onClick?.(event);
      }}
    >
      {rangeEdge ? <span className="zr-calendar-range-endpoint">{children}</span> : children}
    </button>
  );
}
