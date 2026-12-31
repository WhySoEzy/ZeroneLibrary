/** @jsxImportSource react */
import type { HTMLAttributes, ReactNode } from 'react';
import { ActionButton } from './ActionButton';
import './SmallHeader.css';
export interface SmallHeaderProps extends HTMLAttributes<HTMLDivElement> {
  label?: ReactNode;
  action?: ReactNode;
  uppercase?: boolean;
  secondary?: boolean;
  onAction?: () => void;
}
export function SmallHeader({
  label = 'Header',
  action,
  uppercase = false,
  secondary = false,
  onAction,
  className = '',
  ...props
}: SmallHeaderProps) {
  return (
    <div
      {...props}
      className={`zr-small-header ${className}`}
      data-uppercase={uppercase || undefined}
      data-secondary={secondary || undefined}
    >
      <span className="zr-small-header-label">{label}</span>
      {action && <ActionButton onClick={onAction}>{action}</ActionButton>}
    </div>
  );
}
