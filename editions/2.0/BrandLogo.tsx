/** @jsxImportSource react */
import type { ImgHTMLAttributes } from 'react';
import { embeddedSvg } from './EmbeddedSvg';
import './BrandLogo.css';

const defaultLogo = embeddedSvg('/assets/zerone/brand/default-logo.svg');

export interface BrandLogoProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'width' | 'height'> {
  /** Square logo size in CSS pixels. */
  size?: number;
}

export function BrandLogo({ src, size = 40, alt = '', className, ...props }: BrandLogoProps) {
  return (
    <img
      {...props}
      className={className ? 'zr-brand-logo ' + className : 'zr-brand-logo'}
      src={src || defaultLogo}
      width={size}
      height={size}
      alt={alt}
    />
  );
}
