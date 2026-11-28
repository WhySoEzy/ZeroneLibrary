/** @jsxImportSource react */
import type { HTMLAttributes, ReactNode } from 'react';
import './AppBarHeader.css';
import { Icon } from './Icon';

export interface AppBarHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  inverse?: boolean;
}

export function AppBarHeader({ title, leading = <Icon name="caretLeft" />, trailing, inverse = false,
  className = '', ...props }: AppBarHeaderProps) {
  return <header {...props} data-inverse={inverse} className={`z-app-header ${className}`}>
    <div className="z-header-leading">{leading}</div>
    <div className="z-header-title">{title}</div>
    <div className="z-header-trailing">{trailing}</div>
  </header>;
}
