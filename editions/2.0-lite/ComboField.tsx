/** @jsxImportSource react */
import { useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import './ComboField.css';
import { clearTextControl } from './ClearTextControl';
import { CloseButton } from './CloseButton';
import { fieldDefaults } from './FieldDefaults';
import { Divider } from './Divider';
import { Dropdown, type DropdownOption } from './Dropdown';
import { Label } from './Label';
import { Icon } from './Icon';

export interface ComboFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix' | 'size'> {
  label: string;
  labelIcon?: ReactNode;
  prefix: ReactNode;
  prefixIcon?: ReactNode;
  prefixLabel?: string;
  prefixOptions?: DropdownOption[];
  prefixValue?: string;
  prefixMenuMinWidth?: number;
  onPrefixValueChange?: (value: string) => void;
  onPrefixClick?: () => void;
  helperText?: string;
  clearable?: boolean;
  size?: 'small' | 'medium' | 'large';
  status?: 'default' | 'error' | 'success';
}

export function ComboField({
  placeholder = fieldDefaults.placeholder,
  label,
  labelIcon,
  prefix,
  prefixIcon,
  prefixLabel = 'Choose prefix',
  prefixOptions,
  prefixValue,
  prefixMenuMinWidth = 100,
  onPrefixValueChange,
  onPrefixClick,
  helperText,
  clearable = true,
  size = 'medium',
  status = 'default',
  id,
  disabled,
  required,
  className = '',
  'aria-describedby': describedBy,
  ...props
}: ComboFieldProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const helperId = `${inputId}-help`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedPrefix, setSelectedPrefix] = useState('');
  const currentPrefix = prefixValue ?? selectedPrefix;
  const prefixOption = prefixOptions?.find((option) => option.value === currentPrefix);
  const [hasInput, setHasInput] = useState(Boolean(String(props.defaultValue ?? '')));
  const hasValue = props.value === undefined ? hasInput : String(props.value).length > 0;
  return (
    <div
      className={`combo ${className}`}
      data-size={size}
      data-status={status}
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
      <div
        className="combo-control"
        data-disabled={disabled || undefined}
      >
        {prefixOptions?.length ? (
          <Dropdown
            className="combo-prefix"
            label=""
            triggerLabel={prefixLabel}
            options={prefixOptions}
            value={currentPrefix}
            fieldContent={prefixOption?.label ?? prefix}
            startIcon={prefixOption?.startIcon ?? prefixIcon}
            disabled={disabled}
            portal
            menuMinWidth={prefixMenuMinWidth}
            portalAlign="center"
            onValueChange={(value) => {
              setSelectedPrefix(value);
              onPrefixValueChange?.(value);
            }}
          />
        ) : (
          <button
            type="button"
            aria-label={prefixLabel}
            onClick={onPrefixClick}
            disabled={disabled}
          >
            {prefixIcon}
            {prefix}
            <Icon
              name="comboCaret"
              size={16}
            />
          </button>
        )}
        <Divider
          className="combo-divider"
          orientation="vertical"
          weight="thin"
          length={20}
        />
        <input
          placeholder={placeholder}
          {...props}
          id={inputId}
          ref={inputRef}
          disabled={disabled}
          required={required}
          onInput={(event) => {
            setHasInput(event.currentTarget.value !== '');
            props.onInput?.(event);
          }}
          aria-invalid={status === 'error' || props['aria-invalid'] || undefined}
          aria-describedby={
            [describedBy, helperText ? helperId : ''].filter(Boolean).join(' ') || undefined
          }
        />
        {status === 'success' && !disabled && (
          <span
            className="combo-success"
            role="img"
            aria-label="Success"
          >
            <Icon
              name="success"
              size={20}
            />
          </span>
        )}
        {status !== 'success' && clearable && hasValue && !disabled && !props.readOnly && (
          <CloseButton
            size={16}
            aria-label="Clear input"
            onClick={() => {
              if (inputRef.current) clearTextControl(inputRef.current);
            }}
          />
        )}
      </div>
      {helperText && (
        <p
          id={helperId}
          className="combo-help body-sm"
        >
          {helperText}
        </p>
      )}
    </div>
  );
}
