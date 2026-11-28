/** @jsxImportSource react */
import type { CSSProperties } from 'react';
import { lucideSvg } from './LucideIconData';
import { lucideNavbarSvg } from './LucideNavbarData';

export interface LucideIconProps {
  name: string;
  size?: number;
  style?: CSSProperties;
  originalGeometry?: boolean;
}

const formerNames: Record<string, string> = {
  'arrow-counter-clockwise': 'RotateCcw',
  'bell-simple': 'Bell',
  'bookmark-simple': 'Bookmark',
  'calendar-blank': 'Calendar',
  'caret-down': 'ChevronDown',
  'caret-left': 'ChevronLeft',
  'caret-right': 'ChevronRight',
  'caret-up': 'ChevronUp',
  'chart-bar': 'ChartColumn',
  'chart-donut': 'ChartPie',
  'chat-circle': 'MessageCircle',
  'dots-three-vertical': 'EllipsisVertical',
  'funnel-simple': 'Funnel',
  'download-simple': 'Download',
  'eye-slash': 'EyeOff',
  'game-controller': 'Gamepad2',
  'gear-six': 'Settings',
  'lock-simple': 'Lock',
  'magnifying-glass': 'Search',
  'note-pencil': 'SquarePen',
  'sidebar-collapse': 'PanelLeftClose',
  'sidebar-expand': 'PanelLeftOpen',
  'upload-simple': 'Upload',
  'user-circle': 'CircleUserRound',
  'currency-circle-dollar': 'CircleDollarSign',
  'yin-yang': 'YinYang',
  airplane: 'Plane',
  envelope: 'Mail',
  faders: 'SlidersVertical',
  gear: 'Settings',
  question: 'CircleHelp',
  'trash-2': 'Trash',
  Trash2: 'Trash',
};

export function lucideName(name: string): string {
  const value = name.replace(/^(?:Icon\/|lucide:|ph:)/, '');
  const legacy = value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  if (Object.hasOwn(lucideSvg, value)) return value;
  if (Object.hasOwn(formerNames, legacy)) return formerNames[legacy];
  return value.split('-').map(part => part.charAt(0).toUpperCase() + part.slice(1)).join('');
}

export function LucideIcon({ name, size = 20, style, originalGeometry }: LucideIconProps) {
  const canonical = lucideName(name);
  if (originalGeometry && Object.hasOwn(lucideNavbarSvg, canonical)) {
    return <svg aria-hidden="true" focusable="false" data-lucide-name={canonical}
      viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"
      style={{ display: 'block', flexShrink: 0, ...style }} dangerouslySetInnerHTML={{ __html: lucideNavbarSvg[canonical] }} />;
  }
  const glyph = Object.hasOwn(lucideSvg, canonical) ? lucideSvg[canonical] : lucideSvg.Circle;
  return <svg aria-hidden="true" focusable="false" data-lucide-name={canonical}
    viewBox="0 0 24 24" width={size} height={size} fill="currentColor"
    style={{ display: 'block', flexShrink: 0, ...style }} dangerouslySetInnerHTML={{ __html: glyph }} />;
}
