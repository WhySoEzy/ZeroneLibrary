/** @jsxImportSource react */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { FileIcon, type FileIconType } from './FileIcon';
import './ExportButton.css';

export interface ExportButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children?: ReactNode;
  fileIcon?: FileIconType;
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
    <button
      {...props}
      type={type}
      className={`zr-export-button ${className}`}
      data-state={state}
    >
      <FileIcon className="zr-export-button-icon" type={fileIcon} />
      <span className="zr-export-button-label">{children}</span>
    </button>
  );
}
