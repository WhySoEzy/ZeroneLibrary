/** @jsxImportSource react */
import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import './ComboField.css';
import { fieldDefaults } from './FieldDefaults';
import { Divider } from './Divider';
import { Label } from './Label';
import { Icon } from './Icon';

export interface ComboFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix' | 'size'> {
  label: string;
  labelIcon?:ReactNode;
  prefix: ReactNode;
  prefixIcon?:ReactNode;
  prefixLabel?: string;
  onPrefixClick?: () => void;
  helperText?: string;
  size?: 'small' | 'medium' | 'large';
  status?: 'default' | 'error' | 'success';
}

export function ComboField({ placeholder=fieldDefaults.placeholder, label,labelIcon, prefix, prefixIcon, prefixLabel = 'Choose prefix', onPrefixClick,
  helperText, size = 'medium', status = 'default', id, disabled, required,
  className = '', 'aria-describedby': describedBy, ...props }: ComboFieldProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const helperId = `${inputId}-help`;
  return <div className={`z-combo ${className}`} data-size={size} data-status={status}>
    {label&&<Label icon={labelIcon} htmlFor={inputId} size="small" disabled={disabled} required={required}>{label}</Label>}
    <div className="z-combo-control" data-disabled={disabled || undefined}>
      <button type="button" aria-label={prefixLabel} onClick={onPrefixClick} disabled={disabled}>
        {prefixIcon}{prefix}<Icon name="comboCaret" size={16} style={{color:'#888994'}} />
      </button>
      <Divider className="z-combo-divider" orientation="vertical" weight="thin" length={20} />
      <input placeholder={placeholder} {...props} id={inputId} disabled={disabled} required={required}
        aria-invalid={status === 'error' || props['aria-invalid'] || undefined}
        aria-describedby={[describedBy, helperText ? helperId : ''].filter(Boolean).join(' ') || undefined} />
    </div>
    {helperText && <p id={helperId} className="z-combo-help">{helperText}</p>}
  </div>;
}
