/** @jsxImportSource react */
import { embeddedSvg } from './EmbeddedSvg';
export const countryFlags = [
  { value: 'vn', label: 'Vietnam', src: '/assets/zerone/flags/vn.svg' },
  { value: 'us', label: 'United States', src: '/assets/zerone/flags/us.svg' },
  { value: 'gb', label: 'United Kingdom', src: '/assets/zerone/flags/gb.svg' },
  { value: 'jp', label: 'Japan', src: '/assets/zerone/flags/jp.svg' },
  { value: 'kr', label: 'South Korea', src: '/assets/zerone/flags/kr.svg' },
] as const;
export function CountryFlag({ country = 'vn' }: { country?: string }) {
  const flag = countryFlags.find((flag) => flag.value === country) || countryFlags[0];
  return (
    <img
      data-combo-flag
      src={embeddedSvg(flag.src)}
      alt={flag.label}
      width={24}
      height={16}
      style={{ display: 'block', flexShrink: 0, objectFit: 'cover', borderRadius: 2 }}
    />
  );
}
