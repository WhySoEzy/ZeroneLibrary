/** @jsxImportSource react */
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { Badge } from './Badge';
import './Avatar.css';

const characters = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function avatarInitial(value: string) {
  return characters.segment(value.trim()).containing(0)?.segment ?? 'A';
}

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  src?: string;
  alt: string;
  initials?: string;
  icon?: ReactNode;
  size?: 20 | 24 | 32 | 40 | 44 | 52 | 64;
  shape?: 'circle' | 'square';
  online?: boolean;
}

export function Avatar({
  src,
  alt,
  initials = 'A',
  icon,
  size = 40,
  shape = 'circle',
  online = false,
  className = '',
  style,
  ...props
}: AvatarProps) {
  return (
    <span
      {...props}
      role="img"
      aria-label={online ? `${alt}, online` : alt}
      className={`zr-avatar ${className}`}
      data-shape={shape}
      data-size={size}
      data-content={src ? 'photo' : icon ? 'icon' : 'text'}
      style={{ '--avatar-size': `${size / 16}rem`, ...style } as CSSProperties}
    >
      {src ? (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
        />
      ) : (
        <span aria-hidden="true">{icon ?? ('data-truncated' in props ? initials : avatarInitial(initials))}</span>
      )}
      {online && (
        <Badge
          variant="dot"
          tone="positive"
          className="zr-avatar-status"
          aria-hidden="true"
        />
      )}
    </span>
  );
}

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  people: Omit<AvatarProps, 'size'>[];
  max?: number;
  /** Overrides the number of people shown in the overflow avatar. */
  overflowCount?: number;
  size?: AvatarProps['size'];
  stacked?: boolean;
}

export function AvatarGroup({
  people,
  max = 5,
  overflowCount,
  size = 40,
  stacked = true,
  className = '',
  ...props
}: AvatarGroupProps) {
  const limit = Math.max(1, max);
  const extra = overflowCount ?? Math.max(0, people.length - limit);
  return (
    <div
      {...props}
      role="group"
      aria-label="People"
      data-stacked={stacked}
      className={`zr-avatar-group ${className}`}
    >
      {people.slice(0, limit).map((person, index) => (
        <Avatar
          key={index}
          {...person}
          size={size}
        />
      ))}
      {extra > 0 && (
        <Avatar
          alt={`${extra} more people`}
          initials={`${extra}+`}
          data-truncated=""
          size={size}
        />
      )}
    </div>
  );
}
