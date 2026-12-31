/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { useId, type ReactNode, type ChangeEventHandler, type InputHTMLAttributes } from 'react';
import { Label } from './Label';
import { Icon } from './Icon';
import './DateField.css';

export interface DateFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  inverse?: boolean;
  /** Outline surface in 2.0 Lite only. Inverse takes precedence. */
  outline?: boolean;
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
  inverse = false,
  outline = false,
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
  const labels = useZeroneLabels();
  const generatedId = useId();
  const inputId = id || generatedId;
  return (
    <div
      className={`zr-date-field ${className}`}
      data-inverse={inverse || undefined}
      data-outline={(!inverse && outline) || undefined}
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
      <div className="zr-date-control">
        <input
          {...props}
          id={inputId}
          type="text"
          placeholder={props.placeholder ?? labels.datePlaceholder}
          disabled={disabled}
          required={required}
          aria-invalid={status === 'error' || props['aria-invalid'] || undefined}
          aria-describedby={[props['aria-describedby'], helperText && inputId + '-help'].filter(Boolean).join(' ') || undefined}
        />
        {range && (
          <>
            <span
              aria-hidden="true"
              className="zr-date-range-arrow"
            >
              <Icon
                name="dateRangeArrow"
                size={20}
              />
            </span>
            <input
              type="text"
              aria-label={labels.endDate(label || props['aria-label'] || '')}
              placeholder={props.placeholder ?? labels.datePlaceholder}
              disabled={disabled}
              required={required}
              aria-invalid={status === 'error' || props['aria-invalid']}
              aria-describedby={[props['aria-describedby'], helperText && inputId + '-help'].filter(Boolean).join(' ') || undefined}
              value={endValue}
              defaultValue={defaultEndValue}
              onChange={onEndChange}
            />
          </>
        )}
        <button
          type="button"
          aria-label={labels.openCalendar}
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
          className="zr-date-help body-sm"
        >
          {helperText}
        </p>
      )}
    </div>
  );
}
