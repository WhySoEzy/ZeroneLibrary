/** @jsxImportSource react */
import { useZeroneLabels } from './ZeroneLabels';
import { Fragment, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Dropdown } from './Dropdown';
import { Tooltip } from './Tooltip';
import { SmallHeader } from './SmallHeader';
import { Divider } from './Divider';
import { Badge } from './Badge';
import { Button } from './Button';
import { User } from './User';
import { Icon } from './Icon';
import { ThemeSwitcher, type ThemeMode } from './ThemeSwitcher';
import { BrandLogo } from './BrandLogo';
import { useFloatingLayer } from './FloatingLayer';
import './Sidebar.css';
export type SidebarTheme = ThemeMode;

interface SidebarThemeProps {
  /** The current theme from the app. */
  theme?: SidebarTheme;
  /** Requests a theme change. The app applies it. */
  onThemeChange?: (theme: SidebarTheme) => void;
}

export function SidebarFooter({
  type = 'theme',
  avatarSrc,
  theme,
  onThemeChange,
}: SidebarThemeProps & {
  type?: 'theme' | 'theme-button' | 'user-theme';
  avatarSrc?: string;
}) {
  const labels = useZeroneLabels();
  return (
    <div className="zr-sidebar-footer-specimen">
      {type === 'user-theme' && (
        <User
          name="User name"
          avatarSrc={avatarSrc}
          style={{ width: '100%' }}
        />
      )}
      <ThemeSwitcher
        className="zr-sidebar-footer"
        aria-label={labels.sidebarTheme}
        value={theme}
        onValueChange={onThemeChange}
        disabled={!theme || !onThemeChange}
      />
      {type === 'theme-button' && (
        <Button
          variant="outline"
          tone="neutral"
          size="medium"
          style={{ width: '100%' }}
        >
          Button
        </Button>
      )}
    </div>
  );
}

function SidebarFlyout({ children }: { children: ReactNode }) {
  const layer = useFloatingLayer(true, 'right', 0);
  return <div className="zr-sidebar-flyout" ref={layer} popover="manual">{children}</div>;
}

export interface SidebarItem {
  value: string;
  label: string;
  icon?: ReactNode;
  children?: SidebarItem[];
  badge?: ReactNode;
  tooltipOpen?: boolean;
  child?: boolean;
}
export interface SidebarGroup {
  label?: string;
  items: SidebarItem[];
}
export interface SidebarProps
  extends Omit<HTMLAttributes<HTMLElement>, 'defaultValue' | 'onChange'>, SidebarThemeProps {
  groups: SidebarGroup[];
  /** Brand content. Omit to show the default black tile with a white ring. */
  logo?: ReactNode;
  showHeader?: boolean;
  showFooter?: boolean;
  footer?: ReactNode;
  expandItems?: boolean;
  itemOnly?: boolean;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onCollapsedChange?: (collapsed: boolean) => void;
  onExpandedChange?: (values: string[]) => void;
}
export function Sidebar({
  groups,
  logo,
  showHeader = true,
  showFooter = false,
  footer,
  theme,
  onThemeChange,
  expandItems = false,
  itemOnly = false,
  collapsed,
  defaultCollapsed = false,
  value,
  defaultValue,
  onValueChange,
  onCollapsedChange,
  onExpandedChange,
  className = '',
  ...props
}: SidebarProps) {
  const labels = useZeroneLabels();
  const [compact, setCompact] = useState(defaultCollapsed),
    [selected, setSelected] = useState(defaultValue),
    [expanded, setExpanded] = useState<string[]>(
      expandItems
        ? groups.flatMap((g) => g.items.filter((i) => i.children).map((i) => i.value))
        : [],
    ),
    small = collapsed ?? compact,
    active = value ?? selected;
  const item = (entry: SidebarItem, nested = false) => {
    const open = expanded.includes(entry.value),
      child = nested || entry.child,
      hasChildren = !child && entry.children !== undefined;
    const toggle = (next: boolean) => {
      const values = next
        ? [...new Set([...expanded, entry.value])]
        : expanded.filter((value) => value !== entry.value);
      setExpanded(values);
      onExpandedChange?.(values);
    };
    return (
      <div
        key={entry.value}
        className="zr-sidebar-entry"
        onMouseEnter={() => {
          if (small && hasChildren) toggle(true);
        }}
        onMouseLeave={() => {
          if (small && hasChildren) toggle(false);
        }}
        onBlur={(event) => {
          if (small && hasChildren && !event.currentTarget.contains(event.relatedTarget)) toggle(false);
        }}
        onKeyDown={(event) => {
          if (small && hasChildren && open && event.key === 'Escape') {
            event.stopPropagation();
            event.currentTarget.querySelector<HTMLButtonElement>('[data-s-sidebar-item]')?.focus();
            toggle(false);
          }
        }}
      >
        <Tooltip
          content={entry.label}
          open={
            entry.tooltipOpen ??
            (small && !nested && !hasChildren && props['data-demo-state' as keyof typeof props] === 'hover'
              ? true
              : undefined)
          }
          side="right"
          closable={false}
          disabled={!small || hasChildren || nested}
          triggerClassName="zr-sidebar-item-tooltip"
          trigger={
            <button
              type="button"
              data-s-sidebar-item=""
              data-child-item={child || undefined}
              data-demo-state={
                entry.tooltipOpen
                  ? 'hover'
                  : itemOnly && !nested
                    ? props['data-demo-state' as keyof typeof props]
                    : undefined
              }
              aria-current={active === entry.value ? 'page' : undefined}
              aria-expanded={hasChildren ? open : undefined}
              aria-label={entry.label}
              onFocus={() => {
                if (small && hasChildren) toggle(true);
              }}
              onClick={() => {
                if (hasChildren) {
                  toggle(small || !open);
                  return;
                }
                setSelected(entry.value);
                onValueChange?.(entry.value);
              }}
            >
              {child ? (
                <span
                  className="zr-sidebar-child-guide"
                  aria-hidden="true"
                />
              ) : entry.icon === null ? null : (
                (entry.icon ?? (
                  <Icon
                    name="circle"
                    size={20}
                  />
                ))
              )}
              <span className="zr-sidebar-label">{entry.label}</span>
              {entry.badge != null && (
                <span className="zr-sidebar-badge">
                  {typeof entry.badge === 'number' ? <Badge count={entry.badge} /> : entry.badge}
                </span>
              )}
              {hasChildren && (
                <span className="zr-sidebar-caret">
                  <Icon
                    name="dropdownCaret"
                    size={20}
                  />
                </span>
              )}
            </button>
          }
        />
        {hasChildren && entry.children!.length > 0 && (
          <>
            <div
              className="zr-sidebar-submenu"
              hidden={!open}
            >
              {entry.children!.map((child) => item(child, true))}
            </div>
            {small && open && (
              <SidebarFlyout>
                <Dropdown
                  display="list"
                  label={labels.submenu(entry.label)}
                  options={entry.children!.map((child) => ({
                    value: child.value,
                    label: child.label,
                  }))}
                  value={active}
                  onValueChange={(next) => {
                    setSelected(next);
                    onValueChange?.(next);
                    toggle(false);
                  }}
                />
              </SidebarFlyout>
            )}
          </>
        )}
      </div>
    );
  };
  return (
    <nav
      {...props}
      className={`zr-sidebar ${className}`}
      aria-label={props['aria-label'] || labels.sidebar}
      data-s-sidebar=""
      data-item-only={itemOnly || undefined}
      data-collapsed={small}
    >
      {showHeader && (
        <header>
          <span
            className="zr-sidebar-logo"
            data-sample-logo={logo == null ? '' : undefined}
          >
            {logo ?? <BrandLogo />}
          </span>
          <button
            type="button"
            aria-label={small ? labels.expandSidebar : labels.collapseSidebar}
            data-s-sidebar-toggle=""
            onClick={() => {
              setCompact(!small);
              onCollapsedChange?.(!small);
            }}
          >
            <Icon
              name={small ? 'sidebarExpand' : 'sidebarCollapse'}
              size={24}
            />
          </button>
        </header>
      )}
      <div className="zr-sidebar-body">
        {groups.map((group, i) => (
          <Fragment key={i}>
            {i > 0 && <Divider weight="thin" length="100%" className="zr-sidebar-divider" />}
            <section>
              {group.label && !small && (
                <SmallHeader label={group.label} uppercase className="zr-sidebar-heading" />
              )}
              <div className="zr-sidebar-menu">{group.items.map((entry) => item(entry))}</div>
            </section>
          </Fragment>
        ))}
      </div>
      {footer ? (
        <div className="zr-sidebar-custom-footer">{footer}</div>
      ) : (
        showFooter && (small ? (
          <div className="zr-sidebar-compact-footer">
            <ThemeSwitcher
              aria-label={labels.sidebarTheme}
              className="zr-sidebar-footer"
              compact
              value={theme}
              onValueChange={onThemeChange}
              disabled={!theme || !onThemeChange}
            />
          </div>
        ) : (
          <SidebarFooter theme={theme} onThemeChange={onThemeChange} />
        ))
      )}
    </nav>
  );
}
