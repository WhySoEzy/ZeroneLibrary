/** @jsxImportSource react */
import { useState, type HTMLAttributes } from 'react';
import { Button } from './Button';
import { Indicator } from './Indicator';
import { Icon } from './Icon';
import './PageControls.css';
export interface PageControlsProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  count?: number;
  value?: number;
  defaultValue?: number;
  showIndicator?: boolean;
  loop?: boolean;
  onValueChange?: (index: number) => void;
}
export function PageControls({
  count = 3,
  value,
  defaultValue = 0,
  showIndicator = true,
  loop = true,
  onValueChange,
  className = '',
  ...props
}: PageControlsProps) {
  const [internal, setInternal] = useState(defaultValue),
    total = Math.max(1, count),
    selected = Math.max(0, Math.min(total - 1, value ?? internal));
  const change = (next: number) => {
    const index = loop ? (next + total) % total : Math.max(0, Math.min(total - 1, next));
    setInternal(index);
    onValueChange?.(index);
  };
  return (
    <div
      {...props}
      className={`zr-page-controls ${className}`}
      role="group"
      aria-label="Carousel controls"
      data-p-page-controls=""
      data-compact={!showIndicator || undefined}
      data-p-count={total}
      data-p-current={selected}
    >
      <Button
        variant="outline"
        tone="neutral"
        size="medium"
        className="zr-page-controls-button"
        aria-label="Previous image"
        data-p-carousel-direction="-1"
        disabled={!loop && selected === 0}
        onClick={() => change(selected - 1)}
      >
        <Icon
          name="pagePrevious"
          size={24}
        />
      </Button>
      {showIndicator && (
        <Indicator
          count={total}
          value={selected}
          onValueChange={change}
        />
      )}
      <Button
        variant="outline"
        tone="neutral"
        size="medium"
        className="zr-page-controls-button"
        aria-label="Next image"
        data-p-carousel-direction="1"
        disabled={!loop && selected === total - 1}
        onClick={() => change(selected + 1)}
      >
        <Icon
          name="pageNext"
          size={24}
        />
      </Button>
    </div>
  );
}
