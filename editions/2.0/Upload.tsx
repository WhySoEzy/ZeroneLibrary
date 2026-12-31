/** @jsxImportSource react */
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { Icon } from './Icon';
import { ProgressBar } from './ProgressBar';
import { Dropzone } from './Dropzone';
import './Upload.css';
export interface UploadProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'image' | 'file' | 'dropzone';
  subtext?: string;
  children?: ReactNode;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  defaultImages?: string[];
  showAdd?: boolean;
  status?: 'default' | 'uploading' | 'error';
  progress?: number;
  onFilesChange?: (files: File[]) => void;
  onRemove?: (index: number) => void;
}
export function Upload({
  variant = 'image',
  subtext,
  children,
  accept,
  multiple = true,
  disabled = false,
  defaultImages = [],
  showAdd = true,
  status = 'default',
  progress = 40,
  onFilesChange,
  onRemove,
  className = '',
  ...props
}: UploadProps) {
  const [images, setImages] = useState(defaultImages),
    input = useRef<HTMLInputElement>(null),
    created = useRef<string[]>([]);
  useEffect(() => () => created.current.forEach((url) => URL.revokeObjectURL(url)), []);

  function removeImage(index: number) {
    const src = images[index];
    const ownedIndex = created.current.indexOf(src);
    if (ownedIndex !== -1) {
      URL.revokeObjectURL(src);
      created.current.splice(ownedIndex, 1);
    }
    setImages((current) => current.filter((_, imageIndex) => imageIndex !== index));
    onRemove?.(index);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    event.stopPropagation();
    const files = Array.from(event.currentTarget.files ?? []);
    if (variant === 'image') {
      const next = files
        .filter((file) => file.type.startsWith('image/'))
        .map((file) => URL.createObjectURL(file));
      created.current.push(...next);
      setImages((current) => [...current, ...next]);
    }
    onFilesChange?.(files);
    event.currentTarget.value = '';
  }

  const content = (
    <>
      {children}
      {images.map((src, i) => (
        <span
          className="zr-upload-image"
          key={src + i}
        >
          <img
            src={src}
            width="88"
            height="88"
            alt={`Uploaded image ${i + 1}`}
          />
          <button
            type="button"
            aria-label={`Remove image ${i + 1}`}
            disabled={disabled}
            onClick={() => removeImage(i)}
          >
            <Icon
              name="tableTrash"
              size={16}
            />
          </button>
        </span>
      ))}
    </>
  );
  if (variant === 'dropzone')
    return (
      <Dropzone
        {...props}
        {...{
          subtext,
          accept,
          multiple,
          disabled,
          showAdd,
          status,
          progress,
          onFilesChange,
          className,
        }}
        showAttachments={false}
      >
        {content}
      </Dropzone>
    );
  return (
    <div
      {...props}
      className={`zr-upload ${className}`}
      data-variant={variant}
      data-tu-upload=""
      data-disabled={disabled || undefined}
    >
      {content}
      {showAdd && (
        <button
          type="button"
          className="zr-upload-add"
          data-status={status}
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation();
            input.current?.click();
          }}
        >
          {status === 'uploading' ? (
            <>
              <span>Uploading</span>
              <ProgressBar
                value={progress}
                style={{ width: 80, height: 2 }}
              />
            </>
          ) : (
            <>
              <Icon
                name={variant === 'image' ? 'plus' : 'upload'}
                size={variant === 'image' ? 20 : 18}
              />
              <span>Upload</span>
              {subtext && <small>{subtext}</small>}
            </>
          )}
        </button>
      )}
      <input
        ref={input}
        type="file"
        aria-label={variant === 'image' ? 'Choose images' : 'Choose files'}
        accept={accept || (variant === 'image' ? 'image/*' : undefined)}
        multiple={multiple}
        disabled={disabled}
        onChange={handleFileChange}
      />
    </div>
  );
}
