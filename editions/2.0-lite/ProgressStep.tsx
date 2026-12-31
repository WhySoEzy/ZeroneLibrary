/** @jsxImportSource react */
import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon';
import './ProgressStep.css';
export interface ProgressStepItem {
  label: string;
  description?: string;
  number?: ReactNode;
  completed?: boolean;
  showConnector?: boolean;
}
export interface ProgressStepProps
  extends Omit<HTMLAttributes<HTMLOListElement>, 'onChange' | 'defaultValue'> {
  items: ProgressStepItem[];
  orientation?: 'horizontal' | 'vertical';
  /** Zero-based current step. Update it after the workflow validates a step. */
  value?: number;
  defaultValue?: number;
  gap?: number;
  /** Position for an isolated item specimen; groups derive endpoints automatically. */
  position?: 'start' | 'middle' | 'end';
}
export function ProgressStep({
  items,
  orientation = 'horizontal',
  value,
  defaultValue = -1,
  gap = 0,
  position,
  className = '',
  style,
  ...props
}: ProgressStepProps) {
  const selected = value ?? defaultValue;
  return (
    <ol
      {...props}
      className={`zr-progress-steps ${className}`}
      data-orientation={orientation}
      style={{ gap, ...style }}
      aria-label="Progress steps"
    >
      {items.map((item, index) => {
        const completed = item.completed || selected > index;
        return (
          <li
            key={index}
            className="zr-step"
            data-completed={completed || undefined}
            data-current={selected === index || undefined}
            aria-current={selected === index ? 'step' : undefined}
          >
            <span className="zr-step-marker">
              <span
                className="zr-step-line"
                data-hidden={(position ? position === 'start' : index === 0) || undefined}
              />
              <span className="zr-step-circle">
                {completed ? (
                  <Icon
                    name="progressCheck"
                    size={16}
                  />
                ) : (
                  (item.number ?? index + 1)
                )}
              </span>
              <span
                className="zr-step-line"
                data-hidden={
                  item.showConnector === false ||
                  (position ? position === 'end' : index === items.length - 1) ||
                  undefined
                }
              />
            </span>
            <div className="zr-step-text">
              <span className="zr-step-label">{item.label}</span>
              {item.description && <p className="zr-step-description body-md">{item.description}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
