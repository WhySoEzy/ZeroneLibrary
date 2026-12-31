/** @jsxImportSource react */
import {
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent,
} from 'react';
import { Tooltip } from './Tooltip';
import './Slider.css';
export const sliderDefaults = { handleSize: 20 as const };
export function SliderThumb({ className = '', ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...props}
      className={`zr-slider-thumb ${className}`}
    />
  );
}
export interface SliderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  variant?: 'continuous' | 'range' | 'discrete';
  appearance?: 'classic' | 'inline';
  ticks?: boolean;
  min?: number;
  max?: number;
  step?: number;
  value?: number | [number, number];
  defaultValue?: number | [number, number];
  size?: 20 | 24;
  disabled?: boolean;
  showValue?: boolean;
  onValueChange?: (value: number | [number, number]) => void;
}
export function Slider({
  variant = 'continuous',
  appearance = 'classic',
  ticks,
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  size = sliderDefaults.handleSize,
  disabled = false,
  showValue = false,
  onValueChange,
  className = '',
  style,
  ...props
}: SliderProps) {
  const drag = useRef<{ pointer: number; index: number } | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const effectiveStep = variant === 'discrete' && step === 1 && max > min ? (max - min) / 8 : step;
  const tickCount =
    variant === 'discrete'
      ? Math.max(0, Math.min(101, Math.ceil((max - min) / effectiveStep - 1e-9) - 1))
      : 8;
  const [internal, setInternal] = useState<number | [number, number]>(
      defaultValue ?? (variant === 'range' ? [36, 64] : variant === 'discrete' ? 37.5 : 20),
    ),
    raw = value ?? internal,
    snap = (v: number) =>
      Math.max(min, Math.min(max, min + Math.round((v - min) / effectiveStep) * effectiveStep)),
    current = variant === 'discrete' ? (Array.isArray(raw) ? raw.map(snap) : snap(raw)) : raw,
    values = Array.isArray(current) ? current : [current],
    percent = (v: number) => Math.max(0, Math.min(100, ((v - min) / (max - min || 1)) * 100)),
    low = values.length === 2 ? percent(values[0]) : 0,
    high = percent(values.at(-1)!);
  const position = (percentage: number) =>
    appearance === 'inline' ? `max(0.625rem, calc(${percentage}% - 0.375rem))` : `${percentage}%`;
  const change = (index: number, next: number) => {
    const result =
      values.length === 2
        ? ([
            index === 0 ? Math.min(next, values[1]) : values[0],
            index === 1 ? Math.max(next, values[0]) : values[1],
          ] as [number, number])
        : next;
    setInternal(result);
    onValueChange?.(result);
  };
  const pointValue = (element: HTMLElement, x: number) => {
    const rect = element.getBoundingClientRect();
    return snap(min + Math.max(0, Math.min(1, (x - rect.left) / (rect.width || 1))) * (max - min));
  };
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    props.onPointerDown?.(event);
    if (disabled || event.defaultPrevented || event.button !== 0 || drag.current) return;
    event.preventDefault();
    const element = event.currentTarget,
      next = pointValue(element, event.clientX);
    const targetIndex = (event.target as HTMLElement).dataset?.sSliderInput;
    const index =
      targetIndex === undefined
        ? values.reduce(
            (best, v, i) => (Math.abs(v - next) < Math.abs(values[best] - next) ? i : best),
            0,
          )
        : Number(targetIndex);
    element.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, index };
    setDraggedIndex(index);
    element.querySelectorAll<HTMLInputElement>('input')[index]?.focus({ preventScroll: true });
    change(index, next);
  };
  const endDrag = (element: HTMLDivElement, pointerId: number) => {
    if (drag.current?.pointer !== pointerId) return;
    const index = drag.current.index;
    drag.current = null;
    setDraggedIndex(null);
    element.querySelectorAll<HTMLInputElement>('input')[index]?.blur();
  };
  return (
    <div
      {...props}
      className={`zr-slider ${className}`}
      data-s-slider=""
      data-variant={variant}
      data-appearance={appearance}
      data-disabled={disabled || undefined}
      data-dragging={draggedIndex !== null ? '' : undefined}
      onPointerDown={startDrag}
      onPointerMove={(event) => {
        props.onPointerMove?.(event);
        if (!disabled && drag.current?.pointer === event.pointerId)
          change(drag.current.index, pointValue(event.currentTarget, event.clientX));
      }}
      onPointerUp={(event) => {
        props.onPointerUp?.(event);
        endDrag(event.currentTarget, event.pointerId);
      }}
      onPointerCancel={(event) => {
        props.onPointerCancel?.(event);
        endDrag(event.currentTarget, event.pointerId);
      }}
      onLostPointerCapture={(event) => {
        props.onLostPointerCapture?.(event);
        endDrag(event.currentTarget, event.pointerId);
      }}
      style={
        {
          '--slider-low': `${low}%`,
          '--slider-high': `${high}%`,
          '--slider-size': `${size / 16}rem`,
          ...style,
        } as CSSProperties
      }
    >
      <span className="zr-slider-fill" />
      {(ticks ?? variant === 'discrete') && (
        <span
          className="zr-slider-ticks"
          aria-hidden="true"
        >
          {Array.from({ length: tickCount }, (_, i) => (
            <i
              key={i}
              style={{
                left: position(
                  variant === 'discrete'
                    ? percent(min + (i + 1) * effectiveStep)
                    : ((i + 0.5) / tickCount) * 100,
                ),
              }}
            />
          ))}
        </span>
      )}
      {values.map((v, i) => (
        <span
          className="zr-slider-handle"
          data-handle-index={i}
          key={i}
          style={{ left: position(percent(v)) }}
        >
          <SliderThumb />
          {!disabled && (draggedIndex === null ? showValue : draggedIndex === i) && (
            <Tooltip
              side="top"
              closable={false}
              className="zr-slider-value-tip"
              content={<output>{Math.round(v)}%</output>}
            />
          )}
        </span>
      ))}
      {values.map((v, i) => (
        <input
          key={i}
          type="range"
          aria-label={
            values.length === 2
              ? i === 0
                ? 'Minimum value'
                : 'Maximum value'
              : props['aria-label'] || 'Value'
          }
          min={min}
          max={max}
          step={effectiveStep}
          value={v}
          disabled={disabled}
          data-s-slider-input={i}
          onChange={(e) => change(i, Number(e.target.value))}
        />
      ))}
    </div>
  );
}
