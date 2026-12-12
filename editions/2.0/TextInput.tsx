/** @jsxImportSource react */
import { useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { clearTextControl } from './ClearTextControl';
import { CloseButton } from './CloseButton';
import { Icon } from './Icon';
import { Label, type LabelProps } from './Label';
import './TextInput.css';
import { fieldDefaults } from './FieldDefaults';
export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  labelIcon?: ReactNode;
  labelTooltip?: LabelProps['tooltip'];
  helperText?: string;
  status?: 'default' | 'error' | 'success';
  controlSize?: 'small' | 'medium' | 'large';
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  inverse?: boolean;
  showPasswordToggle?: boolean;
  clearable?: boolean;
  onClear?: () => void;
}
export function TextInput({
  placeholder = fieldDefaults.placeholder,
  label = 'Label',
  labelIcon,
  labelTooltip,
  helperText,
  status = 'default',
  controlSize = 'medium',
  startIcon,
  endIcon,
  clearable = true,
  inverse = false,
  showPasswordToggle = false,
  type,
  onClear,
  className = '',
  id,
  required,
  disabled,
  ...props
}: TextInputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const input = useRef<HTMLInputElement>(null);
  const [internal, setInternal] = useState(String(props.defaultValue ?? ''));
  const [revealed, setRevealed] = useState(false);
  const password = type === 'password';
  const filled = String(props.value ?? internal).length > 0;

  return (
    <div
      className={`text-input ${className}`}
      data-filled={filled || undefined}
      data-status={status}
      data-inverse={inverse || undefined}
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
      <div className="text-input-control">
        {startIcon}
        <input
          placeholder={placeholder}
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
          aria-invalid={status === 'error' || undefined}
          aria-describedby={helperText ? inputId + '-help' : undefined}
        />
        {clearable && (
          <CloseButton
            size={20}
            data-tu-clear=""
            aria-label="Clear input"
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
            className="text-input-password-toggle"
            aria-controls={inputId}
            aria-label={revealed ? 'Hide password' : 'Show password'}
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
            className="text-input-success"
            role="img"
            aria-label="Success"
          >
            <Icon
              name="success"
              size={20}
            />
          </span>
        )}
      </div>
      {helperText && (
        <p
          className="text-input-help body-sm"
          id={inputId + '-help'}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}
