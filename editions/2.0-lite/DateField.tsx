/** @jsxImportSource react */
import { useId, type ReactNode, type ChangeEventHandler, type InputHTMLAttributes } from 'react';
import { Label } from './Label';
import { Icon } from './Icon';
import './DateField.css';

export interface DateFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  labelIcon?: ReactNode;
  range?: boolean;
  endValue?: string;
  defaultEndValue?: string;
  onEndChange?: ChangeEventHandler<HTMLInputElement>;
  size?: 'small' | 'medium' | 'large';
  helperText?: string;
  status?: 'default' | 'error' | 'success';
  onCalendarClick?: () => void;
}

export function DateField({
  label,
  labelIcon,
  range = false,
  endValue,
  defaultEndValue,
  onEndChange,
  size = 'medium',
  helperText,
  status = 'default',
  onCalendarClick,
  id,
  disabled,
  required,
  className = '',
  ...props
}: DateFieldProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  return (
    <div
      className={`date-field ${className}`}
      data-size={size}
      data-range={range || undefined}
      data-status={status}
      data-disabled={disabled || undefined}
    >
      {label && (
        <Label
          icon={labelIcon}
          htmlFor={inputId}
          size="small"
          disabled={disabled}
          required={required}
        >
          {label}
        </Label>
      )}
      <div className="date-control">
        <input
          {...props}
          id={inputId}
          type="text"
          placeholder={props.placeholder || 'DD/MM/YYYY'}
          disabled={disabled}
          required={required}
          aria-invalid={status === 'error' || props['aria-invalid'] || undefined}
          aria-describedby={helperText ? `${inputId}-help` : props['aria-describedby']}
        />
        {range && (
          <>
            <span
              aria-hidden="true"
              className="date-range-arrow"
            >
              <Icon
                name="dateRangeArrow"
                size={20}
              />
            </span>
            <input
              type="text"
              aria-label={`${label || props['aria-label'] || 'Date'}, end date`}
              placeholder="DD/MM/YYYY"
              disabled={disabled}
              required={required}
              aria-invalid={status === 'error' || undefined}
              aria-describedby={helperText ? `${inputId}-help` : undefined}
              value={endValue}
              defaultValue={defaultEndValue}
              onChange={onEndChange}
            />
          </>
        )}
        <button
          type="button"
          aria-label="Open calendar"
          disabled={disabled}
          onClick={onCalendarClick}
        >
          <Icon
            name="dateCalendar"
            size={20}
          />
        </button>
      </div>
      {helperText && (
        <p
          id={`${inputId}-help`}
          className="date-help body-sm"
        >
          {helperText}
        </p>
      )}
    </div>
  );
}
