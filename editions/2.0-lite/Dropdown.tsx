/** @jsxImportSource react */
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Label } from './Label';
import { Icon } from './Icon';
import { CloseButton } from './CloseButton';
import { SelectionControls } from './SelectionControls';
import { ActionButton } from './ActionButton';
import { SearchBar } from './SearchBar';
import { Tag } from './Tag';
import { InlineContent } from './InlineContent';
import { LucideIcon } from './LucideIcon';
import { embeddedSvg } from './EmbeddedSvg';
import './Dropdown.css';

export interface DropdownOptionItemProps {
  label: string;
  completionPrefix?: string;
  variant?: 'default' | 'checkbox' | 'action';
  state?: 'default' | 'hover' | 'selected';
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  removable?: boolean;
  disabled?: boolean;
  selected?: boolean;
  checked?: boolean;
  onSelect?: () => void;
  onCheckedChange?: (checked: boolean) => void;
  onRemove?: () => void;
  'aria-posinset'?: number;
  'aria-setsize'?: number;
}

export function DropdownOptionItem({
  label,
  completionPrefix,
  variant = 'default',
  state = 'default',
  startIcon,
  endIcon,
  removable,
  disabled,
  selected,
  checked,
  onSelect,
  onCheckedChange,
  onRemove,
  ...position
}: DropdownOptionItemProps) {
  const [internalSelected, setSelected] = useState(state === 'selected');
  const active = selected ?? internalSelected;
  const select = onSelect ?? (() => setSelected(true));
  const regular = variant === 'default';
  return (
    <div
      className="dropdown-option-row"
      data-option-variant={variant}
      data-option-state={state}
      data-option-selected={active || undefined}
      role={regular ? undefined : 'option'}
      aria-selected={regular ? undefined : active}
      aria-disabled={(!regular && disabled) || undefined}
    >
      {regular ? (
        <button
          type="button"
          role="option"
          aria-selected={active}
          {...position}
          title={label}
          disabled={disabled}
          onClick={select}
        >
          <span className="dropdown-option-content">
            {startIcon}
            <span className="dropdown-option-label">
              {completionPrefix && label.startsWith(completionPrefix) ? (
                <>
                  {completionPrefix}
                  <span className="dropdown-option-completion">
                    {label.slice(completionPrefix.length)}
                  </span>
                </>
              ) : (
                label
              )}
            </span>
            {endIcon}
          </span>
        </button>
      ) : (
        <>
          {startIcon}
          {variant === 'checkbox' ? (
            <SelectionControls
              type="checkbox"
              size="small"
              label={label}
              checked={checked}
              disabled={disabled}
              onCheckedChange={onCheckedChange}
            />
          ) : (
            <>
              <span className="dropdown-option-text">{label}</span>
              <ActionButton
                disabled={disabled}
                onClick={select}
              >
                Action
              </ActionButton>
            </>
          )}
          {endIcon}
        </>
      )}
      {removable && (
        <CloseButton
          size={20}
          fill={false}
          glyph="x"
          disabled={disabled}
          aria-label={`Remove ${label}`}
          onClick={onRemove}
        />
      )}
    </div>
  );
}

export function DropdownDynamicContent({
  type = 'tags',
}: {
  type?: 'tags' | 'truncated' | 'inline';
}) {
  if (type === 'inline')
    return (
      <InlineContent
        as="span"
        icon={
          <LucideIcon
            name="Funnel"
            size={20}
          />
        }
        label="Sort by"
        size="medium"
      >
        Popular
      </InlineContent>
    );
  const labels = type === 'truncated' ? ['Red', 'Blue', '+1'] : ['Red', 'Blue', 'Black'];
  return (
    <span className="dropdown-tag-list">
      {labels.map((label) => (
        <Tag
          key={label}
          inverse
          endIcon={
            label.startsWith('+') ? undefined : (
              <LucideIcon
                name="X"
                size={16}
              />
            )
          }
        >
          {label}
        </Tag>
      ))}
    </span>
  );
}

export interface DropdownOption
  extends Pick<
    DropdownOptionItemProps,
    | 'label'
    | 'completionPrefix'
    | 'disabled'
    | 'startIcon'
    | 'endIcon'
    | 'removable'
    | 'variant'
    | 'onRemove'
  > {
  value: string;
  searchText?: string;
}
export interface DropdownProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  label: string;
  labelIcon?: ReactNode;
  triggerLabel?: string;
  options: DropdownOption[];
  value?: string;
  defaultValue?: string;
  defaultOpen?: boolean;
  open?: boolean;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  size?: 'small' | 'medium' | 'large';
  helperText?: string;
  status?: 'default' | 'error' | 'success';
  clearable?: boolean;
  toggleSelection?: boolean;
  startIcon?: ReactNode;
  fieldContent?: ReactNode;
  inverse?: boolean;
  menuHeader?: ReactNode;
  headerType?: 'search' | 'action' | 'checkbox';
  scrollable?: boolean;
  display?: 'combined' | 'field' | 'list';
  portal?: boolean;
  menuMinWidth?: number;
  portalAlign?: 'start' | 'center';
  searchable?: boolean;
  searchPlaceholder?: string;
  renderOptionIcon?: (option: DropdownOption) => ReactNode;
  onValueChange?: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
}

export function Dropdown({
  labelIcon,
  label,
  triggerLabel,
  options,
  value,
  defaultValue,
  open: controlledOpen,
  defaultOpen = false,
  placeholder = 'Select',
  disabled = false,
  required = false,
  size = 'medium',
  helperText,
  status = 'default',
  clearable = false,
  toggleSelection = false,
  startIcon,
  menuHeader,
  scrollable = true,
  onValueChange,
  onOpenChange,
  display = 'combined',
  portal = false,
  menuMinWidth,
  portalAlign = 'start',
  fieldContent,
  inverse = false,
  searchable = false,
  searchPlaceholder = 'Search options',
  headerType,
  renderOptionIcon,
  className = '',
  ...props
}: DropdownProps) {
  const id = useId();
  const [internalOpen, setOpen] = useState(defaultOpen && !disabled && status !== 'error');
  const open = !disabled && status !== 'error' && (controlledOpen ?? internalOpen);
  const previousOpen = useRef(open);
  useEffect(() => {
    if (previousOpen.current !== open) {
      previousOpen.current = open;
      onOpenChange?.(open);
    }
  }, [open, onOpenChange]);
  const [selected, setSelected] = useState(defaultValue);
  const [query, setQuery] = useState(''),
    [visibleCount, setVisibleCount] = useState(60);
  const [checkedValues, setCheckedValues] = useState<string[]>(defaultValue ? [defaultValue] : []);
  const enabledOptions = options.filter((option) => !option.disabled);
  const allSelected =
    enabledOptions.length > 0 &&
    enabledOptions.every((option) => checkedValues.includes(option.value));
  const selectAll = (checked: boolean) =>
    setCheckedValues(checked ? enabledOptions.map((option) => option.value) : []);
  useEffect(() => {
    if (disabled || status === 'error') setOpen(false);
  }, [disabled, status]);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered =
    searchable || headerType === 'search'
      ? options.filter((option) => {
          const text = (option.label + ' ' + (option.searchText || '')).toLowerCase();
          return terms.every((term) => text.includes(term));
        })
      : options;
  const visible = searchable ? filtered.slice(0, visibleCount) : filtered;
  const current = value ?? selected;
  const root = useRef<HTMLDivElement>(null),
    menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>();
  useEffect(() => {
    if (!open || !searchable) return;
    const frame = requestAnimationFrame(() =>
      menuRef.current
        ?.querySelector<HTMLInputElement>('input[type="search"]')
        ?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [open, searchable]);
  useLayoutEffect(() => {
    if (!open || !portal) return;
    const place = () => {
      const rect = root.current?.querySelector('.dropdown-trigger')?.getBoundingClientRect();
      if (!rect) return;
      const width = menuMinWidth === undefined
        ? rect.width
        : Math.min(innerWidth - 16, Math.max(rect.width, menuMinWidth));
      const left = portalAlign === 'center' ? rect.left + (rect.width - width) / 2 : rect.left;
      const below = innerHeight - rect.bottom - 12,
        above = rect.top - 12,
        up = below < Math.min(216, options.length * 40 + 16) && above > below;
      setPosition({
        position: 'fixed',
        left: Math.max(8, Math.min(left, innerWidth - width - 8)),
        width,
        top: up ? 'auto' : rect.bottom + 8,
        bottom: up ? innerHeight - rect.top + 8 : 'auto',
        maxHeight: Math.max(80, Math.min(216, up ? above : below)),
        zIndex: 1000,
      });
    };
    place();
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', place, true);
    };
  }, [open, portal, options.length, menuMinWidth, portalAlign, current]);
  useEffect(() => {
    if (!open || display === 'list') return;
    const close = (event: Event) => {
      if (
        !root.current?.contains(event.target as Node) &&
        !menuRef.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('focusin', close, true);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      document.removeEventListener('focusin', close, true);
    };
  }, [open, display]);
  const choose = (next: string) => {
    if (disabled || options.find((option) => option.value === next)?.disabled) return;
    const selectedValue = toggleSelection && current === next ? '' : next;
    setSelected(selectedValue);
    onValueChange?.(selectedValue);
    setOpen(false);
  };
  const labelId = label ? `${id}-label` : undefined;
  const valueId = `${id}-value`;
  const menu =
    status !== 'error' && (open || display === 'list') ? (
      <div
        ref={menuRef}
        id={`${id}-options`}
        role={searchable ? 'dialog' : 'listbox'}
        aria-label={searchable ? label : display === 'list' ? label : undefined}
        aria-labelledby={searchable || display === 'list' ? undefined : (labelId ?? valueId)}
        className="dropdown-options"
        data-searchable={searchable || undefined}
        data-scrollable={scrollable}
        data-portal={portal || undefined}
        style={portal ? position || { visibility: 'hidden' } : undefined}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            setOpen(false);
            document.getElementById(`${id}-value`)?.closest('button')?.focus();
          }
          if (event.defaultPrevented) return;
          if (event.target instanceof HTMLInputElement && event.target.type !== 'checkbox') return;
          if (searchable && event.key === 'End' && visibleCount < filtered.length) {
            event.preventDefault();
            setVisibleCount(filtered.length);
            requestAnimationFrame(() =>
              Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="option"]') || [])
                .at(-1)
                ?.focus(),
            );
            return;
          }
          if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            const buttons = [
              ...event.currentTarget.querySelectorAll<HTMLElement>(
                'button[role="option"]:not(:disabled),[role="option"] input:not(:disabled),[role="option"] button:not(:disabled)',
              ),
            ];
            const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
            const index =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? buttons.length - 1
                  : (currentIndex + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) %
                    buttons.length;
            buttons[index]?.focus();
          }
        }}
      >
        {searchable && (
          <div className="dropdown-search">
            <SearchBar
              value={query}
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              clearable={false}
              onValueChange={(next) => {
                setQuery(next);
                setVisibleCount(60);
                const list = menuRef.current?.querySelector<HTMLElement>('.dropdown-results');
                if (list) list.scrollTop = 0;
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  menuRef.current?.querySelector<HTMLButtonElement>('[role="option"]')?.focus();
                }
              }}
            />
          </div>
        )}
        {menuHeader && (
          <div
            className="dropdown-menu-header"
            role="presentation"
          >
            {menuHeader}
          </div>
        )}
        {headerType && (
          <div
            className="dropdown-menu-header"
            data-type={headerType}
            role="presentation"
          >
            {headerType === 'search' ? (
              <SearchBar
                aria-label="Search options"
                placeholder="Search"
                value={query}
                onValueChange={setQuery}
                clearable={false}
              />
            ) : (
              <>
                <span>Header</span>
                {headerType === 'action' ? (
                  <ActionButton disabled={disabled}>Action</ActionButton>
                ) : (
                  <SelectionControls
                    type="checkbox"
                    size="small"
                    labelTone="secondary"
                    reverse
                    label="Select all"
                    disabled={disabled || enabledOptions.length === 0}
                    checked={allSelected}
                    onCheckedChange={selectAll}
                  />
                )}
              </>
            )}
          </div>
        )}
        <div
          className={searchable ? 'dropdown-results' : 'dropdown-option-items'}
          role={searchable ? 'listbox' : 'presentation'}
          aria-label={searchable ? label : undefined}
          onScroll={(event) => {
            if (
              searchable &&
              event.currentTarget.scrollHeight -
                event.currentTarget.scrollTop -
                event.currentTarget.clientHeight <
                60
            )
              setVisibleCount((count) => Math.min(filtered.length, count + 60));
          }}
        >
          {visible.map((option, index) => {
            const checkbox = option.variant === 'checkbox';
            const checked = checkedValues.includes(option.value);
            return (
              <DropdownOptionItem
                key={option.value}
                label={option.label}
                completionPrefix={option.completionPrefix}
                variant={option.variant}
                startIcon={
                  checkbox || option.variant === 'action'
                    ? option.startIcon
                    : renderOptionIcon?.(option) || option.startIcon
                }
                endIcon={option.endIcon}
                removable={option.removable}
                onRemove={option.onRemove}
                disabled={disabled || option.disabled}
                selected={checkbox ? checked : option.value === current}
                checked={checkbox ? checked : undefined}
                aria-posinset={searchable ? index + 1 : undefined}
                aria-setsize={searchable ? filtered.length : undefined}
                onSelect={() => choose(option.value)}
                onCheckedChange={(next) => {
                  setCheckedValues((previous) =>
                    next
                      ? [...new Set([...previous, option.value])]
                      : previous.filter((value) => value !== option.value),
                  );
                  onValueChange?.(next ? option.value : '');
                }}
              />
            );
          })}
        </div>
        {searchable && filtered.length === 0 && <p className="dropdown-empty">No icons found</p>}
        {!searchable && filtered.length === 0 && (
          <div className="dropdown-no-data">
            <img
              src={embeddedSvg('/assets/zerone/playground/no-data.svg')}
              width={80}
              height={80}
              alt=""
            />
            <span>No data</span>
          </div>
        )}
      </div>
    ) : null;
  return (
    <div
      ref={root}
      {...props}
      className={`dropdown ${className}`}
      data-display={display}
      data-inverse={inverse || undefined}
      data-field-content={fieldContent != null || undefined}
      data-open={open || undefined}
      data-size={size}
      data-status={status}
      data-clearable={(clearable && Boolean(current)) || undefined}
    >
      {display !== 'list' && (
        <>
          {labelId && (
            <Label
              icon={labelIcon}
              id={labelId}
              size="small"
              disabled={disabled}
              required={required}
            >
              {label}
            </Label>
          )}
          <button
            type="button"
            className="dropdown-trigger"
            data-placeholder={
              (fieldContent == null && !options.some((option) => option.value === current)) ||
              undefined
            }
            aria-label={triggerLabel}
            aria-labelledby={triggerLabel ? undefined : labelId ? `${labelId} ${valueId}` : valueId}
            aria-haspopup={searchable ? 'dialog' : 'listbox'}
            aria-expanded={open}
            aria-controls={`${id}-options`}
            aria-invalid={status === 'error' || undefined}
            disabled={disabled}
            onClick={() => {
              if (status === 'error') return;
              setOpen(!open);
              if (!open) {
                setQuery('');
                setVisibleCount(60);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setOpen(false);
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                if (status === 'error') {
                  event.preventDefault();
                  return;
                }
                event.preventDefault();
                setOpen(true);
                const last = event.key === 'ArrowUp';
                requestAnimationFrame(() => {
                  const options = document
                    .getElementById(`${id}-options`)
                    ?.querySelectorAll<HTMLElement>(
                      '[role="option"]:not(:disabled):not([aria-disabled="true"])',
                    );
                  const target = options?.[last ? options.length - 1 : 0];
                  (target?.matches('button')
                    ? target
                    : target?.querySelector<HTMLElement>(
                        'input:not(:disabled),button:not(:disabled)',
                      )
                  )?.focus();
                });
              }
            }}
          >
            {startIcon}
            <span id={valueId}>
              {fieldContent ??
                options.find((option) => option.value === current)?.label ??
                placeholder}
            </span>
            <Icon
              name="dropdownCaret"
              size={20}
            />
          </button>
          {clearable && current && (
            <CloseButton
              size={20}
              className="dropdown-clear"
              aria-label="Clear selection"
              disabled={disabled}
              onClick={() => {
                setSelected(undefined);
                onValueChange?.('');
              }}
            />
          )}
          {helperText && <p className="dropdown-help body-sm">{helperText}</p>}
        </>
      )}
      {portal && typeof document !== 'undefined' ? createPortal(menu, document.body) : menu}
    </div>
  );
}
