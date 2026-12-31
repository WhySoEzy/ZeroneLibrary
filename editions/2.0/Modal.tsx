/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { CloseButton } from './CloseButton';
import './Modal.css';
export interface ModalProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  type?: 'default' | 'temporary';
  title?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  statusIcon?: ReactNode;
  size?: 'small' | 'medium' | 'large' | 'mobile';
  open?: boolean;
  closable?: boolean;
  part?: 'surface' | 'header' | 'footer';
  onClose?: () => void;
}
// Controlled inline surface. Closing only calls the optional application callback.
export function Modal({
  type = 'default',
  title = 'Label',
  children = 'Content goes here...',
  footer,
  statusIcon,
  size = 'small',
  open = true,
  closable = true,
  part = 'surface',
  onClose,
  className = '',
  ...props
}: ModalProps) {
  const labels = useZeroneLabels();
  const titleId = useId(),
    bodyId = useId();
  if (!open) return null;
  return (
    <section
      {...props}
      role={props.role || 'dialog'}
      aria-labelledby={props['aria-labelledby'] ?? (props['aria-label'] || part === 'footer' || type === 'temporary' || !title ? undefined : titleId)}
      aria-label={
        props['aria-label'] ?? (part === 'footer' ? labels.modalFooter : type === 'temporary' ? labels.statusMessage : !title ? labels.dialog : undefined)
      }
      aria-describedby={props['aria-describedby'] ?? (part === 'surface' ? bodyId : undefined)}
      className={`zr-modal ${className}`}
      data-size={size}
      data-part={part}
      data-type={type}
    >
      {type !== 'temporary' && part !== 'footer' && (
        <header className="zr-modal-header">
          {statusIcon && (
            <span
              className="zr-modal-status"
              aria-hidden="true"
            >
              {statusIcon}
            </span>
          )}
          <h2
            className="h5"
            id={titleId}
          >
            {title}
          </h2>
          {closable && (
            <CloseButton
              size={28}
              className="zr-modal-close"
              aria-label={labels.closeModal}
              onClick={onClose}
            />
          )}
        </header>
      )}
      {part === 'surface' && (
        <div
          id={bodyId}
          className="zr-modal-body body-md"
        >
          {children}
        </div>
      )}
      {type !== 'temporary' && part !== 'header' && footer && (
        <footer className="zr-modal-footer">{footer}</footer>
      )}
    </section>
  );
}
