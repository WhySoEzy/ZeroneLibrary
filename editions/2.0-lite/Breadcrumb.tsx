/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import './Breadcrumb.css';
import { Divider } from './Divider';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  state?: 'default' | 'hover' | 'current' | 'truncated';
}
export interface BreadcrumbProps extends HTMLAttributes<HTMLElement> {
  items: BreadcrumbItem[];
  separator?: string;
}

export function Breadcrumb({ items, separator = '/', className = '', ...props }: BreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      {...props}
      className={`zr-breadcrumb ${className}`}
    >
      <ol>
        {items.map((item, index) => {
          const state = item.state ?? (index === items.length - 1 ? 'current' : 'default');
          return (
            <li
              key={`${index}-${item.label}`}
              data-state={state}
            >
              {index > 0 && (
                <span
                  className="zr-breadcrumb-separator"
                  aria-hidden="true"
                >
                  {separator === '/' ? <Divider symbol="slash" /> : separator}
                </span>
              )}
              {state === 'current' ? (
                <span aria-current="page">{item.label}</span>
              ) : state === 'truncated' ? (
                <span aria-label="More breadcrumb pages">…</span>
              ) : item.href ? (
                <a href={item.href}>{item.label}</a>
              ) : (
                <span>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
