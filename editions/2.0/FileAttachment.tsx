/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import { CloseButton } from './CloseButton';
import { embeddedSvg } from './EmbeddedSvg';
import { Icon } from './Icon';
import './FileAttachment.css';

const fileIcons = {
  docs: '/assets/zerone/file-attachment/docs.svg',
  excel: '/assets/zerone/file-attachment/excel.svg',
  word: '/assets/zerone/file-attachment/word.svg',
  pdf: '/assets/zerone/file-attachment/pdf.svg',
  ppt: '/assets/zerone/file-attachment/ppt.svg',
};

export interface FileAttachmentProps extends HTMLAttributes<HTMLDivElement> {
  type?: 'small' | 'large';
  state?: 'default' | 'hover';
  fileName?: string;
  fileSize?: string;
  fileIcon?: keyof typeof fileIcons;
  removable?: boolean;
  onRemove?: () => void;
}

export function FileAttachment({
  type = 'small',
  state = 'default',
  fileName = 'File-name.png',
  fileSize = '24 KB',
  fileIcon = 'docs',
  removable = true,
  onRemove,
  className = '',
  ...props
}: FileAttachmentProps) {
  const large = type === 'large';
  return (
    <div
      {...props}
      className={`file-attachment ${className}`}
      data-type={type}
      data-state={state}
    >
      {large ? (
        <span className="file-attachment-icon">
          <img
            src={embeddedSvg(fileIcons[fileIcon])}
            alt=""
            draggable={false}
          />
        </span>
      ) : (
        <span className="file-attachment-clip">
          <Icon
            name="paperclip"
            size={16}
          />
        </span>
      )}
      <span className="file-attachment-details">
        <span
          className="file-attachment-name"
          title={fileName}
        >
          {fileName}
        </span>
        {large && <span className="file-attachment-size">{fileSize}</span>}
      </span>
      {removable && (
        <CloseButton
          size={20}
          decorative={!onRemove}
          aria-label={`Remove ${fileName}`}
          onClick={onRemove}
        />
      )}
    </div>
  );
}
