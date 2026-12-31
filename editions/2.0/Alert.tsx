/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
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
  const labels = useZeroneLabels();
  return (
    <div
      {...props}
      role={role}
      data-tone={tone}
      className={`zr-alert ${className}`}
    >
      <div className="zr-alert-wrapper">
        {icon !== null && (
          <span
            className="zr-alert-icon"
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
        <div className="zr-alert-content">
          {title && <strong>{title}</strong>}
          <div>{children}</div>
        </div>
      </div>
      {closable && (
        <CloseButton
          size={20}
          fill={false}
          glyph="x"
          className="zr-alert-close"
          aria-label={labels.closeAlert}
          onClick={onClose}
        />
      )}
    </div>
  );
}
