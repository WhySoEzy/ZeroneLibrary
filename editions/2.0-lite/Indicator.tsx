/** @jsxImportSource react */
import { useState, type HTMLAttributes } from 'react';
import './Indicator.css';
export interface IndicatorProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  variant?: 'dot' | 'lines' | 'line' | 'number';
  count?: number;
  value?: number; // Zero-based active image.
  defaultValue?: number;
  onValueChange?: (index: number) => void;
}
export function Indicator({
  variant = 'dot',
  count = 3,
  value,
  defaultValue = 0,
  onValueChange,
  className = '',
  ...props
}: IndicatorProps) {
  const [internal, setInternal] = useState(defaultValue);
  const total = Math.max(1, Math.floor(count)),
    selected = Math.max(0, Math.min(total - 1, value ?? internal));
  return (
    <div
      {...props}
      className={`zr-indicator ${className}`}
      data-i-indicator={variant}
      role={variant === 'number' ? 'status' : 'group'}
      aria-label="Image position"
    >
      {variant === 'number'
        ? `${selected + 1}/${total}`
        : Array.from({ length: total }, (_, i) => (
            <button
              key={i}
              type="button"
              data-i-slide={i}
              aria-label={`Go to image ${i + 1}`}
              aria-pressed={i === selected}
              onClick={() => {
                setInternal(i);
                onValueChange?.(i);
              }}
            />
          ))}
    </div>
  );
}
