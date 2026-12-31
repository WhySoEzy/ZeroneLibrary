/** @jsxImportSource react */
import { SkeletonLoading } from './SkeletonLoading';

export function SkeletonContent({
  groups = 6,
  lastLineWidth = '48%',
  className = 'zr-drawer-skeleton',
}: {
  groups?: number;
  lastLineWidth?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      {Array.from({ length: groups }, (_, index) => (
        <SkeletonLoading
          key={index}
          variant="paragraph"
          lines={3}
          width="100%"
          lastLineWidth={lastLineWidth}
        />
      ))}
    </div>
  );
}
