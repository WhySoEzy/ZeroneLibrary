/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import { CloseButton } from './CloseButton';
import { FileIcon, type FileIconType } from './FileIcon';
import { Icon } from './Icon';
import './FileAttachment.css';

export interface FileAttachmentProps extends HTMLAttributes<HTMLDivElement> {
  type?: 'small' | 'large';
  state?: 'default' | 'hover';
  fileName?: string;
  fileSize?: string;
  fileIcon?: FileIconType;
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
      className={`zr-file-attachment ${className}`}
      data-type={type}
      data-state={state}
    >
      {large ? (
        <FileIcon className="zr-file-attachment-icon" type={fileIcon} />
      ) : (
        <span className="zr-file-attachment-clip">
          <Icon
            name="paperclip"
            size={16}
          />
        </span>
      )}
      <span className="zr-file-attachment-details">
        <span
          className="zr-file-attachment-name"
          title={fileName}
        >
          {fileName}
        </span>
        {large && <span className="zr-file-attachment-size">{fileSize}</span>}
      </span>
      {removable && (
        <CloseButton
          size={16}
          decorative={!onRemove}
          aria-label={`Remove ${fileName}`}
          onClick={onRemove}
        />
      )}
    </div>
  );
}
