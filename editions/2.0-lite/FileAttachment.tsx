/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import { CloseButton } from './CloseButton';
import { embeddedSvg } from './EmbeddedSvg';
import { Icon } from './Icon';
import './FileAttachment.css';

const fileIcons = {
  docs: '/assets/file-attachment/docs.svg',
  excel: '/assets/file-attachment/excel.svg',
  word: '/assets/file-attachment/word.svg',
  pdf: '/assets/file-attachment/pdf.svg',
  ppt: '/assets/file-attachment/ppt.svg',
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
    <div {...props} className={`z-file-attachment ${className}`} data-type={type} data-state={state}>
      {large ? (
        <span className="z-file-attachment-icon">
          <img src={embeddedSvg(fileIcons[fileIcon])} alt="" draggable={false} />
        </span>
      ) : (
        <span className="z-file-attachment-clip"><Icon name="paperclip" size={16} /></span>
      )}
      <span className="z-file-attachment-details">
        <span className="z-file-attachment-name" title={fileName}>{fileName}</span>
        {large && <span className="z-file-attachment-size">{fileSize}</span>}
      </span>
      {removable && <CloseButton size={20} decorative={!onRemove} aria-label={`Remove ${fileName}`} onClick={onRemove} />}
    </div>
  );
}
