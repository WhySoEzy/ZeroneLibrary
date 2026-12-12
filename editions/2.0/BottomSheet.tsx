/** @jsxImportSource react */
import { CloseButton } from './CloseButton';
import { useId, type HTMLAttributes, type ReactNode } from 'react';
import './BottomSheet.css';

import { Divider } from './Divider';
import { SkeletonContent } from './SkeletonContent';

export function BottomSheetSkeleton() {
  return (
    <SkeletonContent
      className="sheet-skeleton"
      groups={4}
      lastLineWidth="65%"
    />
  );
}

export interface BottomSheetProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  open?: boolean;
  header?: 'default' | 'handle';
  leading?: ReactNode;
  closable?: boolean;
  closeIcon?: ReactNode;
  showDivider?: boolean;
  showScrollbar?: boolean;
  headerOnly?: boolean;
  onClose?: () => void;
}

// Inline surface. Add your app's accessible modal/overlay when used as a modal.
export function BottomSheet({
  title,
  open = true,
  header = 'default',
  leading,
  closable = true,
  closeIcon,
  showDivider = true,
  showScrollbar = false,
  headerOnly = false,
  onClose,
  children,
  className = '',
  ...props
}: BottomSheetProps) {
  const titleId = useId();
  if (!open) return null;
  const hasTitle = Boolean(title);
  return (
    <section
      aria-labelledby={hasTitle ? titleId : undefined}
      {...props}
      data-header-only={headerOnly || undefined}
      className={`bottom-sheet ${className}`}
    >
      {header === 'handle' ? (
        <>
          <span
            className="sheet-handle"
            aria-hidden="true"
          />
          {hasTitle && (
            <h2
              id={titleId}
              className="visually-hidden"
            >
              {title}
            </h2>
          )}
        </>
      ) : (
        <header className="sheet-header">
          {leading && <span className="sheet-leading">{leading}</span>}
          {hasTitle && <h2 id={titleId}>{title}</h2>}
          {closable &&
            (closeIcon ? (
              <button
                type="button"
                className="sheet-close"
                aria-label="Close bottom sheet"
                onClick={onClose}
              >
                {closeIcon}
              </button>
            ) : (
              <CloseButton
                size={24}
                fill={false}
                glyph="x"
                className="sheet-close"
                aria-label="Close bottom sheet"
                onClick={onClose}
              />
            ))}
          {showDivider && (
            <Divider
              weight="thick"
              length="100%"
              className="sheet-divider"
            />
          )}
        </header>
      )}
      {!headerOnly && (
        <>
          <div
            className="sheet-content"
            data-scrollbar={showScrollbar || undefined}
          >
            {children ?? <BottomSheetSkeleton />}
          </div>
          <div
            className="sheet-home-indicator"
            aria-hidden="true"
          >
            <span />
          </div>
        </>
      )}
    </section>
  );
}
