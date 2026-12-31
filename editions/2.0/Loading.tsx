/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import './Loading.css';
export interface LoadingProps extends HTMLAttributes<HTMLDivElement> {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  label?: string;
  showLabel?: boolean;
}
const spinnerSizes = { xs: 16, sm: 24, md: 32, lg: 40, xl: 52, xxl: 64 };
export function Loading({
  size = 'xs',
  label = 'Loading ...',
  showLabel = true,
  className = '',
  ...props
}: LoadingProps) {
  const pixels = spinnerSizes[size];
  return (
    <div
      {...props}
      className={`zr-loading ${className}`}
      data-size={size}
      role="status"
      aria-label={label}
      aria-live="polite"
    >
      <svg
        width={pixels}
        height={pixels}
        viewBox="0 0 100 100"
        fill="none"
        strokeWidth="9"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r="45.5"
        />
        <path
          d="M50 4.5A45.5 45.5 0 0 1 95.5 50"
          strokeLinecap="round"
        />
      </svg>
      {showLabel && <span>{label}</span>}
    </div>
  );
}
