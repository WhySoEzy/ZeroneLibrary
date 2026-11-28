/** @jsxImportSource react */
import type { DetailsHTMLAttributes, ReactNode } from 'react';
import './Accordion.css';
import { Icon } from './Icon';

export interface AccordionProps extends Omit<DetailsHTMLAttributes<HTMLDetailsElement>, 'title'> {
  title: ReactNode;
  icon?: 'caretDown'|'plus';
  readOnly?: boolean;
  onOpenChange?: (open:boolean)=>void;
}

export function Accordion({ title, icon='caretDown', readOnly=false, onOpenChange, onToggle, children, className = '', ...props }: AccordionProps) {
  return <details {...props} className={`z-accordion ${className}`} data-icon={icon} data-readonly={readOnly||undefined} onToggle={event=>{
    if(readOnly)return;
    const current=event.currentTarget;
    if(current.open)current.parentElement?.closest('.z-accordion-list')?.querySelectorAll<HTMLDetailsElement>(':scope > .z-accordion[open]').forEach(item=>{if(item!==current)item.open=false;});
    onToggle?.(event);onOpenChange?.(current.open);
  }}>
    <summary aria-disabled={readOnly||undefined} tabIndex={readOnly?-1:undefined} onClick={event=>{if(readOnly)event.preventDefault();}}>{title}<span className="z-accordion-icon"><Icon name={icon} size={20} /></span></summary>
    <div className="z-accordion-content">{children}</div>
  </details>;
}
