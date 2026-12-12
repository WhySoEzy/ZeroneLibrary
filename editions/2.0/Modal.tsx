/** @jsxImportSource react */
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
  const titleId = useId(),
    bodyId = useId();
  if (!open) return null;
  return (
    <section
      {...props}
      role={props.role || 'dialog'}
      aria-labelledby={part === 'footer' || type === 'temporary' ? undefined : titleId}
      aria-label={
        part === 'footer' ? 'Modal footer' : type === 'temporary' ? 'Status message' : undefined
      }
      aria-describedby={part === 'surface' ? bodyId : undefined}
      className={`modal ${className}`}
      data-size={size}
      data-part={part}
      data-type={type}
    >
      {type !== 'temporary' && part !== 'footer' && (
        <header className="modal-header">
          {statusIcon && (
            <span
              className="modal-status"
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
              className="modal-close"
              aria-label="Close modal"
              onClick={onClose}
            />
          )}
        </header>
      )}
      {part === 'surface' && (
        <div
          id={bodyId}
          className="modal-body body-md"
        >
          {children}
        </div>
      )}
      {type !== 'temporary' && part !== 'header' && footer && (
        <footer className="modal-footer">{footer}</footer>
      )}
    </section>
  );
}
