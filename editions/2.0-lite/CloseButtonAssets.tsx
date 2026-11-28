import { embeddedSvg } from './EmbeddedSvg';

export const lucideCloseGlyph = embeddedSvg('/assets/lucide/x.svg');

export const closeButtonAssets = {
  20: {
    plain: embeddedSvg('/assets/close-button/20-plain.svg'),
    filled: embeddedSvg('/assets/close-button/20-filled.svg'),
    hover: embeddedSvg('/assets/close-button/20-hover.svg'),
  },
  24: {
    plain: embeddedSvg('/assets/close-button/24-plain.svg'),
    filled: embeddedSvg('/assets/close-button/24-filled.svg'),
    hover: embeddedSvg('/assets/close-button/24-hover.svg'),
  },
  28: {
    plain: embeddedSvg('/assets/close-button/28-plain.svg'),
    glyph: embeddedSvg('/assets/close-button/28-glyph.svg'),
  },
  32: {
    plain: embeddedSvg('/assets/close-button/32-plain.svg'),
    glyph: embeddedSvg('/assets/close-button/32-glyph.svg'),
  },
} as const;
