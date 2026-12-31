/** @jsxImportSource react */
import { useEffect, useRef } from 'react';

declare const process: { env: { NODE_ENV?: string } };
const development =
  (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV ??
  (typeof process !== 'undefined' && process.env.NODE_ENV === 'development');
const warned = new WeakSet<Element>();

// Only warn for actual adjacent controls without spacing. A custom layout may
// deliberately supply its own spacing, so the app can also opt out per parent.
export function useGroupCheck<T extends HTMLElement>(selector: string, group: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!development) return;
    const el = ref.current;
    const previous = el?.previousElementSibling;
    const parent = el?.parentElement;
    if (
      !el ||
      !parent ||
      !previous?.matches(selector) ||
      warned.has(el) ||
      parent.matches('.zr-accordion-list, .zr-selection-group > div, [data-zerone-custom]') ||
      !el.getClientRects().length
    )
      return;
    const a = previous.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    if (
      !a.width ||
      !a.height ||
      Math.max(b.top - a.bottom, a.top - b.bottom, b.left - a.right, a.left - b.right) > 0
    )
      return;
    warned.add(el);
    console.warn('[Zerone] Adjacent controls have no gap. Check ' + group + ' or the parent layout.');
  }, [selector, group]);
  return ref;
}
