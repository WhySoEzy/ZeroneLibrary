/** @jsxImportSource react */
import type { HTMLAttributes, ReactNode } from 'react';
import { ActionButton } from './ActionButton';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { SelectionControls } from './SelectionControls';
import { SkeletonLoading } from './SkeletonLoading';
import { Tag } from './Tag';
import { TextInput } from './TextInput';
import './TableCell.css';

export interface TableCellProps extends HTMLAttributes<HTMLDivElement> {
  kind?: 'header' | 'content' | 'support';
  type?: string;
  text?: string;
  description?: string;
  showText?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  imageSrc?: string;
}
/** A standalone table cell; the parent table owns row borders and backgrounds. */
export function TableCell({
  kind = 'content',
  type = 'text',
  text,
  description = 'Description',
  showText = true,
  startIcon,
  endIcon,
  imageSrc = '/assets/zerone/components-tu/asset-097.png',
  className = '',
  ...props
}: TableCellProps) {
  const label = text ?? (kind === 'header' ? 'Title' : 'Text');
  let content: ReactNode;
  if (type === 'empty') content = null;
  else if (kind === 'support') {
    if (type === 'action' || type === 'combo-actions')
      content = (
        <div className="table-cell-actions">
          <ActionButton>{text ?? 'Action'}</ActionButton>
          {type === 'combo-actions' && <ActionButton>{text ?? 'Action'}</ActionButton>}
        </div>
      );
    else if (type === 'delete')
      content = (
        <ActionButton
          tone="destructive"
          iconOnly
          aria-label="Delete"
          className="table-cell-delete"
        >
          <Icon
            name="tableTrash"
            size={24}
          />
        </ActionButton>
      );
    else if (type === 'status-tag')
      content = <Tag tone={text === 'Inactive' ? 'normal' : 'positive'}>{text ?? 'Active'}</Tag>;
    else if (type === 'checkbox')
      content = (
        <SelectionControls
          type="checkbox"
          aria-label="Select cell"
        />
      );
    else if (type === 'text-input')
      content = (
        <TextInput
          label=""
          aria-label="Cell text"
          placeholder=""
        />
      );
    else if (type === 'menu')
      content = (
        <ActionButton
          iconOnly
          aria-label="More actions"
          className="table-cell-menu"
        >
          <Icon
            name="tableMenu"
            size={24}
          />
        </ActionButton>
      );
    else if (type === 'skeleton')
      content = (
        <SkeletonLoading
          width="100%"
          height={16}
        />
      );
  } else if (kind === 'header')
    content = (
      <>
        {type === 'checkbox' && (
          <SelectionControls
            type="checkbox"
            aria-label="Select column"
          />
        )}
        {type === 'icon' && startIcon}
        {showText && <span>{label}</span>}
        {type === 'icon' &&
          (endIcon === undefined ? (
            <Icon
              name="caretDown"
              size={20}
            />
          ) : (
            endIcon
          ))}
      </>
    );
  else
    content = (
      <>
        {type.startsWith('image') && (
          <Avatar
            alt="Cell image"
            src={imageSrc}
            size={32}
          />
        )}
        {type === 'icon' && startIcon}
        {showText && (
          <span className="table-cell-text">
            <span>{label}</span>
            {type.includes('description') && <small>{description}</small>}
          </span>
        )}
        {type === 'icon' &&
          (endIcon === undefined ? (
            <Icon
              name="tableCircle"
              size={16}
            />
          ) : (
            endIcon
          ))}
      </>
    );
  return (
    <div
      {...props}
      className={`table-cell ${className}`}
      data-kind={kind}
      data-type={type}
    >
      {content}
    </div>
  );
}
