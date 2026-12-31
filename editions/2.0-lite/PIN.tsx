/** @jsxImportSource react */
import { useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import './PIN.css';
export interface PINProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  inverse?: boolean;
  length?: 1 | 4 | 5 | 6;
  value?: string;
  defaultValue?: string;
  helperText?: string;
  status?: 'normal' | 'success' | 'error';
  secret?: boolean;
  revealDelay?: number;
  disabled?: boolean;
  onValueChange?: (value: string) => void;
  onComplete?: (value: string) => void;
}
export function PIN({
  inverse = false,
  length = 4,
  value,
  defaultValue = '',
  helperText,
  status = 'normal',
  secret = false,
  revealDelay = 1000,
  disabled = false,
  onValueChange,
  onComplete,
  className = '',
  ...props
}: PINProps) {
  const id = useId(),
    root = useRef<HTMLDivElement>(null);
  const [internal, setInternal] = useState(defaultValue),
    [peek, setPeek] = useState<number | null>(null);
  const code = (value ?? internal).replace(/\D/g, '').slice(0, length),
    demoFocus = /^(focus|typing)$/.test(
      String(props['data-demo-state' as keyof typeof props] || ''),
    ),
    [active, setActive] = useState(demoFocus && code.length < length ? code.length : -1);
  const focus = (index: number) =>
    root.current
      ?.querySelectorAll<HTMLInputElement>('input')
      [Math.max(0, Math.min(length - 1, index))]?.focus();
  const update = (next: string) => {
    setInternal(next);
    onValueChange?.(next);
    if (next.length === length) onComplete?.(next);
  };
  const enter = (index: number, text: string) => {
    const digits = text.replace(/\D/g, '');
    if (!digits) return;
    const next = (code.slice(0, index) + digits + code.slice(index + digits.length)).slice(
      0,
      length,
    );
    update(next);
    setPeek(Math.min(length - 1, index + digits.length - 1));
    focus(index + digits.length);
  };
  useEffect(() => {
    if (peek === null || !secret) return;
    const timer = setTimeout(() => setPeek(null), revealDelay);
    return () => clearTimeout(timer);
  }, [peek, code, secret, revealDelay]);
  return (
    <div
      {...props}
      ref={root}
      className={`zr-pin ${className}`}
      data-inverse={inverse || undefined}
      data-p-pin=""
      data-status={status}
      data-secret={secret || undefined}
      data-reveal-delay={revealDelay}
      onBlur={(event) => {
        props.onBlur?.(event);
        if (!demoFocus && !event.currentTarget.contains(event.relatedTarget)) setActive(-1);
      }}
      role="group"
      aria-label="Verification code"
    >
      <div className="zr-pin-inputs">
        {Array.from({ length }, (_, index) => (
          <span
            className="zr-pin-cell"
            key={index}
          >
            <input
              type={secret && peek !== index ? 'password' : 'text'}
              inputMode="numeric"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              maxLength={1}
              disabled={disabled}
              value={code[index] || ''}
              aria-label={`Digit ${index + 1} of ${length}`}
              aria-invalid={status === 'error' || undefined}
              aria-describedby={helperText ? id : undefined}
              data-current={active === index || undefined}
              data-filled={Boolean(code[index]) || undefined}
              onFocus={(event) => {
                setActive(index);
                event.target.select();
              }}
              onChange={(e) => {
                if (e.target.value) enter(index, e.target.value);
                else update(code.slice(0, index) + code.slice(index + 1));
              }}
              onPaste={(e) => {
                e.preventDefault();
                enter(index, e.clipboardData.getData('text'));
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  focus(index - 1);
                }
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  focus(index + 1);
                }
                if (e.key === 'Backspace' && !code[index]) {
                  e.preventDefault();
                  update(code.slice(0, Math.max(0, index - 1)) + code.slice(index));
                  focus(index - 1);
                }
              }}
            />
            <span
              className="zr-pin-caret"
              aria-hidden="true"
            />
          </span>
        ))}
      </div>
      {helperText && (
        <p
          id={id}
          className="zr-pin-help body-sm"
        >
          {helperText}
        </p>
      )}
    </div>
  );
}
