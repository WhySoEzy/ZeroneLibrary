/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { useState, type HTMLAttributes } from 'react';
import { embeddedSvg } from './EmbeddedSvg';
import { SegmentedControls } from './SegmentedControls';
import './ThemeSwitcher.css';

export type ThemeMode = 'light' | 'dark';

export interface ThemeSwitcherProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'> {
  /** Show icons without visible text. */
  compact?: boolean;
  /** Invert the track and selected item surface colors. */
  inverse?: boolean;
  value?: ThemeMode;
  defaultValue?: ThemeMode;
  disabled?: boolean;
  /** Connect this callback to the app's theme setting. */
  onValueChange?: (mode: ThemeMode) => void;
}

const icons = {
  light: {
    light: embeddedSvg('/assets/zerone/switchers/sun-light.svg'),
    dark: embeddedSvg('/assets/zerone/switchers/moon-light.svg'),
  },
  dark: {
    light: embeddedSvg('/assets/zerone/switchers/sun-dark.svg'),
    dark: embeddedSvg('/assets/zerone/switchers/moon-dark.svg'),
  },
};

const modes: ThemeMode[] = ['light', 'dark'];

export function ThemeSwitcher({
  compact = false,
  inverse = false,
  value,
  defaultValue = 'light',
  disabled,
  onValueChange,
  className = '',
  ...props
}: ThemeSwitcherProps) {
  const labels = useZeroneLabels();
  const [internalMode, setInternalMode] = useState(defaultValue);
  const mode = value ?? internalMode;
  const items = modes.map(option => {
    const label = labels[option];

    return {
      value: option,
      label: (
        <>
          <span className="zr-theme-switcher-icon">
            <span
              role={compact ? 'img' : undefined}
              aria-label={compact ? label : undefined}
              aria-hidden={!compact}
              style={{ maskImage: `url("${icons[mode][option]}")` }}
            />
          </span>
          {!compact && <span>{label}</span>}
        </>
      ),
    };
  });

  return (
    <SegmentedControls
      aria-label={labels.colorTheme}
      {...props}
      className={`zr-theme-mode-switcher ${className}`}
      data-compact={compact || undefined}
      data-inverse={inverse || undefined}
      data-switcher-mode={mode}
      shape="pill"
      items={items}
      value={mode}
      disabled={disabled}
      onValueChange={next => {
        const nextMode = next === 'dark' ? 'dark' : 'light';
        setInternalMode(nextMode);
        onValueChange?.(nextMode);
      }}
    />
  );
}
