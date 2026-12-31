/** @jsxImportSource react */
import { embeddedSvg } from './EmbeddedSvg';
import { useRef, useState, type DragEvent, type HTMLAttributes } from 'react';
import { Button } from './Button';
import { FileAttachment, type FileAttachmentProps } from './FileAttachment';
import { ProgressBar } from './ProgressBar';
import { Icon } from './Icon';
import './Dropzone.css';

export interface DropzoneProps extends HTMLAttributes<HTMLDivElement> {
  zoneType?: '1' | '2' | '3';
  device?: 'desktop' | 'mobile';
  subtext?: string;
  showAttachments?: boolean;
  defaultAttachments?: Pick<FileAttachmentProps, 'fileName' | 'fileSize' | 'fileIcon'>[];
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  showAdd?: boolean;
  status?: 'default' | 'uploading' | 'error';
  progress?: number;
  onFilesChange?: (files: File[]) => void;
}

const headlines = (
  <>
    Drag &amp; drop <span>images, videos,</span> or any <span>file</span>
  </>
);

export function Dropzone({
  zoneType = '1',
  device,
  subtext,
  showAttachments = true,
  defaultAttachments = [],
  accept,
  multiple = true,
  disabled = false,
  showAdd = true,
  status = 'default',
  progress = 40,
  onFilesChange,
  children,
  className = '',
  ...props
}: DropzoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [attachments, setAttachments] = useState(defaultAttachments);
  const choose = () => input.current?.click();
  const addFiles = (files: File[]) => {
    if (disabled || files.length === 0) return;
    const selected = multiple ? files : files.slice(0, 1);
    if (showAttachments) {
      const next = selected.map((file) => ({
        fileName: file.name,
        fileSize: `${Math.max(1, Math.ceil(file.size / 1024))} KB`,
      }));
      setAttachments((current) => (multiple ? [...current, ...next] : next));
    }
    onFilesChange?.(selected);
  };
  const dropHandlers = {
    onDragOver(event: DragEvent<HTMLElement>) {
      event.preventDefault();
      if (!disabled) setDragging(true);
    },
    onDragLeave(event: DragEvent<HTMLElement>) {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop(event: DragEvent<HTMLElement>) {
      event.preventDefault();
      setDragging(false);
      addFiles(Array.from(event.dataTransfer.files));
    },
  };

  return (
    <div
      {...props}
      className={`zr-upload zr-dropzone ${className}`}
      data-variant="dropzone"
      data-zone-type={zoneType}
      data-device={zoneType === '1' ? device : undefined}
      data-tu-upload=""
      data-disabled={disabled || undefined}
    >
      {children}
      {showAdd &&
        (zoneType === '2' && status !== 'uploading' ? (
          <div
            className="zr-dropzone-zone zr-dropzone-expanded"
            data-dragging={dragging || undefined}
            data-status={status}
            {...dropHandlers}
          >
            <div className="zr-dropzone-copy">
              <strong>{headlines}</strong>
              <span>or</span>
            </div>
            <Button
              size="medium"
              disabled={disabled}
              onClick={choose}
            >
              Choose file
            </Button>
          </div>
        ) : (
          <button
            type="button"
            className="zr-upload-add zr-dropzone-zone"
            disabled={disabled}
            data-dragging={dragging || undefined}
            data-status={status}
            onClick={(event) => {
              event.stopPropagation();
              choose();
            }}
            {...dropHandlers}
          >
            {status === 'uploading' ? (
              <>
                <span>Uploading</span>
                <ProgressBar
                  value={progress}
                  style={{ width: '5rem', height: '0.125rem' }}
                />
              </>
            ) : zoneType === '3' ? (
              <>
                <img
                  className="zr-dropzone-picture"
                  src={embeddedSvg("/assets/zerone/dropzone/pictures.svg")}
                  width="80"
                  height="80"
                  alt=""
                  draggable={false}
                />
                <span className="zr-dropzone-copy">
                  <strong>{headlines}</strong>
                  <span>
                    or <span className="zr-upload-select">browse files</span> on your computer
                  </span>
                </span>
              </>
            ) : (
              <>
                <span className="zr-upload-instruction">
                  <Icon
                    name="upload"
                    size={20}
                  />
                  <span>
                    Drag and drop your file or <span className="zr-upload-select">select file</span>
                  </span>
                </span>
                {subtext && <span>{subtext}</span>}
              </>
            )}
          </button>
        ))}
      {showAttachments && attachments.length > 0 && (
        <ul className="zr-dropzone-attachments">
          {attachments.map((file, index) => (
            <li key={`${index}-${file.fileName}`}>
              <FileAttachment
                {...file}
                type={zoneType === '2' ? 'large' : 'small'}
                onRemove={
                  disabled
                    ? undefined
                    : () =>
                        setAttachments((current) =>
                          current.filter((_, position) => position !== index),
                        )
                }
              />
            </li>
          ))}
        </ul>
      )}
      <input
        type="file"
        ref={input}
        aria-label="Choose files"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        hidden
        onChange={(event) => {
          event.stopPropagation();
          addFiles(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = '';
        }}
      />
    </div>
  );
}
