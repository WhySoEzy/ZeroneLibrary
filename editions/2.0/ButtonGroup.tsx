/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import './ButtonGroup.css';

export interface ButtonGroupProps extends HTMLAttributes<HTMLDivElement> {
  direction?: 'horizontal' | 'vertical';
  joined?: boolean;
}

export function ButtonGroup({
  direction = 'horizontal',
  joined = false,
  children,
  className = '',
  ...props
}: ButtonGroupProps) {
  return (
    <div
      {...props}
      role="group"
      data-direction={direction}
      data-joined={joined || undefined}
      className={`button-group ${className}`}
    >
      {children}
    </div>
  );
}
