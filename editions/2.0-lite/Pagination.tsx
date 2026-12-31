/** @jsxImportSource react */
import { useState, type HTMLAttributes, type ButtonHTMLAttributes } from 'react';
import { Icon } from './Icon';
import { Dropdown } from './Dropdown';
import './Pagination.css';
export function PaginationItem({
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      type="button"
      className={`zr-pagination-item ${className}`}
    />
  );
}

export interface PaginationProps
  extends Omit<HTMLAttributes<HTMLElement>, 'onChange' | 'defaultValue'> {
  pageCount?: number;
  value?: number;
  defaultValue?: number;
  compact?: boolean;
  responsive?: boolean;
  extended?: boolean;
  pageSize?: number;
  totalCount?: number;
  onValueChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}
export function paginationItems(count: number, page: number): (number | 'ellipsis')[] {
  const total = Math.max(1, Math.floor(count));
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  const keep = new Set([
    1,
    total,
    ...(page <= 3
      ? [1, 2, 3]
      : page >= total - 2
        ? [total - 2, total - 1, total]
        : [page - 1, page, page + 1]),
  ]);
  const result: (number | 'ellipsis')[] = [];
  let last = 0;
  for (const value of [...keep].filter((v) => v >= 1 && v <= total).sort((a, b) => a - b)) {
    if (last && value - last > 1) result.push('ellipsis');
    result.push(value);
    last = value;
  }
  return result;
}
export function Pagination({
  pageCount = 5,
  value,
  defaultValue = 1,
  compact = false,
  responsive = false,
  extended = false,
  pageSize = 10,
  totalCount,
  onValueChange,
  onPageSizeChange,
  className = '',
  ...props
}: PaginationProps) {
  const [internal, setInternal] = useState(defaultValue),
    [rows, setRows] = useState(pageSize);
  const count = Math.max(
      1,
      Math.min(
        compact ? 3 : Infinity,
        totalCount === undefined ? pageCount : Math.ceil(totalCount / rows),
      ),
    ),
    selected = Math.max(1, Math.min(count, value ?? internal));
  const change = (page: number) => {
    const next = Math.max(1, Math.min(count, page));
    setInternal(next);
    onValueChange?.(next);
  };
  return (
    <nav
      {...props}
      className={`zr-pagination ${className}`}
      aria-label="Pagination"
      data-p-pagination=""
      data-p-count={count}
      data-p-current={selected}
      data-p-size={rows}
      data-p-total={totalCount ?? count * rows}
      data-compact={compact || undefined}
      data-responsive={responsive || undefined}
      data-extended={extended || undefined}
    >
      {extended && (
        <span className="zr-pagination-summary">
          Showing{' '}
          <strong>
            {(selected - 1) * rows + 1}-{Math.min(selected * rows, totalCount ?? count * rows)}
          </strong>{' '}
          of <strong>{totalCount ?? count * rows}</strong>
        </span>
      )}
      <div className="zr-pagination-controls">
        <PaginationItem
          data-p-direction="-1"
          aria-label="Previous page"
          disabled={selected <= 1}
          onClick={() => change(selected - 1)}
        >
          <Icon
            name="paginationPrevious"
            size={16}
          />
        </PaginationItem>
        {responsive ? (
          <span
            className="zr-pagination-counter"
            aria-live="polite"
          >
            {selected}/{count}
          </span>
        ) : (
          <div className="zr-pagination-items">
            {paginationItems(count, selected).map((page, i) =>
              page === 'ellipsis' ? (
                <span
                  key={'gap' + i}
                  className="zr-pagination-gap"
                  aria-hidden="true"
                >
                  ...
                </span>
              ) : (
                <PaginationItem
                  key={page}
                  data-p-page={page}
                  aria-label={`Page ${page}`}
                  aria-current={selected === page ? 'page' : undefined}
                  onClick={() => change(page)}
                >
                  {page}
                </PaginationItem>
              ),
            )}
          </div>
        )}
        <PaginationItem
          data-p-direction="1"
          aria-label="Next page"
          disabled={selected >= count}
          onClick={() => change(selected + 1)}
        >
          <Icon
            name="paginationNext"
            size={16}
          />
        </PaginationItem>
      </div>
      {extended && (
        <div className="zr-pagination-size">
          <Dropdown
            portal
            label="Rows per page"
            size="small"
            value={String(rows)}
            options={[10, 20, 50].map((n) => ({ value: String(n), label: String(n) }))}
            onValueChange={(value) => {
              const size = Number(value);
              setRows(size);
              setInternal(1);
              onPageSizeChange?.(size);
              onValueChange?.(1);
            }}
          />
          <span>Rows per page</span>
        </div>
      )}
    </nav>
  );
}
