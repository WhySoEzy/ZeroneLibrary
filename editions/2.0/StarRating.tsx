/** @jsxImportSource react */
import { useState, type HTMLAttributes } from 'react';
import { starAssets } from './SAssets';
import './StarRating.css';
import { ratingAtPointer } from './ComponentState';
export interface StarRatingProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  count?: number;
  value?: number;
  defaultValue?: number;
  allowHalf?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  onValueChange?: (value: number) => void;
}
export function StarRating({
  count = 5,
  value,
  defaultValue = 4,
  allowHalf = true,
  readOnly = false,
  disabled = false,
  onValueChange,
  className = '',
  ...props
}: StarRatingProps) {
  const [internal, setInternal] = useState(defaultValue),
    [hover, setHover] = useState<number | null>(null),
    current = value ?? internal,
    display = hover ?? current;
  const change = (next: number) => {
    if (disabled || readOnly) return;
    setInternal(next);
    onValueChange?.(next);
  };
  const at = (index: number, element: HTMLElement, x: number) =>
    ratingAtPointer(
      index,
      x - element.getBoundingClientRect().left,
      element.getBoundingClientRect().width,
      allowHalf,
    );
  return (
    <div
      {...props}
      className={`zr-rating ${className}`}
      role="radiogroup"
      aria-label={props['aria-label'] || 'Rating'}
      data-s-rating=""
      data-value={current}
      data-half={allowHalf}
      data-readonly={readOnly || undefined}
      onMouseLeave={(event) => {
        setHover(null);
        props.onMouseLeave?.(event);
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={Math.ceil(current) === i + 1}
          aria-label={`${i + 1} star${i ? 's' : ''}`}
          disabled={disabled || readOnly}
          onMouseMove={(event) => {
            if (!disabled && !readOnly) setHover(at(i, event.currentTarget, event.clientX));
          }}
          onClick={(event) => {
            change(event.detail ? at(i, event.currentTarget, event.clientX) : i + 1);
            setHover(null);
          }}
          onKeyDown={(e) => {
            const next =
              e.key === 'ArrowRight' || e.key === 'ArrowUp'
                ? Math.min(count, current + (allowHalf ? 0.5 : 1))
                : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
                  ? Math.max(0, current - (allowHalf ? 0.5 : 1))
                  : e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? count
                      : null;
            if (next !== null) {
              e.preventDefault();
              change(next);
            }
          }}
        >
          <span
            className="zr-rating-star"
            data-fill={display >= i + 1 ? 'full' : display > i ? 'half' : 'empty'}
            style={{ maskImage: `url("${starAssets.fill}")` }}
            aria-hidden="true"
          />
        </button>
      ))}
    </div>
  );
}
