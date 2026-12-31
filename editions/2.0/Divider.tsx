/** @jsxImportSource react */
import type { CSSProperties, HTMLAttributes } from "react";
import { ChevronRight } from "lucide-react";
import { ZeroneIcon } from "./LucideIconBase";
import "./Divider.css";

export interface DividerProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
  weight?: "thin" | "thick";
  length?: number | string;
  symbol?: "arrow" | "slash" | "dot";
}

export function Divider({
  orientation = "horizontal",
  weight = "thick",
  length = 240,
  symbol,
  className = "",
  style,
  ...props
}: DividerProps) {
  if (symbol)
    return (
      <span className="zr-separator" aria-hidden="true">
        {symbol === "arrow" ? (
          <ZeroneIcon icon={ChevronRight} name="ChevronRight" size={16} />
        ) : symbol === "slash" ? (
          "/"
        ) : (
          "•"
        )}
      </span>
    );
  return (
    <div
      {...props}
      role="separator"
      aria-orientation={orientation}
      data-orientation={orientation}
      data-weight={weight}
      className={`zr-divider ${className}`}
      style={
        {
          "--divider-length":
            typeof length === "number" ? `${length / 16}rem` : length,
          ...style,
        } as CSSProperties
      }
    />
  );
}
