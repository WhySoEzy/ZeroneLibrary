import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

type Side = 'left' | 'right' | 'top' | 'bottom';
const opposite = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' } as const;

// A manual popover keeps DOM ancestry, tab order and theme while escaping scroll clips.
// Fixed positioning also works in browsers without the top layer in ordinary layouts.
export function useFloatingLayer(open: boolean, preferred: Side, gap: number) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layer = ref.current;
    const anchor = layer?.parentElement;
    if (!open || !layer || !anchor) return;
    layer.showPopover?.();
    const place = () => {
      const rect = anchor.getBoundingClientRect();
      const { clientWidth: width, clientHeight: height } = document.documentElement;
      const box = layer.getBoundingClientRect();
      const room = { left: rect.left, right: width - rect.right, top: rect.top, bottom: height - rect.bottom };
      const horizontal = preferred === 'left' || preferred === 'right';
      const needed = (horizontal ? box.width : box.height) + gap + 8;
      const other = opposite[preferred];
      const side = room[preferred] < needed && room[other] > room[preferred] ? other : preferred;
      const x = side === 'left' ? rect.left - box.width - gap
        : side === 'right' ? rect.right + gap : rect.left + (rect.width - box.width) / 2;
      const y = side === 'top' ? rect.top - box.height - gap
        : side === 'bottom' ? rect.bottom + gap : rect.top + (rect.height - box.height) / 2;
      layer.dataset.side = side;
      layer.style.left = Math.max(8, Math.min(x, width - box.width - 8)) + 'px';
      layer.style.top = Math.max(8, Math.min(y, height - box.height - 8)) + 'px';
      layer.style.visibility = rect.width && rect.height && rect.bottom > 0 && rect.top < height ? '' : 'hidden';
    };
    const stop = watchGeometry(anchor, layer, place);
    return () => {
      stop();
      if (layer.isConnected) layer.hidePopover?.();
    };
  }, [open, preferred, gap]);
  return ref;
}

function watchGeometry(anchor: Element, layer: HTMLElement, place: () => void) {
  place();
  const observer = new ResizeObserver(place);
  observer.observe(layer);
  observer.observe(anchor);
  const viewport = window.visualViewport;
  viewport?.addEventListener('resize', place);
  viewport?.addEventListener('scroll', place);
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  return () => {
    observer.disconnect();
    viewport?.removeEventListener('resize', place);
    viewport?.removeEventListener('scroll', place);
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place, true);
  };
}

// Keep the popup beside its field for tab order and theme inheritance. A manual
// popover escapes clipping ancestors. Legacy browsers use a fixed portal instead.
// An explicit portal must stay inside the active dialog or it will become inert.
export function useFieldOverlay(
  active: boolean,
  root: RefObject<HTMLDivElement | null>,
  selector: string,
  onDismiss: (open: false) => void,
  portal?: boolean,
  container?: HTMLElement | null,
  align: 'start' | 'center' = 'start',
  minWidth = 0,
) {
  const ref = useRef<HTMLDivElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const floating = active && (portal !== false || !!container);
  // showModal() may give initial focus to a scroll region outside a defaultOpen field.
  useLayoutEffect(() => {
    const dialog = floating && root.current?.closest('dialog');
    if (!dialog) return;
    const dismiss = (event: Event) => {
      event.preventDefault();
      onDismiss(false);
    };
    dialog.addEventListener('cancel', dismiss);
    return () => dialog.removeEventListener('cancel', dismiss);
  }, [floating, root, onDismiss]);
  useLayoutEffect(() => {
    const layer = ref.current;
    const anchor = root.current?.querySelector<HTMLElement>(selector);
    if (!floating || !layer || !anchor) return;
    const dialog = anchor.closest('dialog');
    const supportsPopover = typeof layer.showPopover === 'function';
    const preferred = container ?? dialog ?? document.body;
    const target = portal || container || !supportsPopover
      ? dialog && !dialog.contains(preferred) ? dialog : preferred
      : null;
    if (host !== target) {
      setHost(target);
      return;
    }

    layer.dataset.floating = '';
    if (supportsPopover) layer.popover = 'manual';
    let cap: number | undefined;
    const place = () => {
      // An initially open field can mount before its parent calls showModal().
      // Wait for the dialog to enter the top layer, then show this layer above it.
      if (dialog && !dialog.open) return;
      if (supportsPopover && !layer.matches(':popover-open')) layer.showPopover();
      // Use the field's original limit rather than the previous viewport crop.
      cap ??= parseFloat(getComputedStyle(layer).maxHeight) || Infinity;
      const rect = anchor.getBoundingClientRect();
      const view = window.visualViewport;
      const x = view?.offsetLeft ?? 0;
      const y = view?.offsetTop ?? 0;
      const width = view?.width ?? document.documentElement.clientWidth;
      const height = view?.height ?? document.documentElement.clientHeight;
      const gap = 8;
      layer.style.width = Math.min(Math.max(0, width - gap * 2), Math.max(rect.width, minWidth)) + 'px';
      const fieldWidth = layer.getBoundingClientRect().width;
      const left = rect.left + (align === 'center' ? (rect.width - fieldWidth) / 2 : 0);
      const below = y + height - rect.bottom - 2 * gap;
      const above = rect.top - y - 2 * gap;
      const list = layer.querySelector<HTMLElement>('[data-zr-dropdown-results]');
      const overflow = list ? list.scrollHeight - list.clientHeight : 0;
      const natural = Math.min(layer.scrollHeight + overflow, cap);
      const up = below < natural && above > below;
      layer.dataset.side = up ? 'top' : 'bottom';
      layer.style.setProperty('--zr-room', Math.max(0, up ? above : below) + 'px');
      layer.style.left = Math.max(x + gap, Math.min(left, x + width - fieldWidth - gap)) + 'px';
      layer.style.top = (up ? rect.top - gap - layer.offsetHeight : rect.bottom + gap) + 'px';
      layer.style.visibility = rect.width && rect.height && rect.bottom > y && rect.top < y + height
        && rect.right > x && rect.left < x + width ? '' : 'hidden';
    };
    const stop = watchGeometry(anchor, layer, place);
    return () => {
      stop();
      if (supportsPopover && layer.isConnected) layer.hidePopover?.();
      layer.removeAttribute('popover');
      delete layer.dataset.floating;
      delete layer.dataset.side;
      // Keep the CSS token name static so token pruning can resolve dependencies.
      layer.style.removeProperty('--zr-room');
      layer.style.left = '';
      layer.style.top = '';
      layer.style.visibility = '';
      layer.style.width = '';
    };
  }, [floating, host, root, selector, portal, container, align, minWidth]);
  return { ref, host: floating ? host : null };
}
