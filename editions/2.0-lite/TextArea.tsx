/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { useId, useRef, useState, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { clearTextControl } from './ClearTextControl';
import { CloseButton } from './CloseButton';
import { Label } from './Label';
import './TextArea.css';
export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  inverse?: boolean;
  /** Outline surface in 2.0 Lite only. Inverse takes precedence. */
  outline?: boolean;
  label?: string;
  labelIcon?: ReactNode;
  helperText?: string;
  status?: 'default' | 'error';
  resize?: 'none' | 'vertical' | 'both';
  clearable?: boolean;
  onClear?: () => void;
}
export function TextArea({
  inverse = false,
  outline = false,
  placeholder,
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
  const labels = useZeroneLabels();
  const generated = useId(),
    inputId = id || generated,
    input = useRef<HTMLTextAreaElement>(null),
    [internal, setInternal] = useState(String(props.defaultValue ?? ''));
  const filled = String(props.value ?? internal).length > 0;
  return (
    <div
      className={`zr-text-area ${className}`}
      data-inverse={inverse || undefined}
      data-outline={(!inverse && outline) || undefined}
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
      <div className="zr-text-area-control">
        <textarea
          placeholder={placeholder ?? labels.inputPlaceholder}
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
          aria-invalid={status === 'error' || props['aria-invalid']}
          aria-describedby={[props['aria-describedby'], helperText && inputId + '-help'].filter(Boolean).join(' ') || undefined}
        />
        {clearable && (
          <CloseButton
            size={16}
            data-tu-clear=""
            aria-label={labels.clearInput}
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
          className="zr-text-area-help body-sm"
          id={inputId + '-help'}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}
