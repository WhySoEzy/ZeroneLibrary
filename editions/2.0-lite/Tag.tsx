/** @jsxImportSource react */
import { CloseButton } from './CloseButton';
import { useState, type HTMLAttributes, type ReactNode } from 'react';
import { Avatar } from './Avatar';

import './Tag.css';
import { nextSelected } from './ComponentState';
export interface TagProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'onChange'> {
  pill?: boolean;
  inverse?: boolean;
  removable?: boolean;
  selected?: boolean;
  defaultSelected?: boolean;
  selectable?: boolean;
  tone?: 'normal' | 'positive' | 'negative' | 'warning' | 'info' | 'inprogress';
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  /** Use true for the image placeholder or pass a custom image URL. */
  image?: string | boolean;
  onRemove?: () => void;
  onSelectedChange?: (selected: boolean) => void;
}
export function Tag({
  pill = false,
  inverse = false,
  removable = false,
  selected,
  defaultSelected = false,
  selectable = false,
  tone,
  startIcon,
  endIcon,
  image,
  onRemove,
  onSelectedChange,
  children = 'Label',
  className = '',
  ...props
}: TagProps) {
  const [internal, setInternal] = useState(defaultSelected);
  const active = selected ?? internal;

  function toggleSelection() {
    const next = nextSelected(active);
    setInternal(next);
    onSelectedChange?.(next);
  }

  return (
    <span
      {...props}
      className={`zr-tag ${className}`}
      data-pill={pill || undefined}
      data-inverse={inverse || undefined}
      data-tone={tone}
      data-selected={active || undefined}
    >
      {image && (
        <Avatar
          className="zr-tag-image"
          src={image === true ? '/assets/zerone/components-tu/image-placeholder.png' : image}
          alt="Tag avatar"
          size={20}
          shape={pill ? 'circle' : 'square'}
        />
      )}
      <span className="zr-tag-content">
        {startIcon}
        {selectable || onSelectedChange ? (
          <button
            type="button"
            className="zr-tag-label"
            aria-pressed={active}
            onClick={toggleSelection}
          >
            {children}
          </button>
        ) : (
          <span className="zr-tag-label">{children}</span>
        )}
        {endIcon}
      </span>
      {removable && (
        <CloseButton
          size={20}
          fill={false}
          aria-label="Remove tag"
          onClick={onRemove}
        />
      )}
    </span>
  );
}
