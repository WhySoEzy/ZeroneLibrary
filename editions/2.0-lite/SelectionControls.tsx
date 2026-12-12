/** @jsxImportSource react */
import type { InputHTMLAttributes, ReactNode } from 'react';
import { selectionAssets } from './SAssets';
import './SelectionControls.css';
export interface SelectionControlsProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  type?: 'radio' | 'checkbox' | 'toggle';
  label?: ReactNode;
  size?: 'small' | 'base';
  labelTone?: 'primary' | 'secondary';
  reverse?: boolean;
  inverse?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}
export function SelectionControls({
  type = 'radio',
  label,
  size = 'base',
  labelTone = 'primary',
  reverse = false,
  inverse = false,
  checked,
  defaultChecked = false,
  disabled,
  onChange,
  onCheckedChange,
  className = '',
  ...props
}: SelectionControlsProps) {
  return (
    <label
      className={`selection ${className}`}
      data-type={type}
      data-size={size}
      data-label-tone={labelTone}
      data-reverse={(reverse && !!label) || undefined}
      data-inverse={inverse || undefined}
      data-disabled={disabled || undefined}
    >
      <span className="selection-control">
        <input
          {...props}
          type={type === 'radio' ? 'radio' : 'checkbox'}
          role={type === 'toggle' ? 'switch' : undefined}
          checked={checked}
          defaultChecked={checked === undefined ? defaultChecked : undefined}
          disabled={disabled}
          aria-label={props['aria-label'] || (!label ? 'Selection' : undefined)}
          onChange={(e) => {
            onChange?.(e);
            onCheckedChange?.(e.target.checked);
          }}
        />
        <span
          className="selection-off"
          aria-hidden="true"
        >
          {type === 'toggle' && (
            <img
              src={selectionAssets.toggleOff}
              alt=""
              width="44"
              height="24"
            />
          )}
        </span>
        <span
          className="selection-on"
          aria-hidden="true"
        >
          {type === 'radio' && (
            <svg
              viewBox="0 0 20 20"
              width="20"
              height="20"
              focusable="false"
            >
              <circle
                className="selection-radio-ring"
                cx="10"
                cy="10"
                r="9.25"
                strokeWidth="1.5"
              />
              <circle
                className="selection-radio-dot"
                cx="10"
                cy="10"
                r="6"
              />
            </svg>
          )}
          {type === 'checkbox' && (
            <svg
              viewBox="0 0 20 20"
              width="100%"
              height="100%"
              fill="none"
              focusable="false"
            >
              <path
                d="m5 10 3.333 3 6.667-6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          {type === 'toggle' && (
            <img
              src={selectionAssets.toggleOn}
              alt=""
              width="44"
              height="24"
            />
          )}
        </span>
      </span>
      {label && <span className="selection-label">{label}</span>}
    </label>
  );
}
