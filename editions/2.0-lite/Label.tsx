/** @jsxImportSource react */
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
  const tooltipOptions = typeof tooltip === 'string' ? { content: tooltip } : tooltip;
  return (
    <span
      {...props}
      className={`label ${className}`}
      data-size={size}
      data-disabled={disabled || undefined}
    >
      <label htmlFor={htmlFor}>{children}</label>
      {(icon || tooltip) && (
        <span className="label-info">
          {tooltip ? (
            <Tooltip
              triggerClassName="label-trigger"
              side="top"
              {...tooltipOptions}
              disabled={disabled}
              closable={false}
              trigger={
                <button
                  type="button"
                  aria-label="More information"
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
              aria-label="More information"
              disabled={disabled}
            >
              {icon}
            </button>
          )}
        </span>
      )}
      {required && (
        <span
          className="label-required"
          aria-hidden="true"
        >
          *
        </span>
      )}
    </span>
  );
}
