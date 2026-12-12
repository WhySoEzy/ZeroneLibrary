/** @jsxImportSource react */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { embeddedSvg } from './EmbeddedSvg';
import './ExportButton.css';

const fileIcons = {
  docs: '/assets/zerone/file-attachment/docs.svg',
  excel: '/assets/zerone/file-attachment/excel.svg',
  word: '/assets/zerone/file-attachment/word.svg',
  pdf: '/assets/zerone/file-attachment/pdf.svg',
  ppt: '/assets/zerone/file-attachment/ppt.svg',
};

export interface ExportButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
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
    <button
      {...props}
      type={type}
      className={`export-button ${className}`}
      data-state={state}
    >
      <img
        className="export-button-icon"
        src={embeddedSvg(fileIcons[fileIcon])}
        alt=""
        draggable={false}
      />
      <span className="export-button-label">{children}</span>
    </button>
  );
}
