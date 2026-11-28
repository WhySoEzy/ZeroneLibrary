/** @jsxImportSource react */
import { CloseButton } from './CloseButton';
import type { HTMLAttributes, ReactNode } from 'react';
import { ActionButton } from './ActionButton';
import { Divider } from './Divider';
import { tuAssets } from './TUAssets';
import './Toast.css';
export interface ToastProps extends HTMLAttributes<HTMLDivElement> { variant?:'default'|'small'; message?:ReactNode; tone?:'normal'|'info'|'warning'|'error'|'success'; action?:ReactNode; icon?:ReactNode; divider?:boolean; closable?:boolean; onAction?:()=>void; onClose?:()=>void; }
export function Toast({
  variant = 'default', message = 'Message here', tone = 'normal', action, icon,
  divider = Boolean(action), closable = true, onAction, onClose, className = '', ...props
}: ToastProps) {
  const iconSize = variant === 'small' ? 20 : 24;
  return (
    <div {...props} className={`z-toast ${className}`} data-variant={variant} data-tone={tone} role={tone === 'error' ? 'alert' : 'status'}>
      <div className="z-toast-content">
        {icon ?? ((variant === 'small' || tone !== 'normal') && (
          <img src={tuAssets[tone === 'normal' ? 'info' : tone]} width={iconSize} height={iconSize} alt="" />
        ))}
        <span className="z-toast-message">{message}</span>
      </div>
      {variant === 'default' && divider && <Divider orientation="vertical" weight="thin" length={24} className="z-toast-divider" />}
      {action && <ActionButton className="z-toast-action" tone={variant === 'small' ? 'brand' : 'inverse'} onClick={onAction}>{action}</ActionButton>}
      {closable && <CloseButton size={20} fill={false} glyph="x" className="z-toast-close" aria-label="Close notification" onClick={onClose} />}
    </div>
  );
}
