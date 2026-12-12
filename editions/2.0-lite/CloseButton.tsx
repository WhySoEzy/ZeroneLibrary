/** @jsxImportSource react */
import type { ButtonHTMLAttributes } from 'react';
import { Icon } from './Icon';
import './CloseButton.css';

export interface CloseButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 16 | 20 | 24 | 28 | 32;
  fill?: boolean;
  glyph?: 'x';
  decorative?: boolean;
}

export function CloseButton({
  size = 32,
  fill = true,
  glyph,
  decorative = false,
  className = '',
  type = 'button',
  'aria-label': label = 'Close',
  ...props
}: CloseButtonProps) {
  const attributes = {
    className: `close-md ${className}`,
    'data-close-size': size,
    'data-close-fill': fill,
    'data-close-glyph': fill ? undefined : glyph,
  };
  const icon = (
    <span
      className="close-md-glyph"
      aria-hidden="true"
    >
      <Icon
        name="close"
        size={size}
      />
    </span>
  );
  if (decorative)
    return (
      <span
        {...attributes}
        aria-hidden="true"
      >
        {icon}
      </span>
    );
  return (
    <button
      {...props}
      {...attributes}
      type={type}
      aria-label={label}
    >
      {icon}
    </button>
  );
}
