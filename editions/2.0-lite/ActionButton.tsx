/** @jsxImportSource react */
import type { ButtonHTMLAttributes } from 'react';
import './ActionButton.css';

export interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: 'brand' | 'destructive' | 'inverse';
  iconOnly?: boolean;
}

// Supply aria-label when children contain only an icon.
export function ActionButton({
  tone = 'brand',
  iconOnly = false,
  children,
  className = '',
  type = 'button',
  ...props
}: ActionButtonProps) {
  return (
    <button
      {...props}
      type={type}
      data-tone={tone}
      data-icon-only={iconOnly || undefined}
      className={`zr-action ${className}`}
    >
      {children}
    </button>
  );
}
