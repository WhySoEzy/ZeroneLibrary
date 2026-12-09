/** @jsxImportSource react */
import type { HTMLAttributes } from 'react';
import './Loading.css';
export interface LoadingProps extends HTMLAttributes<HTMLDivElement> {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  label?: string;
  showLabel?: boolean;
}
const spinners = {xs:['asset-006',16],sm:['asset-007',24],md:['asset-008',32],lg:['asset-002',40],xl:['loading-xl',52],xxl:['asset-001',64]} as const;
export function Loading({size='xs',label='Loading ...',showLabel=true,className='',...props}:LoadingProps) {
  const [asset,pixels]=spinners[size];
  return <div {...props} className={`loading ${className}`} data-size={size} role="status" aria-label={label} aria-live="polite">
    <img src={`/assets/zerone/components-lm/${asset}.svg`} width={pixels} height={pixels} alt="" aria-hidden="true"/>
    {showLabel&&<span>{label}</span>}
  </div>;
}
