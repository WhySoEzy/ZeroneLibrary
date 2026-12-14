/** @jsxImportSource react */
import { useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { Dropdown } from './Dropdown';
import { Tooltip } from './Tooltip';
import { SmallHeader } from './SmallHeader';
import { Divider } from './Divider';
import { Badge } from './Badge';
import { Button } from './Button';
import { User } from './User';
import { Icon } from './Icon';
import { LucideIcon } from './LucideIcon';
import { SegmentedControls } from './SegmentedControls';
import { BrandLogo } from './BrandLogo';
import './Sidebar.css';
const themeOptions = [
  {
    value: 'light',
    label: (
      <>
        <LucideIcon
          name="Sun"
          size={16}
        />
        <span>Light</span>
      </>
    ),
  },
  {
    value: 'dark',
    label: (
      <>
        <LucideIcon
          name="Moon"
          size={16}
        />
        <span>Dark</span>
      </>
    ),
  },
];

export type SidebarTheme = 'light' | 'dark';

interface SidebarThemeProps {
  /** The current theme from the app. */
  theme?: SidebarTheme;
  /** Requests a theme change. The app applies it. */
  onThemeChange?: (theme: SidebarTheme) => void;
}

function SidebarThemeControl({
  theme,
  onThemeChange,
  className,
  style,
}: SidebarThemeProps & { className?: string; style?: CSSProperties }) {
  return (
    <SegmentedControls
      aria-label="Sidebar theme"
      className={className}
      shape="pill"
      items={themeOptions}
      value={theme ?? ''}
      disabled={!theme || !onThemeChange}
      onValueChange={(value) => {
        if (value === 'light' || value === 'dark') onThemeChange?.(value);
      }}
      style={style}
    />
  );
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
  return (
    <div className="sidebar-footer-specimen">
      {type === 'user-theme' && (
        <User
          name="User name"
          avatarSrc={avatarSrc}
          style={{ width: '100%' }}
        />
      )}
      <SidebarThemeControl theme={theme} onThemeChange={onThemeChange} style={{ width: '100%' }} />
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
        className="sidebar-entry"
        onMouseEnter={() => {
          if (small && hasChildren) toggle(true);
        }}
        onMouseLeave={() => {
          if (small && hasChildren) toggle(false);
        }}
        onBlur={(event) => {
          if (small && !event.currentTarget.contains(event.relatedTarget)) toggle(false);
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
          disabled={!small || hasChildren}
          triggerClassName="sidebar-item-tooltip"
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
                  className="sidebar-child-guide"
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
              <span className="sidebar-label">{entry.label}</span>
              {entry.badge != null && (
                <span className="sidebar-badge">
                  {typeof entry.badge === 'number' ? <Badge count={entry.badge} /> : entry.badge}
                </span>
              )}
              {hasChildren && (
                <span className="sidebar-caret">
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
              className="sidebar-submenu"
              hidden={!open}
            >
              {entry.children!.map((child) => item(child, true))}
            </div>
            <div
              className="sidebar-flyout"
              hidden={!open}
            >
              <Dropdown
                display="list"
                label={entry.label + ' submenu'}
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
            </div>
          </>
        )}
      </div>
    );
  };
  return (
    <nav
      {...props}
      className={`sidebar ${className}`}
      aria-label={props['aria-label'] || 'Sample sidebar'}
      data-s-sidebar=""
      data-item-only={itemOnly || undefined}
      data-collapsed={small}
    >
      {showHeader && (
        <header>
          <span
            className="sidebar-logo"
            data-sample-logo={logo == null ? '' : undefined}
          >
            {logo ?? <BrandLogo />}
          </span>
          <button
            type="button"
            aria-label={small ? 'Expand sidebar' : 'Collapse sidebar'}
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
      {groups.map((group, i) => (
        <section key={i}>
          {i > 0 && (
            <Divider
              weight="thin"
              length="100%"
              className="sidebar-divider"
            />
          )}
          {group.label && (
            <SmallHeader
              label={group.label}
              uppercase
              className="sidebar-heading"
            />
          )}
          {group.items.map((entry) => item(entry))}
        </section>
      ))}
      {footer ? (
        <div className="sidebar-custom-footer">{footer}</div>
      ) : (
        showFooter && (
          <SidebarThemeControl className="sidebar-footer" theme={theme} onThemeChange={onThemeChange} />
        )
      )}
    </nav>
  );
}
