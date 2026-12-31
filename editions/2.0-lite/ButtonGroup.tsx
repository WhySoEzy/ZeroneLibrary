/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import './ButtonGroup.css';

export interface ButtonGroupProps extends HTMLAttributes<HTMLDivElement> {
  direction?: 'horizontal' | 'vertical';
  joined?: boolean;
  fullWidth?: boolean;
  wrap?: boolean;
}

export function ButtonGroup({
  direction = 'horizontal',
  joined = false,
  fullWidth = false,
  wrap = !joined,
  children,
  className = '',
  ...props
}: ButtonGroupProps) {
  return (
    <div
      {...props}
      role="group"
      data-full-width={fullWidth || undefined}
      data-wrap={wrap || undefined}
      data-direction={direction}
      data-joined={joined || undefined}
      className={`zr-button-group ${className}`}
    >
      {children}
    </div>
  );
}
