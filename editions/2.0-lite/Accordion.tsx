/** @jsxImportSource react */
import type { DetailsHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import './Accordion.css';
import { useGroupCheck } from './GroupChecks';
import { Icon } from './Icon';

export interface AccordionGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Extend direct header targets into the surrounding 20px gutters without moving content. */
  expandHitArea?: boolean;
  /** By default opening an item closes other direct siblings. */
  multiple?: boolean;
}

export function AccordionGroup({
  expandHitArea = false,
  multiple = false,
  className = '',
  ...props
}: AccordionGroupProps) {
  return (
    <div
      {...props}
      className={['zr-accordion-list', className].filter(Boolean).join(' ')}
      data-multiple={multiple || undefined}
      data-expand-hit-area={expandHitArea || undefined}
    />
  );
}

export interface AccordionProps extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, 'title'> {
  title: ReactNode;
  icon?: 'caretDown' | 'plus';
  readOnly?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function Accordion({
  title,
  icon = 'caretDown',
  readOnly = false,
  onOpenChange,
  onToggle,
  children,
  className = '',
  ...props
}: AccordionProps) {
  const ref = useGroupCheck<HTMLDetailsElement>('[data-zr-accordion]', 'AccordionGroup');
  return (
    <details
      ref={ref}
      {...props}
      data-zr-accordion="" className={`zr-accordion ${className}`}
      data-icon={icon}
      data-readonly={readOnly || undefined}
      onToggle={(event) => {
        if (readOnly) return;
        const current = event.currentTarget;
        const group = current.parentElement;
        if (current.open && group?.matches('.zr-accordion-list:not([data-multiple])'))
          group.querySelectorAll<HTMLDetailsElement>(':scope > [data-zr-accordion][open]')
            .forEach((item) => {
              if (item !== current) item.open = false;
            });
        onToggle?.(event);
        onOpenChange?.(current.open);
      }}
    >
      <summary
        aria-disabled={readOnly || undefined}
        tabIndex={readOnly ? -1 : undefined}
        onClick={(event) => {
          if (readOnly) event.preventDefault();
        }}
      >
        {title}
        <span className="zr-accordion-icon">
          <Icon
            name={icon}
            size={20}
          />
        </span>
      </summary>
      <div className="zr-accordion-content body-md">{children}</div>
    </details>
  );
}
