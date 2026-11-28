/** @jsxImportSource react */
import type { CSSProperties, HTMLAttributes } from 'react';
import { Icon } from './Icon';
import './Divider.css';

export interface DividerProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical';
  weight?: 'thin' | 'thick';
  length?: number | string;
  symbol?: 'arrow' | 'slash' | 'dot';
}

export function Divider({ orientation = 'horizontal', weight = 'thick', length = 240, symbol,
  className = '', style, ...props }: DividerProps) {
  if(symbol) return <span className="z-separator" aria-hidden="true">
    {symbol==='arrow'?<Icon name="separatorArrow" size={13} style={{width:9}} />:symbol==='slash'?<Icon name="separatorSlash" size={17.9318} style={{width:8.97727}} />:<Icon name="separatorDot" size={6} />}
  </span>;
  return <div {...props} role="separator" aria-orientation={orientation} data-orientation={orientation} data-weight={weight}
    className={`z-divider ${className}`} style={{'--divider-length':typeof length==='number'?`${length / 16}rem`:length,...style} as CSSProperties} />;
}
