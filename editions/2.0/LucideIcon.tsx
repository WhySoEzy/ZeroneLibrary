/** @jsxImportSource react */
import type { CSSProperties } from 'react';
import { LucideIconBase } from './LucideIconBase';
import { lucideSvg } from './LucideIconData';

export interface LucideIconProps {
  name: string;
  size?: number;
  style?: CSSProperties;
  /** Retains the lighter stroke used by the App Navbar examples. */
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
  home: 'House',
  setting: 'Settings',
  question: 'CircleHelp',
  'trash-2': 'Trash',
  Trash2: 'Trash',
};

export function lucideName(name: string): string {
  const value = name.replace(/^(?:Icon\/|lucide:|ph:)/, '');
  const legacy = value.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  if (Object.hasOwn(lucideSvg, value)) return value;
  if (Object.hasOwn(formerNames, legacy)) return formerNames[legacy];
  return value
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

export function LucideIcon({ name, size = 20, style, originalGeometry }: LucideIconProps) {
  const canonical = lucideName(name);
  const glyph = Object.hasOwn(lucideSvg, canonical) ? lucideSvg[canonical] : lucideSvg.Circle;
  return (
    <LucideIconBase
      name={canonical}
      size={size}
      style={style}
      glyph={glyph}
      strokeWidth={originalGeometry ? 1.5 : 2}
    />
  );
}
