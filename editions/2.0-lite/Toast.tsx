/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { CloseButton } from './CloseButton';
import type { HTMLAttributes, ReactNode } from 'react';
import { ActionButton } from './ActionButton';
import { Divider } from './Divider';
import { Icon } from './Icon';
import './Toast.css';
export interface ToastProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'small';
  message?: ReactNode;
  tone?: 'normal' | 'info' | 'warning' | 'error' | 'success';
  action?: ReactNode;
  icon?: ReactNode;
  iconStatus?: 'info' | 'warning' | 'error' | 'success';
  divider?: boolean;
  closable?: boolean;
  onAction?: () => void;
  onClose?: () => void;
}
export function Toast({
  variant = 'default',
  message = 'Message here',
  tone = 'normal',
  action,
  icon,
  iconStatus,
  divider = Boolean(action),
  closable = true,
  onAction,
  onClose,
  className = '',
  ...props
}: ToastProps) {
  const labels = useZeroneLabels();
  const status = iconStatus ?? (tone === 'normal' ? 'info' : tone);
  return (
    <div
      {...props}
      className={`zr-toast ${className}`}
      data-variant={variant}
      data-tone={tone}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <div className="zr-toast-content">
        {icon ??
          ((iconStatus || variant === 'small' || tone !== 'normal') && (
            <Icon name={status} inverse size={variant === 'small' ? 20 : 24} />
          ))}
        {typeof message === 'string' ? (
          <p className={`zr-toast-message ${variant === 'small' ? 'body-md' : 'body-lg'}`}>
            {message}
          </p>
        ) : (
          <div className="zr-toast-message">{message}</div>
        )}
      </div>
      {variant === 'default' && divider && (
        <Divider
          orientation="vertical"
          weight="thin"
          length={24}
          className="zr-toast-divider"
        />
      )}
      {action && (
        <ActionButton
          className="zr-toast-action"
          tone={variant === 'small' ? 'brand' : 'inverse'}
          onClick={onAction}
        >
          {action}
        </ActionButton>
      )}
      {closable && (
        <CloseButton
          size={20}
          fill={false}
          glyph="x"
          className="zr-toast-close"
          aria-label={labels.closeNotification}
          onClick={onClose}
        />
      )}
    </div>
  );
}
