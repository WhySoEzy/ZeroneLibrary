/** @jsxImportSource react */
import { CloseButton } from './CloseButton';
import type { HTMLAttributes, ReactNode } from 'react';
import './Alert.css';
import { Icon } from './Icon';

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: 'info' | 'success' | 'warning' | 'error';
  title?: ReactNode;
  icon?: ReactNode;
  closable?: boolean;
  onClose?: () => void;
}

export function Alert({
  tone = 'info',
  title,
  icon,
  closable = false,
  onClose,
  children,
  className = '',
  role = 'status',
  ...props
}: AlertProps) {
  return (
    <div
      {...props}
      role={role}
      data-tone={tone}
      className={`alert ${className}`}
    >
      <div className="alert-wrapper">
        {icon !== null && (
          <span
            className="alert-icon"
            aria-hidden="true"
          >
            {icon ?? (
              <Icon
                name={tone}
                size={20}
              />
            )}
          </span>
        )}
        <div className="alert-content">
          {title && <strong>{title}</strong>}
          <div>{children}</div>
        </div>
      </div>
      {closable && (
        <CloseButton
          size={20}
          fill={false}
          glyph="x"
          className="alert-close"
          aria-label="Close alert"
          onClick={onClose}
        />
      )}
    </div>
  );
}
