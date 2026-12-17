/** @jsxImportSource react */
import { useRef, useState, type InputHTMLAttributes } from 'react';
import { clearTextControl } from './ClearTextControl';
import { CloseButton } from './CloseButton';
import { Icon } from './Icon';
import './SearchBar.css';
export interface SearchBarProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'onSubmit'> {
  clearable?: boolean;
  inverse?: boolean;
  onValueChange?: (value: string) => void;
  onSearch?: (value: string) => void;
}
export function SearchBar({
  value,
  defaultValue = '',
  placeholder = 'Search',
  clearable = true,
  inverse = false,
  onValueChange,
  onSearch,
  onChange,
  className = '',
  disabled,
  ...props
}: SearchBarProps) {
  const [internal, setInternal] = useState(String(defaultValue)),
    input = useRef<HTMLInputElement>(null),
    current = String(value ?? internal),
    hasValue = current.length > 0;
  return (
    <div
      className={`search-bar ${className}`}
      data-filled={hasValue || undefined}
      data-inverse={inverse || undefined}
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
        aria-label={props['aria-label'] || 'Search'}
        placeholder={placeholder}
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
          aria-label="Clear search"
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
