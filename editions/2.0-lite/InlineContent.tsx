/** @jsxImportSource react */
import type { HTMLAttributes, ReactNode } from 'react';
import './InlineContent.css';
export interface InlineContentProps extends HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'span';
  icon?: ReactNode;
  label?: string;
  children: ReactNode;
  tone?: 'primary' | 'secondary';
  size?: 'large' | 'medium' | 'small';
}
export function InlineContent({
  as: Element = 'div',
  icon,
  label,
  children,
  tone = 'primary',
  size = 'large',
  className = '',
  ...props
}: InlineContentProps) {
  return (
    <Element
      {...props}
      className={`zr-inline-content ${className}`}
      data-tone={tone}
      data-size={size}
      data-with-label={label !== undefined || undefined}
    >
      {icon && (
        <span
          className="zr-inline-icon"
          aria-hidden="true"
        >
          {icon}
        </span>
      )}
      {label !== undefined && <span className="zr-inline-label">{label}:</span>}
      <span>{children}</span>
    </Element>
  );
}
