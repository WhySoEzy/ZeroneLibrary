/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { useState, type HTMLAttributes, type ReactNode } from 'react';
import { SelectionControls } from './SelectionControls';
import './Table.css';
export { TableCell } from './TableCell';
export interface TableColumn {
  key: string;
  title: ReactNode;
  align?: 'left' | 'center' | 'right';
  width?: number | string;
  sortable?: boolean;
}
export interface TableRow {
  id: string;
  cells: Record<string, ReactNode>;
}
export interface TableProps extends HTMLAttributes<HTMLDivElement> {
  /** Minimum readable width of the inner table; overflow stays inside the wrapper. */
  minTableWidth?: number | string;
  columns: TableColumn[];
  rows: TableRow[];
  selectable?: boolean;
  selected?: string[];
  defaultSelected?: string[];
  onSelectionChange?: (ids: string[]) => void;
  caption?: string;
  showHeader?: boolean;
}
export function Table({
  minTableWidth,
  columns,
  rows,
  selectable = true,
  selected,
  defaultSelected = [],
  onSelectionChange,
  caption,
  showHeader = true,
  className = '',
  ...props
}: TableProps) {
  const labels = useZeroneLabels();
  const [internal, setInternal] = useState(defaultSelected),
    [sort, setSort] = useState<{ key: string; desc: boolean }>(),
    active = selected ?? internal;
  const change = (next: string[]) => {
    setInternal(next);
    onSelectionChange?.(next);
  };
  const sorted = sort
    ? [...rows].sort(
        (a, b) =>
          String(a.cells[sort.key]).localeCompare(String(b.cells[sort.key]), undefined, {
            numeric: true,
          }) * (sort.desc ? -1 : 1),
      )
    : rows;
  return (
    <div
      {...props}
      className={`zr-table ${className}`}
      data-tu-table=""
    >
      <table style={{ minWidth: minTableWidth }}>
        <caption>{caption ?? labels.dataTable}</caption>
        <colgroup>
          {selectable && <col style={{ width: 64 }} />}
          {columns.map((column) => (
            <col
              key={column.key}
              style={{ width: column.width }}
            />
          ))}
        </colgroup>
        {showHeader && (
          <thead>
            <tr>
              {selectable && (
                <th className="zr-table-check">
                  <SelectionControls
                    type="checkbox"
                    aria-label={labels.selectAllRows}
                    checked={rows.length > 0 && active.length === rows.length}
                    onCheckedChange={(checked) => change(checked ? rows.map((r) => r.id) : [])}
                  />
                </th>
              )}
              {columns.map((c) => (
                <th
                  key={c.key}
                  style={{ textAlign: c.align || 'left' }}
                  aria-sort={
                    sort?.key === c.key ? (sort.desc ? 'descending' : 'ascending') : undefined
                  }
                >
                  {c.sortable ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSort({ key: c.key, desc: sort?.key === c.key && !sort.desc })
                      }
                    >
                      {c.title}
                    </button>
                  ) : (
                    c.title
                  )}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {sorted.map((row) => (
            <tr
              key={row.id}
              data-row-id={row.id}
              data-selected={active.includes(row.id) || undefined}
            >
              {selectable && (
                <td className="zr-table-check">
                  <SelectionControls
                    type="checkbox"
                    aria-label={labels.selectRow(row.id)}
                    checked={active.includes(row.id)}
                    onCheckedChange={(checked) =>
                      change(checked ? [...active, row.id] : active.filter((id) => id !== row.id))
                    }
                  />
                </td>
              )}
              {columns.map((c) => (
                <td
                  key={c.key}
                  style={{ textAlign: c.align || 'left' }}
                >
                  {row.cells[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
