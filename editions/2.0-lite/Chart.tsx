/** @jsxImportSource react */
import { useState, type HTMLAttributes, type PointerEvent } from 'react';
import './Chart.css';

export interface ChartDatum {
  label: string;
  value: number;
  color?: string;
  valueLabel?: string;
}

export interface ChartProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'pie' | 'donut' | 'rounded-donut' | 'radial' | 'bar' | 'bar-item' | 'tooltip';
  data?: readonly ChartDatum[];
  /** Progress as a percentage for a radial chart. */
  value?: number;
  valueLabel?: string;
  valueDescription?: string;
  valuePosition?: 'inside' | 'outside';
  barType?: 'with-value' | 'no-value' | 'multiple';
  barState?: 'default' | 'hover';
  /** Upper bound for bar values. Defaults to 100. */
  max?: number;
  barLabel?: string;
  tooltipTitle?: string;
}

const fullTurn = Math.PI * 2;
const defaults: readonly ChartDatum[] = [
  { label: 'Series 1', value: 25 },
  { label: 'Series 2', value: 75 },
];
const barDefaults: readonly ChartDatum[] = [{ label: 'Label', value: 80 }];
const tooltipDefaults: readonly ChartDatum[] = [{ label: 'Label', value: 100 }];
const nonnegative = (value: number) => (Number.isFinite(value) ? Math.max(0, value) : 0);
const point = (angle: number, radius: number) =>
  [100 + radius * Math.cos(angle), 100 + radius * Math.sin(angle)].join(' ');

function sector(start: number, end: number, outer: number, inner: number, inset = 0) {
  // Offset the cut by a fixed distance at both radii so the two sides stay parallel.
  const outerOffset = Math.asin(inset / outer);
  const outerLarge = end - start - 2 * outerOffset > Math.PI ? 1 : 0;
  const edge =
    'M ' +
    point(start + outerOffset, outer) +
    ' A ' +
    outer +
    ' ' +
    outer +
    ' 0 ' +
    outerLarge +
    ' 1 ' +
    point(end - outerOffset, outer);
  if (!inner) return edge + ' L 100 100 Z';
  const innerOffset = Math.asin(inset / inner);
  const innerLarge = end - start - 2 * innerOffset > Math.PI ? 1 : 0;
  return (
    edge +
    ' L ' +
    point(end - innerOffset, inner) +
    ' A ' +
    inner +
    ' ' +
    inner +
    ' 0 ' +
    innerLarge +
    ' 0 ' +
    point(start + innerOffset, inner) +
    ' Z'
  );
}

function ChartTooltip({ data, title }: { data: readonly ChartDatum[]; title?: string }) {
  return (
    <div className="chart-tooltip">
      {title && <strong>{title}</strong>}
      {data.map(({ label, value, valueLabel, color }, index) => (
        <div
          className="chart-tooltip-row"
          key={index}
        >
          <span
            className="chart-swatch"
            data-series={index % 5}
            style={{ backgroundColor: color }}
          />
          <span>{label}</span>
          <strong>{valueLabel ?? value}</strong>
        </div>
      ))}
    </div>
  );
}

interface HoveredDatum {
  item: ChartDatum;
  x: number;
  y: number;
}

function positionTooltip(element: HTMLDivElement, x: number, y: number) {
  const edge = 8;
  const offset = 12;
  const { width, height } = element.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const left = x + offset + width <= clientWidth - edge ? x + offset : x - offset - width;
  const top = y + offset + height <= clientHeight - edge ? y + offset : y - offset - height;
  element.style.left = Math.max(edge, Math.min(left, clientWidth - width - edge)) + 'px';
  element.style.top = Math.max(edge, Math.min(top, clientHeight - height - edge)) + 'px';
}

export function Chart({
  variant = 'pie',
  data,
  value = 80,
  valueLabel,
  valueDescription,
  valuePosition = 'inside',
  barType = 'with-value',
  barState = 'default',
  max = 100,
  barLabel,
  tooltipTitle,
  className,
  'aria-label': accessibleLabel,
  ...props
}: ChartProps) {
  const [hovered, setHovered] = useState<HoveredDatum | null>(null);
  const series =
    data ??
    (variant === 'tooltip'
      ? tooltipDefaults
      : variant === 'bar' || variant === 'bar-item'
        ? barDefaults
        : defaults);
  const classNames = ['chart', className].filter(Boolean).join(' ');
  if (variant === 'tooltip') {
    return (
      <div
        {...props}
        className={classNames}
        data-variant={variant}
      >
        <ChartTooltip
          data={series}
          title={tooltipTitle}
        />
      </div>
    );
  }

  const upper = nonnegative(max) || 100;
  const percent = (n: number) => Math.min(100, (nonnegative(n) / upper) * 100);
  const radial = Math.min(100, nonnegative(value));
  const describe =
    accessibleLabel ??
    (variant === 'radial'
      ? 'Progress: ' + radial + '%'
      : series.map((d) => d.label + ': ' + d.value).join(', ') || 'No chart data');

  const tooltipEvents = (
    item: ChartDatum,
    paint: 'backgroundColor' | 'fill' | 'stroke',
    useChild = false,
  ) => ({
    onPointerEnter(event: PointerEvent<Element>) {
      if (event.pointerType === 'touch') return;
      const target = useChild
        ? (event.currentTarget.firstElementChild ?? event.currentTarget)
        : event.currentTarget;
      setHovered({
        item: { ...item, color: getComputedStyle(target)[paint] },
        x: event.clientX,
        y: event.clientY,
      });
    },
    onPointerMove(event: PointerEvent<Element>) {
      const { clientX: x, clientY: y } = event;
      setHovered((current) =>
        current && (current.x !== x || current.y !== y) ? { ...current, x, y } : current,
      );
    },
    onPointerLeave: () => setHovered(null),
    onPointerCancel: () => setHovered(null),
  });
  const tooltip = hovered && (
    <div
      className="chart-hover-tooltip"
      aria-hidden="true"
      ref={(element) => {
        if (element) positionTooltip(element, hovered.x, hovered.y);
      }}
    >
      <ChartTooltip
        data={[hovered.item]}
        title={tooltipTitle}
      />
    </div>
  );

  if (variant === 'bar' || variant === 'bar-item') {
    const items = barType === 'multiple' && variant === 'bar' ? series : series.slice(0, 1);
    const showsValue = variant === 'bar' && barType === 'with-value';
    return (
      <div
        {...props}
        className={classNames}
        data-variant={variant}
        data-bar-type={barType}
        role="img"
        aria-label={describe}
      >
        {showsValue && (
          <strong className="chart-bar-value">
            {valueLabel ?? percent(items[0]?.value ?? 0) + '%'}
          </strong>
        )}
        <div
          className="chart-bars"
          aria-hidden="true"
        >
          {items.map((item, index) => {
            const details = showsValue
              ? { ...item, valueLabel: valueLabel ?? item.valueLabel ?? percent(item.value) + '%' }
              : item;
            return (
              <div
                className="chart-bar-track"
                key={index}
                {...(showsValue ? tooltipEvents(details, 'backgroundColor', true) : {})}
              >
                <div
                  className="chart-bar-fill"
                  data-series={index % 5}
                  data-state={barState}
                  {...(showsValue ? {} : tooltipEvents(details, 'backgroundColor'))}
                  style={{ height: percent(item.value) + '%', backgroundColor: item.color }}
                />
              </div>
            );
          })}
        </div>
        {variant === 'bar' && (
          <span className="chart-bar-label">{barLabel ?? items[0]?.label}</span>
        )}
        {tooltip}
      </div>
    );
  }

  const inner = variant === 'pie' ? 0 : 60;
  const rounded = variant === 'rounded-donut';
  const positive = series.filter((d) => nonnegative(d.value) > 0);
  const largest = positive.reduce((high, d) => Math.max(high, d.value), 0);
  const sum = positive.reduce((total, d) => total + d.value / largest, 0);
  let angle = rounded ? 0 : -Math.PI / 2;
  const circumference = Math.PI * 180;
  const centerText = valueLabel ?? (variant === 'radial' ? radial + '%' : undefined);
  const valueText =
    centerText !== undefined || valueDescription ? (
      <span
        className="chart-value"
        data-position={valuePosition}
      >
        {centerText !== undefined && <strong>{centerText}</strong>}
        {valueDescription && <span>{valueDescription}</span>}
      </span>
    ) : null;
  return (
    <div
      {...props}
      className={classNames}
      data-variant={variant}
      role="img"
      aria-label={describe}
    >
      <div
        className="chart-plot"
        aria-hidden="true"
      >
        <svg viewBox="0 0 200 200">
          {variant === 'radial' ? (
            <>
              <circle
                className="chart-track"
                cx="100"
                cy="100"
                r="90"
                fill="none"
                strokeWidth="20"
                {...tooltipEvents(
                  { label: 'Remaining', value: 100 - radial, valueLabel: 100 - radial + '%' },
                  'stroke',
                )}
              />
              {radial > 0 && (
                <circle
                  className="chart-progress"
                  cx="100"
                  cy="100"
                  r="90"
                  fill="none"
                  strokeWidth="20"
                  strokeLinecap="round"
                  strokeDasharray={
                    radial === 100
                      ? undefined
                      : (circumference * radial) / 100 + ' ' + circumference
                  }
                  {...tooltipEvents(
                    {
                      label: valueDescription || 'Progress',
                      value: radial,
                      valueLabel: centerText,
                    },
                    'stroke',
                  )}
                  transform="rotate(-84 100 100)"
                />
              )}
            </>
          ) : (
            positive.map((part, index) => {
              const span = (part.value / largest / sum) * fullTurn;
              const start = angle;
              angle += span;
              const roundedInner = 64;
              // Leave a 4-unit gap after the rounded strokes, with thinner strokes on tiny slices.
              const inset = rounded ? Math.min(4, roundedInner * Math.sin(span / 4)) : 0;
              const full = positive.length === 1 || span >= fullTurn - 1e-8;
              return full ? (
                <circle
                  className="chart-slice"
                  key={index}
                  data-series={index % 5}
                  cx="100"
                  cy="100"
                  r={inner ? 80 : 100}
                  {...tooltipEvents(part, inner ? 'stroke' : 'fill')}
                  style={
                    inner
                      ? { stroke: part.color ?? 'var(--chart-series)', fill: 'none' }
                      : { fill: part.color }
                  }
                  strokeWidth={inner ? 40 : undefined}
                />
              ) : (
                <path
                  className="chart-slice"
                  key={index}
                  data-series={index % 5}
                  d={sector(
                    start,
                    angle,
                    rounded ? 96 : 100,
                    rounded ? roundedInner : inner,
                    inset,
                  )}
                  {...tooltipEvents(part, 'fill')}
                  style={{
                    fill: part.color,
                    stroke: rounded ? (part.color ?? 'var(--chart-series)') : undefined,
                  }}
                  strokeWidth={rounded ? inset : undefined}
                  strokeLinejoin={rounded ? 'round' : undefined}
                />
              );
            })
          )}
        </svg>
        {valuePosition === 'inside' && valueText}
      </div>
      {valuePosition === 'outside' && valueText}
      {tooltip}
    </div>
  );
}
