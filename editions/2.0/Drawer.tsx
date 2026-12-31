/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { useId, type HTMLAttributes, type ReactNode } from 'react';
import { CloseButton } from './CloseButton';
import './Drawer.css';
import { SkeletonContent } from './SkeletonContent';

export interface DrawerProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  footer?: ReactNode;
  open?: boolean;
  showHeader?: boolean;
  closable?: boolean;
  onClose?: () => void;
}

// Inline drawer surface; the consuming app provides a modal overlay/focus management.
export function Drawer({
  title,
  footer,
  open = true,
  showHeader = true,
  closable = true,
  onClose,
  children,
  className = '',
  ...props
}: DrawerProps) {
  const labels = useZeroneLabels();
  const id = useId();
  if (!open) return null;
  return (
    <aside
      aria-labelledby={showHeader ? id : undefined}
      {...props}
      className={`zr-drawer ${className}`}
    >
      {showHeader && (
        <header>
          <h2
            className="h5"
            id={id}
          >
            {title}
          </h2>
          {closable && (
            <CloseButton
              size={28}
              aria-label={labels.closeDrawer}
              onClick={onClose}
            />
          )}
        </header>
      )}
      <div className="zr-drawer-body body-md">{children ?? <SkeletonContent />}</div>
      {footer && <footer>{footer}</footer>}
    </aside>
  );
}
