/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { useRef, useState, type InputHTMLAttributes } from 'react';
import { clearTextControl } from './ClearTextControl';
import { CloseButton } from './CloseButton';
import { Icon } from './Icon';
import './SearchBar.css';
export interface SearchBarProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onSubmit'> {
  clearable?: boolean;
  inverse?: boolean;
  status?: 'default' | 'success' | 'error';
  onValueChange?: (value: string) => void;
  onSearch?: (value: string) => void;
}
export function SearchBar({
  value,
  defaultValue = '',
  placeholder,
  clearable = true,
  inverse = false,
  status = 'default',
  onValueChange,
  onSearch,
  onChange,
  className = '',
  disabled,
  ...props
}: SearchBarProps) {
  const labels = useZeroneLabels();
  const [internal, setInternal] = useState(String(defaultValue)),
    input = useRef<HTMLInputElement>(null),
    current = String(value ?? internal),
    hasValue = current.length > 0;
  return (
    <div
      className={`zr-search-bar ${className}`}
      data-filled={hasValue || undefined}
      data-inverse={inverse || undefined}
      data-status={status === 'default' ? undefined : status}
      data-disabled={disabled || undefined}
      data-s-search=""
    >
      <Icon
        name="search"
        size={20}
      />
      <input
        {...props}
        ref={input}
        onInput={(event) => {
          setInternal(event.currentTarget.value);
          props.onInput?.(event);
        }}
        type="search"
        aria-invalid={status === 'error' || props['aria-invalid']}
        aria-label={props['aria-label'] || labels.search}
        placeholder={placeholder ?? labels.search}
        value={current}
        disabled={disabled}
        onChange={(e) => {
          setInternal(e.target.value);
          onChange?.(e);
          onValueChange?.(e.target.value);
        }}
        onKeyDown={(e) => {
          props.onKeyDown?.(e);
          if (e.key === 'Enter') onSearch?.(e.currentTarget.value);
        }}
      />
      {clearable && hasValue && !disabled && (
        <CloseButton
          size={20}
          aria-label={labels.clearSearch}
          disabled={props.readOnly}
          onClick={() => {
            const el = input.current;
            if (el) clearTextControl(el);
          }}
        />
      )}
    </div>
  );
}
