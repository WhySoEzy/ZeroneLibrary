/** @jsxImportSource react */
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import './Button.css';

interface ButtonAppearance {
  variant?: 'solid' | 'tonal' | 'outline' | 'ghost';
  tone?: 'brand' | 'neutral' | 'negative' | 'positive' | 'social';
  inverse?: boolean;
  size?: 'small' | 'medium' | 'large';
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  iconOnly?: boolean;
}

export interface ButtonProps extends ButtonAppearance, ButtonHTMLAttributes<HTMLButtonElement> {
  href?: never;
}

export interface ButtonLinkProps extends ButtonAppearance, AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
}

export function Button({
  variant = 'solid',
  tone = 'brand',
  inverse = false,
  size = 'medium',
  startIcon,
  endIcon,
  children,
  iconOnly = !children && Boolean(startIcon || endIcon),
  className = '',
  ...props
}: ButtonProps | ButtonLinkProps) {
  const appearance = {
    className: `button ${className}`,
    'data-variant': variant,
    'data-tone': tone,
    'data-inverse': inverse || undefined,
    'data-size': size,
    'data-icon-only': iconOnly || undefined,
  };
  const content = (
    <>
      {startIcon && <span aria-hidden="true">{startIcon}</span>}
      {children}
      {endIcon && <span aria-hidden="true">{endIcon}</span>}
    </>
  );

  if (props.href !== undefined)
    return (
      <a
        {...props}
        {...appearance}
      >
        {content}
      </a>
    );
  return (
    <button
      {...props}
      {...appearance}
      type={props.type ?? 'button'}
    >
      {content}
    </button>
  );
}
