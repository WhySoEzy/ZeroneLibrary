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
  variant?: 'pie' | 'donut' | 'rounded-donut' | 'radial' | 'bar' | 'bar-item' | 'tooltip' | 'line' | 'area';
  data?: readonly ChartDatum[];
  /** Fill the available plot area instead of using the sample bar dimensions. */
  responsive?: boolean;
  width?: number | string;
  height?: number | string;
  maxBarWidth?: number | string;
  /** Progress as a percentage for a radial chart. */
  value?: number;
  valueLabel?: string;
  /** Defaults to rounded percentages for labeled bars and radial progress, raw values otherwise. */
  valueFormat?: 'percent' | 'raw';
  /** Format the original numeric value. Explicit value labels take priority. */
  valueFormatter?: (value: number, datum: ChartDatum) => string;
  valueDescription?: string;
  valuePosition?: 'inside' | 'outside';
  barType?: 'with-value' | 'no-value' | 'multiple';
  barState?: 'default' | 'hover';
  /** Bar scale and percentage denominator for bars and trends. Defaults to 100. */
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
const roundedPercent = (value: number) => Number.isFinite(value) ? Math.round(value) + '%' : '–';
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
    <div className="zr-chart-tooltip">
      {title && <strong>{title}</strong>}
      {data.map(({ label, value, valueLabel, color }, index) => (
        <div
          className="zr-chart-tooltip-row"
          key={index}
        >
          <span
            className="zr-chart-swatch"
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

/** A single ordered series, with one keyboard stop regardless of the number of points. */
function Trend({
  data, area, label, title,
}: {
  data: readonly ChartDatum[];
  area: boolean;
  label: string;
  title?: string;
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const last = data.length - 1;
  if (last < 0) return <div role="img" aria-label={label} />;

  // Scale before subtracting to keep mixed-sign domains finite even near Number.MAX_VALUE.
  let low = data[0].value;
  let high = low;
  for (const item of data) {
    low = Math.min(low, item.value);
    high = Math.max(high, item.value);
  }
  if (area) {
    low = Math.min(0, low);
    high = Math.max(0, high);
  }
  const scale = Math.max(Math.abs(low), Math.abs(high)) || 1;
  const range = high / scale - low / scale;
  const x = (i: number) => last ? (i / last) * 100 : 50;
  const y = (v: number) => range ? 94 - ((v / scale - low / scale) / range) * 88 : 50;
  const line = 'M' + data.map((d, i) => x(i) + ' ' + y(d.value)).join(' L');
  const selected = Math.min(last, cursor ?? 0);
  const item = data[selected];
  const left = x(selected) + '%';
  const clamp = (i: number) => Math.max(0, Math.min(i, last));
  const inspect = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width) setCursor(clamp(Math.round(((event.clientX - rect.left) / rect.width) * last)));
  };
  return (
    <>
      <div
        className="zr-chart-trend"
        role="slider"
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={data.length}
        aria-valuenow={selected + 1}
        aria-valuetext={item.label + ': ' + item.valueLabel}
        tabIndex={0}
        onFocus={() => setCursor((i) => i ?? 0)}
        onBlur={() => setCursor(null)}
        onPointerDown={inspect}
        onPointerMove={inspect}
        onPointerCancel={() => setCursor(null)}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') setCursor(null);
        }}
        onKeyDown={(event) => {
          switch (event.key) {
            case 'ArrowRight':
            case 'ArrowUp': setCursor(clamp(selected + 1)); break;
            case 'ArrowLeft':
            case 'ArrowDown': setCursor(clamp(selected - 1)); break;
            case 'Home': setCursor(0); break;
            case 'End': setCursor(last); break;
            case 'Escape':
              if (cursor === null) return;
              setCursor(null);
              break;
            default: return;
          }
          event.preventDefault();
        }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {area && (
            <path d={line + ' V' + y(0) + ' H0 Z'} fill="currentColor" fillOpacity="0.14" />
          )}
          {low < 0 && high > 0 && (
            <path d={'M0 ' + y(0) + ' H100'} stroke="currentColor" strokeOpacity="0.35" vectorEffect="non-scaling-stroke" />
          )}
          <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {(cursor !== null || !last) && (
          <span className="zr-chart-point" style={{ left, top: y(item.value) + '%', backgroundColor: item.color }} />
        )}
        {cursor !== null && (
          <div
            className="zr-chart-hover-tooltip"
            aria-hidden="true"
            style={{ left, transform: 'translateX(-' + left + ')', [y(item.value) > 50 ? 'top' : 'bottom']: 0 }}
          >
            <ChartTooltip data={[item]} title={title} />
          </div>
        )}
      </div>
      <div className="zr-chart-axis" aria-hidden="true">
        <span>{data[0].label}</span>
        {last > 0 && <span>{data[last].label}</span>}
      </div>
    </>
  );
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
  responsive = false,
  width,
  height,
  maxBarWidth,
  data,
  value = 80,
  valueLabel,
  valueFormat,
  valueFormatter,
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
  const dimensions = { width, height, ...props.style };
  const classNames = ['zr-chart', className].filter(Boolean).join(' ');
  const upper = nonnegative(max) || 100;
  const percent = (n: number) => Math.min(100, (nonnegative(n) / upper) * 100);
  const showsValue = variant === 'bar' && barType === 'with-value';
  const asPercent = valueFormat ? valueFormat === 'percent' : showsValue || variant === 'radial';
  const format = (item: ChartDatum, ratio = (item.value / upper) * 100) => {
    if (item.valueLabel !== undefined) return item.valueLabel;
    if (!Number.isFinite(item.value)) return '–';
    return valueFormatter?.(item.value, item) ??
      (asPercent ? roundedPercent(ratio) : String(item.value));
  };
  const labeled = (item: ChartDatum) => ({ ...item, valueLabel: format(item) });
  if (variant === 'line' || variant === 'area') {
    const points = series.filter((item) => Number.isFinite(item.value)).map(labeled);
    return (
      <div {...props} style={dimensions} className={classNames} data-variant={variant}>
        <Trend
          data={points}
          area={variant === 'area'}
          label={accessibleLabel ?? tooltipTitle ?? (points.length ? 'Chart values' : 'No chart data')}
          title={tooltipTitle}
        />
      </div>
    );
  }
  if (variant === 'tooltip') {
    return (
      <div
        {...props}
        style={dimensions}
        className={classNames}
        data-variant={variant}
      >
        <ChartTooltip
          data={series.map(labeled)}
          title={tooltipTitle}
        />
      </div>
    );
  }

  const radial = Math.min(100, nonnegative(value));
  const radialText = variant === 'radial'
    ? valueLabel ?? format({ label: valueDescription || 'Progress', value: radial }, radial)
    : undefined;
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
      className="zr-chart-hover-tooltip"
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
    const bars = items.map((item) => ({
      ...item,
      label: items.length === 1 ? barLabel ?? item.label : item.label,
      valueLabel: (showsValue ? valueLabel : undefined) ?? format(item, percent(item.value)),
    }));
    const description = bars.map((d) => d.label + ': ' + d.valueLabel).join(', ');
    return (
      <div
        {...props}
        style={dimensions}
        className={classNames}
        data-variant={variant}
        data-responsive={responsive || undefined}
        data-bar-type={barType}
        role="img"
        aria-label={accessibleLabel ?? (description || 'No chart data')}
      >
        {showsValue && (
          <strong className="zr-chart-bar-value">
            {bars[0]?.valueLabel ?? valueLabel ?? format({ label: barLabel ?? '', value: 0 })}
          </strong>
        )}
        <div
          className="zr-chart-bars"
          style={{ maxWidth: maxBarWidth }}
          aria-hidden="true"
        >
          {bars.map((item, index) => {
            return (
              <div
                className="zr-chart-bar-track"
                key={index}
                {...(showsValue ? tooltipEvents(item, 'backgroundColor', true) : {})}
              >
                <div
                  className="zr-chart-bar-fill"
                  data-series={index % 5}
                  data-state={barState}
                  {...(showsValue ? {} : tooltipEvents(item, 'backgroundColor'))}
                  style={{ height: percent(item.value) + '%', backgroundColor: item.color }}
                />
              </div>
            );
          })}
        </div>
        {variant === 'bar' && (
          <span className="zr-chart-bar-label">{barLabel ?? items[0]?.label}</span>
        )}
        {tooltip}
      </div>
    );
  }

  const inner = variant === 'pie' ? 0 : 60;
  const rounded = variant === 'rounded-donut';
  const positive = variant === 'radial' ? [] : series.filter((d) => nonnegative(d.value) > 0);
  const largest = positive.reduce((high, d) => Math.max(high, d.value), 0);
  const sum = positive.reduce((total, d) => total + d.value / largest, 0);
  const slices = [];
  let nextAngle = rounded ? 0 : -Math.PI / 2;
  for (const part of positive) {
    const span = (part.value / largest / sum) * fullTurn;
    slices.push({
      part: { ...part, valueLabel: format(part, (span / fullTurn) * 100) },
      start: nextAngle,
      span,
    });
    nextAngle += span;
  }
  const circumference = Math.PI * 180;
  const describe = accessibleLabel ?? (variant === 'radial'
    ? (valueDescription || 'Progress') + ': ' + radialText
    : slices.map(({ part }) => part.label + ': ' + part.valueLabel).join(', ') || 'No chart data');
  const centerText = valueLabel ?? radialText;
  const valueText =
    centerText !== undefined || valueDescription ? (
      <span
        className="zr-chart-value"
        data-position={valuePosition}
      >
        {centerText !== undefined && <strong>{centerText}</strong>}
        {valueDescription && <span>{valueDescription}</span>}
      </span>
    ) : null;
  return (
    <div
      {...props}
      style={dimensions}
      className={classNames}
      data-variant={variant}
      role="img"
      aria-label={describe}
    >
      <div
        className="zr-chart-plot"
        aria-hidden="true"
      >
        <svg viewBox="0 0 200 200">
          {rounded && positive.length > 0 && (
            // Paint the inner border and separators beneath the rounded series strokes.
            <circle
              cx="100"
              cy="100"
              r="80"
              fill="none"
              stroke="var(--border-base-pure-white)"
              strokeWidth="40"
              pointerEvents="none"
            />
          )}
          {variant === 'radial' ? (
            <>
              <circle
                className="zr-chart-track"
                cx="100"
                cy="100"
                r="90"
                fill="none"
                strokeWidth="20"
                {...tooltipEvents(
                  { label: 'Remaining', value: 100 - radial, valueLabel: format({ label: 'Remaining', value: 100 - radial }, 100 - radial) },
                  'stroke',
                )}
              />
              {radial > 0 && (
                <circle
                  className="zr-chart-progress"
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
            slices.map(({ part, start, span }, index) => {
              const roundedInner = 64;
              // Leave a 4-unit gap after the rounded strokes, with thinner strokes on tiny slices.
              const inset = rounded ? Math.min(4, roundedInner * Math.sin(span / 4)) : 0;
              const full = positive.length === 1 || span >= fullTurn - 1e-8;
              return full ? (
                <circle
                  className="zr-chart-slice"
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
                  strokeWidth={rounded ? 36 : inner ? 40 : undefined}
                />
              ) : (
                <path
                  className="zr-chart-slice"
                  key={index}
                  data-series={index % 5}
                  d={sector(
                    start,
                    start + span,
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
