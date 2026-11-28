/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import { Icon } from './Icon';
import { SelectionControls } from './SelectionControls';
import './TreeSelectSupportItem.css';

export interface TreeSelectSupportItemProps extends HTMLAttributes<HTMLSpanElement> {
  type?: 'line' | 'arrow-down' | 'arrow-right' | 'checkbox' | 'icon';
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

export function TreeSelectSupportItem({
  type = 'line',
  checked,
  defaultChecked = true,
  disabled,
  onCheckedChange,
  className = '',
  'aria-label': label = 'Select item',
  ...props
}: TreeSelectSupportItemProps) {
  const checkbox = type === 'checkbox';
  const caret = type === 'arrow-down' || type === 'arrow-right';

  return (
    <span {...props} className={`z-tree-support-item ${className}`} data-type={type} aria-hidden={checkbox ? undefined : true}>
      {checkbox && <SelectionControls type="checkbox" checked={checked} defaultChecked={defaultChecked} disabled={disabled} onCheckedChange={onCheckedChange} aria-label={label} />}
      {caret && <Icon name={type === 'arrow-down' ? 'caretDown' : 'caretRight'} size={12} />}
      {type === 'icon' && <Icon name="circle" size={20} />}
    </span>
  );
}
