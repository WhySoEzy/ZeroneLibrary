/** @jsxImportSource react */
import type { CSSProperties } from "react";
import { missingIcon } from "./LucideFallback";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  CircleAlert,
  CircleCheck,
  Dot,
  Slash,
  TriangleAlert,
  CircleUserRound,
  Download,
  EllipsisVertical,
  Eye,
  EyeOff,
  Gamepad2,
  House,
  Info,
  Menu,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Trash,
  Upload,
  User,
  X,
  type LucideIcon as LucideComponent,
} from "lucide-react";

/** Render an individually imported Lucide icon with Zerone's outline style. */
export interface ZeroneIconProps {
  icon: LucideComponent;
  size?: number;
  style?: CSSProperties;
  name?: string;
  iconAlias?: string;
  className?: string;
}

export function ZeroneIcon({
  icon: Component,
  size = 20,
  style,
  name,
  iconAlias,
  className,
}: ZeroneIconProps) {
  return (
    <Component
      aria-hidden="true"
      focusable="false"
      className={className}
      data-lucide-name={name}
      data-z-icon={iconAlias}
      size={size}
      strokeWidth={1.5}
      color="currentColor"
      style={{ display: "block", flexShrink: 0, ...style }}
    />
  );
}

// Built-in component aliases resolve only this small set of static imports.
const defaultIcons = {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  CircleAlert,
  CircleCheck,
  Dot,
  Slash,
  TriangleAlert,
  CircleUserRound,
  Download,
  EllipsisVertical,
  Eye,
  EyeOff,
  Gamepad2,
  House,
  Info,
  Menu,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Trash,
  Upload,
  User,
  X,
} as const;

interface LucideIconBaseProps {
  name: string;
  size: number;
  style?: CSSProperties;
  iconAlias?: string;
  className?: string;
}

export function LucideIconBase({
  name,
  size,
  style,
  iconAlias,
  className,
}: LucideIconBaseProps) {
  const icon = Object.hasOwn(defaultIcons, name)
    ? defaultIcons[name as keyof typeof defaultIcons]
    : missingIcon(name, iconAlias);
  return (
    <ZeroneIcon
      icon={icon}
      className={className}
      name={name}
      size={size}
      style={style}
      iconAlias={iconAlias}
    />
  );
}
