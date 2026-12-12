/** @jsxImportSource react */
import { useId, useRef, useState, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { clearTextControl } from './ClearTextControl';
import { CloseButton } from './CloseButton';
import { Label } from './Label';
import './TextArea.css';
import { fieldDefaults } from './FieldDefaults';
export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  labelIcon?: ReactNode;
  helperText?: string;
  status?: 'default' | 'error';
  resize?: 'none' | 'vertical' | 'both';
  clearable?: boolean;
  onClear?: () => void;
}
export function TextArea({
  placeholder = fieldDefaults.placeholder,
  label = 'Label',
  labelIcon,
  helperText,
  status = 'default',
  resize = 'vertical',
  clearable = true,
  onClear,
  className = '',
  id,
  required,
  disabled,
  ...props
}: TextAreaProps) {
  const generated = useId(),
    inputId = id || generated,
    input = useRef<HTMLTextAreaElement>(null),
    [internal, setInternal] = useState(String(props.defaultValue ?? ''));
  const filled = String(props.value ?? internal).length > 0;
  return (
    <div
      className={`text-area ${className}`}
      data-filled={filled || undefined}
      data-status={status}
      data-disabled={disabled || undefined}
    >
      {label && (
        <Label
          icon={labelIcon}
          size="small"
          htmlFor={inputId}
          required={required}
          disabled={disabled}
        >
          {label}
        </Label>
      )}
      <div className="text-area-control">
        <textarea
          placeholder={placeholder}
          {...props}
          id={inputId}
          ref={input}
          onInput={(event) => {
            setInternal(event.currentTarget.value);
            props.onInput?.(event);
          }}
          required={required}
          disabled={disabled}
          style={{ resize, ...props.style }}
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
      </div>
      {helperText && (
        <p
          className="text-area-help body-sm"
          id={inputId + '-help'}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}
