/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { type HTMLAttributes, type ReactNode } from 'react';
import { Tooltip, type TooltipProps } from './Tooltip';
import { Icon } from './Icon';
import './Label.css';
export interface LabelProps extends HTMLAttributes<HTMLSpanElement> {
  htmlFor?: string;
  size?: 12 | 14 | 16 | 'small' | 'base';
  disabled?: boolean;
  required?: boolean;
  icon?: ReactNode;
  tooltip?: string | Pick<TooltipProps, 'content' | 'rich' | 'side' | 'open'>;
}
export function Label({
  htmlFor,
  size = 12,
  disabled = false,
  required = false,
  icon,
  tooltip,
  children = 'Label',
  className = '',
  ...props
}: LabelProps) {
  const labels = useZeroneLabels();
  const tooltipOptions = typeof tooltip === 'string' ? { content: tooltip } : tooltip;
  return (
    <span
      {...props}
      className={`zr-label ${className}`}
      data-size={size}
      data-disabled={disabled || undefined}
    >
      <label htmlFor={htmlFor}>{children}</label>
      {(icon || tooltip) && (
        <span className="zr-label-info">
          {tooltip ? (
            <Tooltip
              triggerClassName="zr-label-trigger"
              side="top"
              {...tooltipOptions}
              disabled={disabled}
              closable={false}
              trigger={
                <button
                  type="button"
                  aria-label={labels.moreInformation}
                  disabled={disabled}
                >
                  {icon || (
                    <Icon
                      name="labelInfo"
                      size={16}
                    />
                  )}
                </button>
              }
            />
          ) : (
            <button
              type="button"
              aria-label={labels.moreInformation}
              disabled={disabled}
            >
              {icon}
            </button>
          )}
        </span>
      )}
      {required && (
        <span
          className="zr-label-required"
          aria-hidden="true"
        >
          *
        </span>
      )}
    </span>
  );
}
