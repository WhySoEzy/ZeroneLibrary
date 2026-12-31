/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { clearTextControl } from './ClearTextControl';
import { CloseButton } from './CloseButton';
import { Icon } from './Icon';
import { Label, type LabelProps } from './Label';
import './TextInput.css';
export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** If omitted, give the field an accessible name via aria-label, aria-labelledby or an external label. */
  label?: string;
  labelIcon?: ReactNode;
  labelTooltip?: LabelProps['tooltip'];
  helperText?: string;
  status?: 'default' | 'error' | 'success';
  controlSize?: 'small' | 'medium' | 'large';
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  inverse?: boolean;
  /** Outline surface in 2.0 Lite only. Inverse takes precedence. */
  outline?: boolean;
  showPasswordToggle?: boolean;
  clearable?: boolean;
  onClear?: () => void;
}
export function TextInput({
  placeholder,
  label,
  labelIcon,
  labelTooltip,
  helperText,
  status = 'default',
  controlSize = 'medium',
  startIcon,
  endIcon,
  clearable = true,
  inverse = false,
  outline = false,
  showPasswordToggle = false,
  type,
  onClear,
  className = '',
  id,
  required,
  disabled,
  ...props
}: TextInputProps) {
  const labels = useZeroneLabels();
  const generatedId = useId();
  const inputId = id || generatedId;
  const input = useRef<HTMLInputElement>(null);
  const [internal, setInternal] = useState(String(props.defaultValue ?? ''));
  const [revealed, setRevealed] = useState(false);
  const password = type === 'password';
  const filled = String(props.value ?? internal).length > 0;

  return (
    <div
      className={`zr-text-input ${className}`}
      data-filled={filled || undefined}
      data-password={password || undefined}
      data-status={status}
      data-inverse={inverse || undefined}
      data-outline={(!inverse && outline) || undefined}
      data-size={controlSize}
      data-disabled={disabled || undefined}
    >
      {label && (
        <Label
          icon={labelIcon}
          tooltip={labelTooltip}
          size="small"
          htmlFor={inputId}
          required={required}
          disabled={disabled}
        >
          {label}
        </Label>
      )}
      <div className="zr-text-input-control">
        {startIcon}
        <input
          placeholder={placeholder ?? labels.inputPlaceholder}
          {...props}
          type={password && revealed ? 'text' : type}
          id={inputId}
          ref={input}
          onInput={(event) => {
            setInternal(event.currentTarget.value);
            props.onInput?.(event);
          }}
          required={required}
          disabled={disabled}
          aria-invalid={status === 'error' || props['aria-invalid']}
          aria-describedby={[props['aria-describedby'], helperText && inputId + '-help'].filter(Boolean).join(' ') || undefined}
        />
        {clearable && (
          <CloseButton
            size={20}
            data-tu-clear=""
            aria-label={labels.clearInput}
            disabled={disabled || props.readOnly}
            onClick={() => {
              if (input.current) clearTextControl(input.current);
              onClear?.();
            }}
          />
        )}
        {password && showPasswordToggle ? (
          <button
            type="button"
            className="zr-text-input-password-toggle"
            aria-controls={inputId}
            aria-label={revealed ? labels.hidePassword : labels.showPassword}
            disabled={disabled}
            onClick={() => setRevealed((current) => !current)}
          >
            {revealed ? (
              <Icon
                name="eye"
                size={20}
              />
            ) : (
              (endIcon ?? (
                <Icon
                  name="eyeSlash"
                  size={20}
                />
              ))
            )}
          </button>
        ) : (
          endIcon
        )}
        {status === 'success' && !disabled && (
          <span
            className="zr-text-input-success"
            role="img"
            aria-label={labels.success}
          >
            <Icon
              name="success"
              inverse
              size={20}
            />
          </span>
        )}
      </div>
      {helperText && (
        <p
          className="zr-text-input-help body-sm"
          id={inputId + '-help'}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}
