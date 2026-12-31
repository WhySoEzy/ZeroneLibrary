/** @jsxImportSource react */
import { useState, type CSSProperties, type ReactNode, type HTMLAttributes } from 'react';
import './SegmentedControls.css';
export interface SegmentOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}
export interface SegmentedControlsProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  items: SegmentOption[];
  disabled?: boolean;
  shape?: 'rounded' | 'pill';
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}
export function SegmentedControls({
  items,
  disabled = false,
  shape = 'rounded',
  value,
  defaultValue,
  onValueChange,
  className = '',
  style,
  ...props
}: SegmentedControlsProps) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.value),
    selected = value ?? internal;
  return (
    <div
      {...props}
      className={`zr-segments ${className}`}
      role="group"
      aria-label={props['aria-label'] || 'Segmented options'}
      data-s-segments=""
      data-item-only={items.length === 1 || undefined}
      data-shape={shape}
      style={{ '--segment-count': items.length, ...style } as CSSProperties}
    >
      {items.map((item) => (
        <button
          type="button"
          key={item.value}
          data-value={item.value}
          aria-pressed={item.value === selected}
          disabled={disabled || item.disabled}
          onClick={() => {
            setInternal(item.value);
            onValueChange?.(item.value);
          }}
          onKeyDown={(e) => {
            const buttons = [
                ...e.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>(
                  'button:not(:disabled)',
                ),
              ],
              i = buttons.indexOf(e.currentTarget),
              next =
                e.key === 'ArrowRight'
                  ? (i + 1) % buttons.length
                  : e.key === 'ArrowLeft'
                    ? (i + buttons.length - 1) % buttons.length
                    : e.key === 'Home'
                      ? 0
                      : e.key === 'End'
                        ? buttons.length - 1
                        : -1;
            if (next >= 0) {
              e.preventDefault();
              buttons[next].focus();
              buttons[next].click();
            }
          }}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
