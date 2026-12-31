/** @jsxImportSource react */
import { useState, type HTMLAttributes, type ReactNode } from 'react';
import { Icon } from './Icon';
import { SelectionControls } from './SelectionControls';
import './TreeSelect.css';

export interface TreeSelectSupportItemProps extends HTMLAttributes<HTMLSpanElement> {
  type?: 'line' | 'arrow-down' | 'arrow-right' | 'checkbox' | 'icon';
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}

export function TreeSelectSupportItem({
  type = 'line',
  checked,
  defaultChecked = true,
  disabled,
  onCheckedChange,
  className = '',
  'aria-label': label = 'Select item',
  ...props
}: TreeSelectSupportItemProps) {
  const checkbox = type === 'checkbox';
  const caret = type === 'arrow-down' || type === 'arrow-right';

  return (
    <span
      {...props}
      className={`zr-tree-support-item ${className}`}
      data-type={type}
      aria-hidden={checkbox ? undefined : true}
    >
      {checkbox && (
        <SelectionControls
          type="checkbox"
          checked={checked}
          defaultChecked={defaultChecked}
          disabled={disabled}
          onCheckedChange={onCheckedChange}
          aria-label={label}
        />
      )}
      {caret && (
        <Icon
          name={type === 'arrow-down' ? 'caretDown' : 'caretRight'}
          size={12}
        />
      )}
      {type === 'icon' && (
        <Icon
          name="circle"
          size={20}
        />
      )}
    </span>
  );
}

export interface TreeNode {
  value: string;
  label: ReactNode;
  children?: TreeNode[];
  disabled?: boolean;
  displayLevel?: number;
}
export interface TreeSelectProps
  extends Omit<HTMLAttributes<HTMLUListElement>, 'defaultValue' | 'onChange'> {
  items: TreeNode[];
  value?: string[];
  defaultValue?: string[];
  expanded?: string[];
  defaultExpanded?: string[];
  checkable?: boolean;
  onValueChange?: (value: string[]) => void;
  onExpandedChange?: (expanded: string[]) => void;
}
export function TreeSelect({
  items,
  value,
  defaultValue = [],
  expanded,
  defaultExpanded = [],
  checkable = false,
  onValueChange,
  onExpandedChange,
  className = '',
  ...props
}: TreeSelectProps) {
  const [selected, setSelected] = useState(defaultValue),
    [unfolded, setUnfolded] = useState(defaultExpanded),
    active = value ?? selected,
    opens = expanded ?? unfolded;
  const change = (node: TreeNode, checked: boolean) => {
    const ids: string[] = [];
    const visit = (n: TreeNode) => {
      if (!n.disabled) ids.push(n.value);
      n.children?.forEach(visit);
    };
    visit(node);
    const next = checked
      ? [...new Set([...active, ...ids])]
      : active.filter((v) => !ids.includes(v));
    setSelected(next);
    onValueChange?.(next);
  };
  const toggle = (id: string) => {
    const next = opens.includes(id) ? opens.filter((v) => v !== id) : [...opens, id];
    setUnfolded(next);
    onExpandedChange?.(next);
  };
  const render = (nodes: TreeNode[], level = 1) =>
    nodes.map((node) => {
      const { value, label, children, disabled, displayLevel = level } = node;
      const open = opens.includes(value);
      const lineCount = Math.max(0, displayLevel - (children ? 1 : 0));
      const labelText = typeof label === 'string' ? label : 'item';
      const selected = active.includes(value);

      return (
        <li
          key={value}
          role="treeitem"
          aria-level={level}
          aria-expanded={children ? open : undefined}
          aria-selected={selected}
          data-tu-tree-node={value}
        >
          <div data-zr-tree-row="" className="zr-tree-row">
            {Array.from({ length: lineCount }, (_, index) => (
              <TreeSelectSupportItem
                key={index}
                type="line"
              />
            ))}
            {children && (
              <button
                type="button"
                data-tu-tree-toggle=""
                aria-label={`Toggle ${labelText}`}
                disabled={disabled}
                onClick={() => toggle(value)}
              >
                <TreeSelectSupportItem type={open ? 'arrow-down' : 'arrow-right'} />
              </button>
            )}
            {checkable && (
              <TreeSelectSupportItem
                type="checkbox"
                checked={selected}
                disabled={disabled}
                aria-label={`Select ${labelText}`}
                onCheckedChange={(checked) => change(node, checked)}
              />
            )}
            <button
              type="button"
              data-zr-tree-label="" className="zr-tree-label"
              disabled={disabled}
              onClick={() => (children ? toggle(value) : change(node, !selected))}
            >
              {label}
            </button>
          </div>
          {children && (
            <ul
              role="group"
              hidden={!open}
            >
              {render(children, level + 1)}
            </ul>
          )}
        </li>
      );
    });
  return (
    <ul
      {...props}
      className={`zr-tree ${className}`}
      role="tree"
      aria-label={props['aria-label'] || 'Tree selection'}
      data-tu-tree=""
      onKeyDown={(event) => {
        props.onKeyDown?.(event);
        if (
          event.defaultPrevented ||
          !['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)
        )
          return;
        const row = (event.target as Element).closest<HTMLElement>('[role=treeitem]');
        if (!row) return;
        event.preventDefault();
        const labels = [
            ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
              '[data-zr-tree-label]:not(:disabled)',
            ),
          ].filter((button) => !button.closest('[hidden]')),
          label = row.querySelector<HTMLButtonElement>(':scope > [data-zr-tree-row] > [data-zr-tree-label]'),
          at = labels.indexOf(label!),
          next =
            event.key === 'ArrowDown'
              ? Math.min(at + 1, labels.length - 1)
              : event.key === 'ArrowUp'
                ? Math.max(0, at - 1)
                : event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? labels.length - 1
                    : -1;
        if (next >= 0) {
          labels[next]?.focus();
          return;
        }
        const id = row.dataset.tuTreeNode!,
          children = row.querySelector<HTMLElement>(':scope > ul');
        if (event.key === 'ArrowRight' && children) {
          if (!opens.includes(id)) toggle(id);
          else children.querySelector<HTMLButtonElement>('[data-zr-tree-label]:not(:disabled)')?.focus();
        }
        if (event.key === 'ArrowLeft') {
          if (children && opens.includes(id)) toggle(id);
          else
            row.parentElement
              ?.closest('[role=treeitem]')
              ?.querySelector<HTMLButtonElement>(':scope > [data-zr-tree-row] > [data-zr-tree-label]')
              ?.focus();
        }
      }}
    >
      {render(items)}
    </ul>
  );
}
