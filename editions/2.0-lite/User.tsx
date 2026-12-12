/** @jsxImportSource react */
import type { HTMLAttributes, ReactNode } from 'react';
import { Avatar, type AvatarProps } from './Avatar';
import { Icon } from './Icon';
import './User.css';
export interface UserProps extends HTMLAttributes<HTMLDivElement> {
  name?: string;
  description?: string;
  descriptionHref?: string;
  avatarSrc?: string;
  avatarProps?: Omit<AvatarProps, 'alt'>;
  icon?: ReactNode;
  menu?: ReactNode;
}
export function User({
  name = 'User name',
  description,
  descriptionHref,
  avatarSrc,
  avatarProps,
  icon,
  menu,
  className = '',
  ...props
}: UserProps) {
  return (
    <div
      {...props}
      className={`user ${className}`}
    >
      <Avatar
        src={avatarSrc}
        size={40}
        {...avatarProps}
        alt={name}
      />
      <span className="user-content">
        <span className="user-name">{name}</span>
        {description &&
          (descriptionHref ? (
            <a
              href={descriptionHref}
              target="_blank"
              rel="noopener noreferrer"
              className="user-description"
            >
              {description}
            </a>
          ) : (
            <span className="user-description">{description}</span>
          ))}
      </span>
      {menu ? (
        <details className="user-menu">
          <summary aria-label="User options">
            {icon ?? (
              <Icon
                name="dropdownCaret"
                size={20}
              />
            )}
          </summary>
          <div>{menu}</div>
        </details>
      ) : (
        icon
      )}
    </div>
  );
}
