/** @jsxImportSource react */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { embeddedSvg } from './EmbeddedSvg';
import './ExportButton.css';

const fileIcons = {
  docs: '/assets/file-attachment/docs.svg',
  excel: '/assets/file-attachment/excel.svg',
  word: '/assets/file-attachment/word.svg',
  pdf: '/assets/file-attachment/pdf.svg',
  ppt: '/assets/file-attachment/ppt.svg',
};

export interface ExportButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children?: ReactNode;
  fileIcon?: keyof typeof fileIcons;
  state?: 'default' | 'hover';
}

export function ExportButton({
  children = 'Export',
  fileIcon = 'docs',
  state = 'default',
  type = 'button',
  className = '',
  ...props
}: ExportButtonProps) {
  return (
    <button {...props} type={type} className={`z-export-button ${className}`} data-state={state}>
      <img className="z-export-button-icon" src={embeddedSvg(fileIcons[fileIcon])} alt="" draggable={false} />
      <span className="z-export-button-label">{children}</span>
    </button>
  );
}
