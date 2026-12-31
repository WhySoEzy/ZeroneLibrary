/** @jsxImportSource react */
import { useState, type HTMLAttributes, type ReactNode } from 'react';
import './AppNavbar.css';
import { nextNavigationValue } from './ComponentState';

export interface AppNavbarItem {
  value: string;
  label: string;
  icon: ReactNode;
}
export interface AppNavbarProps
  extends Omit<HTMLAttributes<HTMLElement>, 'onSelect' | 'defaultValue'> {
  items: AppNavbarItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  showLabels?: boolean;
  itemOnly?: boolean;
}

export function AppNavbar({
  items,
  value,
  defaultValue,
  onValueChange,
  showLabels = true,
  itemOnly = false,
  className = '',
  ...props
}: AppNavbarProps) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.value),
    active = value ?? internal;
  return (
    <nav
      aria-label="App navigation"
      {...props}
      className={`zr-app-navbar ${className}`}
      data-demo-navbar=""
      data-item-only={itemOnly || undefined}
    >
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          className="zr-demo-navbar-item"
          aria-label={item.label}
          aria-pressed={active === item.value}
          onClick={() => {
            const next = nextNavigationValue(active, item.value, itemOnly);
            setInternal(next);
            onValueChange?.(next);
          }}
          onKeyDown={(event) => {
            const buttons = [
                ...event.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>(
                  'button:not(:disabled)',
                ),
              ],
              index = buttons.indexOf(event.currentTarget),
              next =
                event.key === 'ArrowRight'
                  ? (index + 1) % buttons.length
                  : event.key === 'ArrowLeft'
                    ? (index + buttons.length - 1) % buttons.length
                    : event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? buttons.length - 1
                        : -1;
            if (next >= 0) {
              event.preventDefault();
              buttons[next].focus();
              buttons[next].click();
            }
          }}
        >
          <span
            className="zr-nav-icon"
            aria-hidden="true"
          >
            {item.icon}
          </span>
          {showLabels && <span>{item.label}</span>}
        </button>
      ))}
    </nav>
  );
}
