/** @jsxImportSource react */
import type { CSSProperties } from "react";
import * as Lucide from "lucide-react";
import { ZeroneIcon } from "./LucideIconBase";
import { missingIcon } from "./LucideFallback";

export interface LucideIconProps {
  name: string;
  size?: number;
  style?: CSSProperties;
  /** Kept for existing callers. All Lucide outlines use the same stroke width. */
  originalGeometry?: boolean;
}

const formerNames: Record<string, string> = {
  "arrow-counter-clockwise": "RotateCcw",
  "bell-simple": "Bell",
  "bookmark-simple": "Bookmark",
  "calendar-blank": "Calendar",
  "caret-down": "ChevronDown",
  "caret-left": "ChevronLeft",
  "caret-right": "ChevronRight",
  "caret-up": "ChevronUp",
  "chart-bar": "ChartColumn",
  "chart-donut": "ChartPie",
  "chat-circle": "MessageCircle",
  "dots-three-vertical": "EllipsisVertical",
  "funnel-simple": "Funnel",
  "download-simple": "Download",
  "eye-slash": "EyeOff",
  "game-controller": "Gamepad2",
  "gear-six": "Settings",
  "lock-simple": "Lock",
  "magnifying-glass": "Search",
  "note-pencil": "SquarePen",
  "sidebar-collapse": "PanelLeftClose",
  "sidebar-expand": "PanelLeftOpen",
  "upload-simple": "Upload",
  "user-circle": "CircleUserRound",
  "currency-circle-dollar": "CircleDollarSign",
  "yin-yang": "YinYang",
  airplane: "Plane",
  envelope: "Mail",
  faders: "SlidersVertical",
  gear: "Settings",
  home: "House",
  setting: "Settings",
  question: "CircleHelp",
  "trash-2": "Trash",
  Trash2: "Trash",
  "arrow-down-one-zero": "ArrowDown10",
  "arrow-down-zero-one": "ArrowDown01",
  "arrow-up-one-zero": "ArrowUp10",
  "arrow-up-zero-one": "ArrowUp01",
};

export function lucideName(name: string): string {
  const value = name.replace(/^(?:Icon\/|lucide:|ph:)/, "");
  const legacy = value.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  if (lookupIcon(value)) return value;
  if (Object.hasOwn(formerNames, legacy)) return formerNames[legacy];
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

// Compatibility for existing name-based callers. New code should import
// icons individually from lucide-react and render them with ZeroneIcon.
function lookupIcon(name: string): Lucide.LucideIcon | undefined {
  const candidate = (Lucide as Record<string, unknown>)[name];
  return candidate &&
    typeof candidate === "object" &&
    "render" in candidate &&
    typeof candidate.render === "function"
    ? (candidate as unknown as Lucide.LucideIcon)
    : undefined;
}

export function LucideIcon({ name, size = 20, style }: LucideIconProps) {
  const canonical = lucideName(name);
  return (
    <ZeroneIcon
      icon={lookupIcon(canonical) ?? missingIcon(canonical)}
      name={canonical}
      size={size}
      style={style}
    />
  );
}
