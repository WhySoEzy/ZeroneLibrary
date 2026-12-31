/** @jsxImportSource react */
import { createContext, useContext, useId, type FieldsetHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { useGroupCheck } from './GroupChecks';
import './SelectionControls.css';
const RadioName = createContext<string | undefined>(undefined);

export interface SelectionGroupProps extends FieldsetHTMLAttributes<HTMLFieldSetElement> {
  legend: ReactNode;
  direction?: 'vertical' | 'horizontal';
}

/** One fieldset per question. Only radio inputs inherit the group name. */
export function SelectionGroup({ legend, name, direction = 'vertical', className = '', children, ...props }: SelectionGroupProps) {
  const id = useId();
  return (
    <fieldset {...props} name={name} className={`zr-selection-group ${className}`}>
      <legend>{legend}</legend>
      <div data-direction={direction}>
        <RadioName.Provider value={name || id}>{children}</RadioName.Provider>
      </div>
    </fieldset>
  );
}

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
  const name = useContext(RadioName);
  const ref = useGroupCheck<HTMLLabelElement>('.zr-selection', 'SelectionGroup');
  return (
    <label
      ref={ref}
      className={`zr-selection ${className}`}
      data-type={type}
      data-size={size}
      data-label-tone={labelTone}
      data-reverse={(reverse && !!label) || undefined}
      data-inverse={inverse || undefined}
      data-disabled={disabled || undefined}
    >
      <span className="zr-selection-control">
        <input
          {...props}
          name={props.name ?? (type === 'radio' ? name : undefined)}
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
        <span className="zr-selection-off" aria-hidden="true" />
        <span
          className="zr-selection-on"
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
                className="zr-selection-radio-ring"
                cx="10"
                cy="10"
                r="9.25"
                strokeWidth="1.5"
              />
              <circle
                className="zr-selection-radio-dot"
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
        </span>
      </span>
      {label && <span className="zr-selection-label">{label}</span>}
    </label>
  );
}
