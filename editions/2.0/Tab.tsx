/** @jsxImportSource react */
import { CloseButton } from './CloseButton';
import { useId, useState, type HTMLAttributes, type ReactNode } from 'react';
import './Tab.css';
export interface TabItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  content?: ReactNode;
}
export interface TabProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  items: TabItem[];
  size?: 28 | 32 | 40;
  disabled?: boolean;
  variant?: 'contained' | 'underline' | 'browser';
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}
export function Tab({
  items,
  disabled = false,
  variant = 'contained',
  size,
  value,
  defaultValue,
  onValueChange,
  className = '',
  ...props
}: TabProps) {
  const id = useId(),
    [internal, setInternal] = useState(defaultValue ?? items.find((item) => !item.disabled)?.value),
    selected = value ?? internal;
  return (
    <div
      {...props}
      className={`zr-tabs ${className}`}
      data-variant={variant}
      data-size={size}
      data-item-only={items.length === 1 ? true : undefined}
      data-tu-tabs=""
    >
      <div
        className="zr-tabs-list"
        role="tablist"
        aria-label={props['aria-label'] || 'Content tabs'}
      >
        {items.map((item, i) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            id={`${id}-${i}-tab`}
            aria-selected={selected === item.value}
            aria-controls={item.content !== undefined ? `${id}-${i}-panel` : undefined}
            tabIndex={
              selected === item.value ||
              (!items.some((item) => item.value === selected) &&
                i === items.findIndex((item) => !item.disabled))
                ? 0
                : -1
            }
            disabled={disabled || item.disabled}
            data-value={item.value}
            onClick={() => {
              setInternal(item.value);
              onValueChange?.(item.value);
            }}
            onKeyDown={(e) => {
              const buttons = [
                  ...e.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>(
                    'button:not(:disabled)',
                  ),
                ],
                at = buttons.indexOf(e.currentTarget),
                next =
                  e.key === 'ArrowRight'
                    ? (at + 1) % buttons.length
                    : e.key === 'ArrowLeft'
                      ? (at + buttons.length - 1) % buttons.length
                      : e.key === 'Home'
                        ? 0
                        : e.key === 'End'
                          ? buttons.length - 1
                          : -1;
              if (next >= 0) {
                e.preventDefault();
                buttons[next].focus();
                buttons[next].click();
              }
            }}
          >
            {item.icon}
            <span>{item.label}</span>
            {variant === 'browser' && (
              <CloseButton
                size={16}
                fill={false}
                decorative
              />
            )}
          </button>
        ))}
      </div>
      {items.map(
        (item, i) =>
          item.content !== undefined && (
            <div
              key={item.value}
              id={`${id}-${i}-panel`}
              role="tabpanel"
              aria-labelledby={`${id}-${i}-tab`}
              hidden={selected !== item.value}
              tabIndex={0}
            >
              {item.content}
            </div>
          ),
      )}
    </div>
  );
}
