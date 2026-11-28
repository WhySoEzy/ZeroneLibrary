/** @jsxImportSource react */
import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import { closeButtonAssets, lucideCloseGlyph } from './CloseButtonAssets';
import './CloseButton.css';

export interface CloseButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: keyof typeof closeButtonAssets;
  fill?: boolean;
  glyph?: 'x';
  decorative?: boolean;
}

export function CloseButton({
  size = 32, fill = true, glyph, decorative = false, className = '',
  type = 'button', 'aria-label': label = 'Close', ...props
}: CloseButtonProps) {
  const assets = closeButtonAssets[size];
  const hasFilledArtwork = fill && 'filled' in assets;
  const cssFill = fill && 'glyph' in assets;
  const useLucideGlyph = !fill && glyph === 'x';
  const attributes = {
    className: `z-close-md ${className}`,
    'data-close-size': size,
    'data-close-fill': fill,
    'data-close-surface': cssFill || undefined,
    'data-close-glyph': useLucideGlyph ? glyph : undefined,
  };
  const artwork = hasFilledArtwork ? <>
    <img className="z-close-md-default" src={assets.filled} alt="" aria-hidden="true" />
    <img className="z-close-md-hover" src={assets.hover} alt="" aria-hidden="true" />
  </> : <span
    className="z-close-md-glyph"
    data-z-icon="close"
    aria-hidden="true"
    style={{ '--close-glyph': `url("${useLucideGlyph ? lucideCloseGlyph : cssFill ? assets.glyph : assets.plain}")` } as CSSProperties}
  />;
  if (decorative) return <span {...attributes} aria-hidden="true">{artwork}</span>;
  return <button {...props} {...attributes} type={type} aria-label={label}>{artwork}</button>;
}
