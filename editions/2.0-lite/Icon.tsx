/** @jsxImportSource react */
import type { CSSProperties } from 'react';
import './Icon.css';
import { embeddedSvg } from './EmbeddedSvg';
import { LucideIconBase } from './LucideIconBase';

const artworkIcons = {
  Google: '/assets/zerone/playground/google.svg',
  Apple: '/assets/zerone/playground/apple.svg',
  Github: '/assets/zerone/playground/github.svg',
} as const;

const standardIcons = {
  info: 'Info',
  success: 'CircleCheck',
  warning: 'CircleAlert',
  error: 'TriangleAlert',
  uploadSuccess: 'CircleCheck',
  uploadError: 'TriangleAlert',
  separatorSlash: 'Slash',
  separator: 'Slash',
  separatorDot: 'Dot',
  avatarFallback: 'User',
  paperclip: 'Paperclip',
  tableCircle: 'Circle',
  tableMenu: 'EllipsisVertical',
  tableTrash: 'Trash',
  sidebarExpand: 'PanelLeftOpen',
  sidebarCollapse: 'PanelLeftClose',
  reset: 'RotateCcw',
  eye: 'Eye',
  eyeSlash: 'EyeOff',
  home: 'House',
  setting: 'Settings',
  game: 'Gamepad2',
  notification: 'Bell',
  plus: 'Plus',
  paginationPrevious: 'ChevronLeft',
  paginationNext: 'ChevronRight',
  pagePrevious: 'ChevronLeft',
  pageNext: 'ChevronRight',
  progressCheck: 'Check',
  uploadRetry: 'RotateCcw',
  uploadCancel: 'X',
  modalClose: 'X',
  labelInfo: 'Info',
  stepperMinus: 'Minus',
  stepperPlus: 'Plus',
  inlineUser: 'Circle',
  dateRangeArrow: 'ArrowRight',
  dropdownCaret: 'ChevronDown',
  dateCalendar: 'Calendar',
  drawerClose: 'X',
  userCircle: 'CircleUserRound',
  userCircleSmall: 'Circle',
  caretLeft: 'ChevronLeft',
  caretRight: 'ChevronRight',
  caretDown: 'ChevronDown',
  comboCaret: 'ChevronDown',
  close: 'X',
  closeSmall: 'X',
  circle: 'Circle',
  search: 'Search',
  upload: 'Upload',
  download: 'Download',
  chevronUp: 'ChevronUp',
  menu: 'Menu',
  arrowLeft: 'ArrowLeft',
  arrowRight: 'ArrowRight',
  separatorArrow: 'ChevronRight',
} as const;

const statusIconColors: Readonly<Record<string, string>> = {
  info: 'var(--icon-status-info-primary)',
  success: 'var(--icon-status-success-primary)',
  warning: 'var(--icon-status-warning-primary)',
  error: 'var(--icon-status-error-primary)',
  uploadSuccess: 'var(--icon-status-success-primary)',
  uploadError: 'var(--icon-status-error-primary)',
};

export interface IconProps {
  name: keyof typeof standardIcons | keyof typeof artworkIcons;
  /** Use the notification icon palette for inverse surfaces. */
  inverse?: boolean;
  size?: number;
  style?: CSSProperties;
}

// Local interface icons and brand logos render inline on first paint.
export function Icon({ name, size = 24, inverse = false, style }: IconProps) {
  if (Object.hasOwn(standardIcons, name)) {
    const color = statusIconColors[name];
    const onInverse = inverse && ['info', 'success', 'warning', 'error'].includes(name);
    return (
      <LucideIconBase
        name={standardIcons[name as keyof typeof standardIcons]}
        size={size}
        style={color && !onInverse ? { color, ...style } : style}
        className={onInverse ? 'zr-status-icon zr-status-icon-inverse' : color ? 'zr-status-icon' : undefined}
        iconAlias={name}
      />
    );
  }
  const asset = embeddedSvg(artworkIcons[name as keyof typeof artworkIcons]);
  const svg = decodeURIComponent(asset.slice(asset.indexOf(',') + 1));
  const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1] || '0 0 24 24';
  const body = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-z-icon={name}
      viewBox={viewBox}
      width={size}
      height={size}
      fill={['Apple', 'Github'].includes(name) ? 'currentColor' : 'none'}
      style={{ display: 'block', flexShrink: 0, ...style }}
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}
