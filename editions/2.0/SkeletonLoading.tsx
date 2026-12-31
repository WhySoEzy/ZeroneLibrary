/** @jsxImportSource react */
import type { CSSProperties, HTMLAttributes } from 'react';
import './SkeletonLoading.css';
export interface SkeletonLoadingProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'content' | 'paragraph' | 'button' | 'image' | 'avatar';
  width?: number | string;
  height?: number | string;
  lines?: number;
  lastLineWidth?: number | string;
  animate?: boolean;
}
export function SkeletonLoading({
  variant = 'content',
  width,
  height,
  lines = 3,
  lastLineWidth = 'calc(100% - 7.5rem)',
  animate = true,
  className = '',
  style,
  ...props
}: SkeletonLoadingProps) {
  return (
    <div
      {...props}
      className={`zr-skeleton ${className}`}
      data-variant={variant}
      data-animate={animate || undefined}
      role="status"
      aria-label="Loading"
      style={{ width, height, ...style } as CSSProperties}
    >
      {variant === 'paragraph' &&
        Array.from({ length: lines }, (_, i) => (
          <span
            key={i}
            style={{ width: i === lines - 1 ? lastLineWidth : '100%' }}
          />
        ))}
    </div>
  );
}
