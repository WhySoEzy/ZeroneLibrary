/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import { embeddedSvg } from './EmbeddedSvg';
import { SegmentedControls } from './SegmentedControls';
import './LanguageSwitcher.css';

export type Language = 'vi' | 'en';

export interface LanguageSwitcherProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'> {
  /** Display language codes or country flags. */
  variant?: 'text' | 'icon';
  value?: Language;
  defaultValue?: Language;
  disabled?: boolean;
  /** Use this callback to change the app locale. */
  onValueChange?: (language: Language) => void;
}

const vnFlag = embeddedSvg('/assets/zerone/flags/vn.svg');
const usFlag = embeddedSvg('/assets/zerone/flags/us.svg');

export function LanguageSwitcher({
  variant = 'text',
  value,
  defaultValue = 'vi',
  disabled,
  onValueChange,
  className = '',
  ...props
}: LanguageSwitcherProps) {
  const items = [
    {
      value: 'vi',
      label: variant === 'icon' ? (
        <span className="zr-language-switcher-flag">
          <img src={vnFlag} alt="Tiếng Việt" width={21.3333} height={16} />
        </span>
      ) : <abbr title="Tiếng Việt">VN</abbr>,
    },
    {
      value: 'en',
      label: variant === 'icon' ? (
        <span className="zr-language-switcher-flag">
          <img src={usFlag} alt="English" width={21.3333} height={16} />
        </span>
      ) : <abbr title="English">EN</abbr>,
    },
  ];

  return (
    <SegmentedControls
      aria-label="Language"
      {...props}
      className={`zr-language-switcher ${className}`}
      data-switcher-variant={variant}
      shape={variant === 'icon' ? 'pill' : 'rounded'}
      items={items}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      onValueChange={next => onValueChange?.(next === 'en' ? 'en' : 'vi')}
    />
  );
}
