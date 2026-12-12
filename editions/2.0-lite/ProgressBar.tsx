/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import './ProgressBar.css';
export interface ProgressBarProps extends HTMLAttributes<HTMLDivElement> {
  value?: number;
  max?: number;
  indeterminate?: boolean;
  status?: 'normal' | 'success' | 'error';
  label?: string;
}
export function progressPercent(value: number, max = 100) {
  return Math.max(0, Math.min(100, Number.isFinite(value) && max > 0 ? (value / max) * 100 : 0));
}
export function ProgressBar({
  value = 30,
  max = 100,
  indeterminate = false,
  status = 'normal',
  label = 'Progress',
  className = '',
  ...props
}: ProgressBarProps) {
  const percent = progressPercent(value ?? 0, max);
  return (
    <div
      {...props}
      className={`progress-bar ${className}`}
      data-status={status}
      data-indeterminate={indeterminate || undefined}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={indeterminate ? undefined : Math.max(0, Math.min(max, value ?? 0))}
    >
      <span
        className="progress-fill"
        style={{ width: indeterminate ? '15%' : `${percent}%` }}
      />
    </div>
  );
}
