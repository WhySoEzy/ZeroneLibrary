/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import './Badge.css';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'dot' | 'label' | 'number';
  tone?: 'negative' | 'positive' | 'normal' | 'warning' | 'inprogress' | 'info';
  count?: number;
  max?: number;
}

export function Badge({
  variant = 'label',
  tone = 'negative',
  count,
  max = 999,
  children,
  className = '',
  ...props
}: BadgeProps) {
  const label = count === undefined ? children : count > max ? `${max}+` : count;
  return (
    <span
      {...props}
      data-variant={variant}
      data-tone={tone}
      className={`zr-badge ${className}`}
    >
      {variant !== 'dot' && label}
    </span>
  );
}
