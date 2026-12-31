/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { CloseButton } from './CloseButton';
import {
  cloneElement,
  isValidElement,
  useId,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { tuAssets } from './TUAssets';
import { useFloatingLayer } from './FloatingLayer';
import './Tooltip.css';
export interface TooltipProps extends Omit<HTMLAttributes<HTMLDivElement>, 'content'> {
  content?: ReactNode;
  rich?: boolean;
  side?: 'left' | 'right' | 'top' | 'bottom';
  closable?: boolean;
  onClose?: () => void;
  trigger?: ReactNode;
  disabled?: boolean;
  triggerClassName?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
export function Tooltip({
  content = 'This is tooltip',
  rich = false,
  side = 'left',
  closable = true,
  onClose,
  trigger,
  disabled = false,
  triggerClassName = '',
  open,
  defaultOpen,
  onOpenChange,
  className = '',
  id,
  ...props
}: TooltipProps) {
  const labels = useZeroneLabels();
  const generatedId = useId(),
    tooltipId = id || generatedId;
  const [internal, setInternal] = useState(defaultOpen ?? !trigger),
    visible = !disabled && (open ?? internal);
  const layer = useFloatingLayer(!!trigger && visible, side, 12);
  const change = (next: boolean) => {
    if (disabled) return;
    setInternal(next);
    onOpenChange?.(next);
  };
  const bubble = (
    <div
      {...props}
      ref={layer}
      popover={trigger ? 'manual' : undefined}
      id={tooltipId}
      className={`zr-tooltip ${className}`}
      role="tooltip"
      data-rich={rich || undefined}
      data-side={side}
      hidden={!visible}
    >
      <div className="zr-tooltip-body">
        <span>{content}</span>
        {closable && (
          <CloseButton
            size={20}
            fill={false}
            glyph="x"
            aria-label={labels.closeTooltip}
            onClick={onClose}
          />
        )}
      </div>
      <span
        className="zr-tooltip-arrow"
        aria-hidden="true"
      >
        <span style={{ maskImage: `url("${tuAssets.tooltipArrow}")` }} />
      </span>
    </div>
  );
  if (!trigger) return bubble;
  const element = isValidElement<HTMLAttributes<HTMLElement>>(trigger)
    ? cloneElement(trigger, {
        'aria-describedby':
          [trigger.props['aria-describedby'], !disabled ? tooltipId : undefined]
            .filter(Boolean)
            .join(' ') || undefined,
      })
    : trigger;
  return (
    <span
      className={`zr-tooltip-trigger ${triggerClassName}`}
      data-z-tooltip-trigger=""
      data-tooltip-disabled={disabled || undefined}
      tabIndex={isValidElement(trigger) ? undefined : 0}
      onMouseEnter={() => change(true)}
      onMouseLeave={() => change(false)}
      onFocus={() => change(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) change(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') change(false);
      }}
    >
      {element}
      {bubble}
    </span>
  );
}
