/** @jsxImportSource react */
import { useState, type HTMLAttributes } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';
import './InputStepper.css';
export interface InputStepperProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  inverse?: boolean;
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  label?: string;
  inputBackground?: boolean;
  showControls?: boolean;
  'data-demo-state'?: string;
  onValueChange?: (value: number) => void;
}
export function InputStepper({
  inverse = false,
  value,
  defaultValue = 1,
  min = 0,
  max = 10,
  step = 1,
  disabled = false,
  label = 'Quantity',
  inputBackground = true,
  showControls = true,
  onValueChange,
  className = '',
  'data-demo-state': demoState,
  ...props
}: InputStepperProps) {
  const [internal, setInternal] = useState(defaultValue);
  const [empty, setEmpty] = useState(false);
  const selected = value ?? internal;
  const update = (next: number) => {
    if (!Number.isFinite(next)) return;
    setEmpty(false);
    const clamped = Math.max(min, Math.min(max, Number(next.toFixed(10))));
    setInternal(clamped);
    onValueChange?.(clamped);
  };
  return (
    <div
      {...props}
      className={`zr-stepper ${className}`}
      data-inverse={inverse || undefined}
      data-demo-state={demoState}
      data-unit-input={!showControls || undefined}
      data-i-stepper=""
      data-i-min={min}
      data-i-max={max}
      data-i-step-size={step}
    >
      {showControls && (
        <Button
          variant="outline"
          tone="neutral"
          size="medium"
          className="zr-stepper-button"
          aria-label="Decrease value"
          data-i-step="-1"
          disabled={disabled || (selected <= min && demoState !== 'typing')}
          onClick={() => update(selected - step)}
        >
          <Icon
            name="stepperMinus"
            size={24}
          />
        </Button>
      )}
      <input
        type="number"
        aria-label={label}
        value={empty ? '' : selected}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        data-background={inputBackground}
        onBlur={() => setEmpty(false)}
        onChange={(e) => {
          if (e.target.value === '') setEmpty(true);
          else update(e.target.valueAsNumber);
        }}
      />
      {showControls && (
        <Button
          variant="outline"
          tone="neutral"
          size="medium"
          className="zr-stepper-button"
          aria-label="Increase value"
          data-i-step="1"
          disabled={disabled || selected >= max}
          onClick={() => update(selected + step)}
        >
          <Icon
            name="stepperPlus"
            size={24}
          />
        </Button>
      )}
    </div>
  );
}
