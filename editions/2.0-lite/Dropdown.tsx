/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { useFieldOverlay } from "./FloatingLayer";
import { createPortal } from "react-dom";
import { Label } from "./Label";
import { Icon } from "./Icon";
import { CloseButton } from "./CloseButton";
import { SelectionControls } from "./SelectionControls";
import { ActionButton } from "./ActionButton";
import { SearchBar } from "./SearchBar";
import { Tag } from "./Tag";
import { InlineContent } from "./InlineContent";
import { Funnel, X } from "lucide-react";
import { ZeroneIcon } from "./LucideIconBase";
import { embeddedSvg } from "./EmbeddedSvg";
import "./Dropdown.css";

export interface DropdownOptionItemProps {
  label: string;
  completionPrefix?: string;
  variant?: "default" | "checkbox" | "action";
  state?: "default" | "hover" | "selected";
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  removable?: boolean;
  disabled?: boolean;
  selected?: boolean;
  checked?: boolean;
  onSelect?: () => void;
  onCheckedChange?: (checked: boolean) => void;
  onRemove?: () => void;
  "aria-posinset"?: number;
  "aria-setsize"?: number;
}

export function DropdownOptionItem({
  label,
  completionPrefix,
  variant = "default",
  state = "default",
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
  const [internalSelected, setSelected] = useState(state === "selected");
  const active = selected ?? internalSelected;
  const select = onSelect ?? (() => setSelected(true));
  const labels = useZeroneLabels();
  const regular = variant === "default";
  return (
    <div
      className="zr-dropdown-option-row"
      data-option-variant={variant}
      data-option-state={state}
      data-option-selected={active || undefined}
      role={regular ? undefined : "option"}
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
          <span className="zr-dropdown-option-content">
            {startIcon}
            <span className="zr-dropdown-option-label">
              {completionPrefix && label.startsWith(completionPrefix) ? (
                <>
                  {completionPrefix}
                  <span className="zr-dropdown-option-completion">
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
          {variant === "checkbox" ? (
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
              <span className="zr-dropdown-option-text">{label}</span>
              <ActionButton disabled={disabled} onClick={select}>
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
          aria-label={labels.remove(label)}
          onClick={onRemove}
        />
      )}
    </div>
  );
}

export function DropdownDynamicContent({
  type = "tags",
}: {
  type?: "tags" | "truncated" | "inline";
}) {
  if (type === "inline")
    return (
      <InlineContent
        as="span"
        icon={<ZeroneIcon icon={Funnel} name="Funnel" size={20} />}
        label="Sort by"
        size="medium"
      >
        Popular
      </InlineContent>
    );
  const labels =
    type === "truncated" ? ["Red", "Blue", "+1"] : ["Red", "Blue", "Black"];
  return (
    <span className="zr-dropdown-tag-list">
      {labels.map((label) => (
        <Tag
          key={label}
          inverse
          endIcon={
            label.startsWith("+") ? undefined : (
              <ZeroneIcon icon={X} name="X" size={16} />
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
    | "label"
    | "completionPrefix"
    | "disabled"
    | "startIcon"
    | "endIcon"
    | "removable"
    | "variant"
    | "onRemove"
  > {
  value: string;
  searchText?: string;
}
export interface DropdownProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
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
  size?: "small" | "medium" | "large";
  helperText?: string;
  status?: "default" | "error" | "success";
  clearable?: boolean;
  toggleSelection?: boolean;
  startIcon?: ReactNode;
  fieldContent?: ReactNode;
  inverse?: boolean;
  /** Outline surface in 2.0 Lite only. Inverse takes precedence. */
  outline?: boolean;
  menuHeader?: ReactNode;
  headerType?: "search" | "action" | "checkbox";
  scrollable?: boolean;
  display?: "combined" | "field" | "list";
  /** Auto-position by default. Use false for legacy inline layout or true for a portal. */
  portal?: boolean;
  portalContainer?: HTMLElement | null;
  menuMinWidth?: number;
  portalAlign?: "start" | "center";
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
  placeholder: placeholderProp,
  disabled = false,
  required = false,
  size = "medium",
  helperText,
  status = "default",
  clearable = false,
  toggleSelection = false,
  startIcon,
  menuHeader,
  scrollable = true,
  onValueChange,
  onOpenChange,
  display = "combined",
  portal,
  portalContainer,
  menuMinWidth,
  portalAlign = "start",
  fieldContent,
  inverse = false,
  outline = false,
  searchable = false,
  searchPlaceholder: searchPlaceholderProp,
  headerType,
  renderOptionIcon,
  className = "",
  ...props
}: DropdownProps) {
  const labels = useZeroneLabels();
  const placeholder = placeholderProp ?? labels.select;
  const searchPlaceholder = searchPlaceholderProp ?? labels.searchOptions;
  const id = useId();
  const [internalOpen, setInternalOpen] = useState(
    defaultOpen && !disabled && status !== "error",
  );
  const open =
    !disabled && (controlledOpen ?? internalOpen);
  const setOpen = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    else if (open !== next) onOpenChange?.(next);
  };
  const previousOpen = useRef(open);
  useEffect(() => {
    if (previousOpen.current !== open) {
      previousOpen.current = open;
      if (controlledOpen === undefined) onOpenChange?.(open);
    }
  }, [open, onOpenChange, controlledOpen]);
  const [selected, setSelected] = useState(defaultValue);
  const [query, setQuery] = useState(""),
    [visibleCount, setVisibleCount] = useState(60);
  const [checkedValues, setCheckedValues] = useState<string[]>(
    defaultValue ? [defaultValue] : [],
  );
  const enabledOptions = options.filter((option) => !option.disabled);
  const allSelected =
    enabledOptions.length > 0 &&
    enabledOptions.every((option) => checkedValues.includes(option.value));
  const selectAll = (checked: boolean) =>
    setCheckedValues(
      checked ? enabledOptions.map((option) => option.value) : [],
    );
  // Discard stale uncontrolled state before rendering a disabled field.
  if (internalOpen && disabled) setInternalOpen(false);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered =
    searchable || headerType === "search"
      ? options.filter((option) => {
          const text = (
            option.label +
            " " +
            (option.searchText || "")
          ).toLowerCase();
          return terms.every((term) => text.includes(term));
        })
      : options;
  const visible = searchable ? filtered.slice(0, visibleCount) : filtered;
  const current = value ?? selected;
  const root = useRef<HTMLDivElement>(null);
  const { ref: menuRef, host } = useFieldOverlay(
    open && display !== "list", root, "[data-zr-dropdown-trigger]", setOpen,
    portal, portalContainer, portalAlign, menuMinWidth,
  );
  // A controlled menu can mount later than the key event or move into a portal.
  // Wait for that commit instead of guessing when its options will be available.
  const pendingFocus = useRef<"first" | "last" | null>(null);
  const focusOption = (edge: "first" | "last") => {
    const options = menuRef.current?.querySelectorAll<HTMLElement>(
      '[role="option"]:not(:disabled):not([aria-disabled="true"])',
    );
    const target = options?.[edge === "last" ? options.length - 1 : 0];
    (target?.matches("button")
      ? target
      : target?.querySelector<HTMLElement>("input:not(:disabled),button:not(:disabled)")
    )?.focus();
  };
  useEffect(() => {
    if (!open || (!searchable && !pendingFocus.current)) return;
    const frame = requestAnimationFrame(() => {
      if (searchable) {
        menuRef.current?.querySelector<HTMLInputElement>('input[type="search"]')
          ?.focus({ preventScroll: true });
      } else if (pendingFocus.current) {
        focusOption(pendingFocus.current);
      }
      pendingFocus.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [open, searchable, host]);
  useEffect(() => {
    if (!open || display === "list") return;
    const close = (event: Event) => {
      if (
        !root.current?.contains(event.target as Node) &&
        !menuRef.current?.contains(event.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("pointerdown", close, true);
    document.addEventListener("focusin", close, true);
    return () => {
      document.removeEventListener("pointerdown", close, true);
      document.removeEventListener("focusin", close, true);
    };
  }, [open, display, controlledOpen, onOpenChange]);
  const choose = (next: string) => {
    if (disabled || options.find((option) => option.value === next)?.disabled)
      return;
    const selectedValue = toggleSelection && current === next ? "" : next;
    setSelected(selectedValue);
    onValueChange?.(selectedValue);
    setOpen(false);
    document.getElementById(`${id}-value`)?.closest("button")?.focus();
  };
  const labelId = label ? `${id}-label` : undefined;
  const valueId = `${id}-value`;
  const menu =
    open || display === "list" ? (
      <div
        ref={menuRef}
        id={`${id}-options`}
        role={searchable ? "dialog" : "listbox"}
        aria-label={searchable || display === "list" ? label || triggerLabel || placeholder : undefined}
        aria-labelledby={
          searchable || display === "list" ? undefined : (labelId ?? valueId)
        }
        className="zr-dropdown-options"
        data-searchable={searchable || undefined}
        data-scrollable={scrollable}
        data-portal={host ? true : undefined}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
            document.getElementById(`${id}-value`)?.closest("button")?.focus();
          }
          if (event.defaultPrevented) return;
          if (
            event.target instanceof HTMLInputElement &&
            event.target.type !== "checkbox"
          )
            return;
          if (
            searchable &&
            event.key === "End" &&
            visibleCount < filtered.length
          ) {
            event.preventDefault();
            setVisibleCount(filtered.length);
            requestAnimationFrame(() =>
              Array.from(
                menuRef.current?.querySelectorAll<HTMLElement>(
                  '[role="option"]',
                ) || [],
              )
                .at(-1)
                ?.focus(),
            );
            return;
          }
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            const buttons = [
              ...event.currentTarget.querySelectorAll<HTMLElement>(
                'button[role="option"]:not(:disabled),[role="option"] input:not(:disabled),[role="option"] button:not(:disabled)',
              ),
            ];
            const currentIndex = buttons.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            const index =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? buttons.length - 1
                  : (currentIndex +
                      (event.key === "ArrowDown" ? 1 : -1) +
                      buttons.length) %
                    buttons.length;
            buttons[index]?.focus();
          }
        }}
      >
        {searchable && (
          <div className="zr-dropdown-search">
            <SearchBar
              value={query}
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              clearable={false}
              onValueChange={(next) => {
                setQuery(next);
                setVisibleCount(60);
                const list =
                  menuRef.current?.querySelector<HTMLElement>(
                    "[data-zr-dropdown-results]",
                  );
                if (list) list.scrollTop = 0;
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  menuRef.current
                    ?.querySelector<HTMLButtonElement>('[role="option"]')
                    ?.focus();
                }
              }}
            />
          </div>
        )}
        {menuHeader && (
          <div className="zr-dropdown-menu-header" role="presentation">
            {menuHeader}
          </div>
        )}
        {headerType && (
          <div
            className="zr-dropdown-menu-header"
            data-type={headerType}
            role="presentation"
          >
            {headerType === "search" ? (
              <SearchBar
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholderProp ?? labels.search}
                value={query}
                onValueChange={setQuery}
                clearable={false}
              />
            ) : (
              <>
                <span>Header</span>
                {headerType === "action" ? (
                  <ActionButton disabled={disabled}>Action</ActionButton>
                ) : (
                  <SelectionControls
                    type="checkbox"
                    size="small"
                    labelTone="secondary"
                    reverse
                    label={labels.selectAll}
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
          data-zr-dropdown-results={searchable ? "" : undefined}
          className={searchable ? "zr-dropdown-results" : "zr-dropdown-option-items"}
          role={searchable ? "listbox" : "presentation"}
          aria-label={searchable ? label || triggerLabel || placeholder : undefined}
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
            const checkbox = option.variant === "checkbox";
            const checked = checkedValues.includes(option.value);
            return (
              <DropdownOptionItem
                key={option.value}
                label={option.label}
                completionPrefix={option.completionPrefix}
                variant={option.variant}
                startIcon={
                  checkbox || option.variant === "action"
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
                  onValueChange?.(next ? option.value : "");
                }}
              />
            );
          })}
        </div>
        {searchable && filtered.length === 0 && (
          <p className="zr-dropdown-empty">{labels.noIcons}</p>
        )}
        {!searchable && filtered.length === 0 && (
          <div className="zr-dropdown-no-data">
            <img
              src={embeddedSvg("/assets/zerone/playground/no-data.svg")}
              width={80}
              height={80}
              alt=""
            />
            <span>{labels.noData}</span>
          </div>
        )}
      </div>
    ) : null;
  return (
    <div
      ref={root}
      {...props}
      className={`zr-dropdown ${className}`}
      data-display={display}
      data-inverse={inverse || undefined}
      data-outline={(!inverse && outline) || undefined}
      data-field-content={fieldContent != null || undefined}
      data-open={open || undefined}
      data-size={size}
      data-status={status}
      data-clearable={(clearable && Boolean(current)) || undefined}
    >
      {display !== "list" && (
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
            data-zr-dropdown-trigger="" className="zr-dropdown-trigger"
            data-placeholder={
              (fieldContent == null &&
                !options.some((option) => option.value === current)) ||
              undefined
            }
            aria-label={triggerLabel}
            aria-labelledby={
              triggerLabel
                ? undefined
                : labelId
                  ? `${labelId} ${valueId}`
                  : valueId
            }
            aria-haspopup={searchable ? "dialog" : "listbox"}
            aria-expanded={open}
            aria-controls={open ? `${id}-options` : undefined}
            aria-describedby={helperText ? `${id}-help` : undefined}
            aria-invalid={status === "error" || undefined}
            disabled={disabled}
            onClick={() => {
              pendingFocus.current = null;
              setOpen(!open);
              if (!open) {
                setQuery("");
                setVisibleCount(60);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && open) {
                event.preventDefault();
                event.stopPropagation();
                setOpen(false);
              }
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const edge = event.key === "ArrowUp" ? "last" : "first";
                if (open) focusOption(edge);
                else {
                  pendingFocus.current = edge;
                  setOpen(true);
                }
              }
            }}
          >
            {startIcon}
            <span id={valueId}>
              {fieldContent ??
                options.find((option) => option.value === current)?.label ??
                placeholder}
            </span>
            <Icon name="dropdownCaret" size={20} />
          </button>
          {clearable && current && (
            <CloseButton
              size={20}
              className="zr-dropdown-clear"
              aria-label={labels.clearSelection}
              disabled={disabled}
              onClick={() => {
                setSelected(undefined);
                onValueChange?.("");
              }}
            />
          )}
          {helperText && <p id={`${id}-help`} className="zr-dropdown-help body-sm">{helperText}</p>}
        </>
      )}
      {host ? createPortal(menu, host) : menu}
    </div>
  );
}
