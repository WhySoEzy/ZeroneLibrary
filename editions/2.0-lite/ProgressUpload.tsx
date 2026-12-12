/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import { ProgressBar, progressPercent } from './ProgressBar';
import { CloseButton } from './CloseButton';
import { Icon } from './Icon';
import './ProgressUpload.css';
export interface ProgressUploadProps extends HTMLAttributes<HTMLDivElement> {
  value?: number;
  label?: string;
  subtext?: string;
  showValue?: boolean;
  status?: 'loading' | 'determinate' | 'success' | 'error';
  cancelable?: boolean;
  retryable?: boolean;
  onCancel?: () => void;
  onRetry?: () => void;
}
export function ProgressUpload({
  value = 40,
  label,
  subtext,
  showValue = true,
  status = 'loading',
  cancelable = false,
  retryable = true,
  onCancel,
  onRetry,
  className = '',
  ...props
}: ProgressUploadProps) {
  const percent = status === 'success' ? 100 : progressPercent(value);
  return (
    <div
      {...props}
      className={`progress-upload ${className}`}
      data-status={status}
    >
      <div className="upload-content">
        {label && (
          <div className="upload-heading">
            <strong>{label}</strong>
            {showValue && <span>{percent}%</span>}
          </div>
        )}
        <ProgressBar
          value={percent}
          status={status === 'error' ? 'error' : status === 'success' ? 'success' : 'normal'}
          label={label || 'Upload progress'}
        />
        {subtext && <p className="upload-subtext body-md">{subtext}</p>}
      </div>
      {!label && showValue && <span className="upload-value">{percent}%</span>}
      {status === 'error' || status === 'success' ? (
        <Icon
          name={status === 'error' ? 'uploadError' : 'uploadSuccess'}
          size={24}
        />
      ) : null}
      {status === 'error' && retryable ? (
        <button
          type="button"
          aria-label="Retry upload"
          onClick={onRetry}
        >
          <Icon
            name="uploadRetry"
            size={24}
          />
        </button>
      ) : (
        cancelable && (
          <CloseButton
            size={24}
            fill={false}
            aria-label="Cancel upload"
            onClick={onCancel}
          />
        )
      )}
    </div>
  );
}
