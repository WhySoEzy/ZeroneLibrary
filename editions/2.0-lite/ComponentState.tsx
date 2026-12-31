/** State transitions shared by React components and static documentation demos. */
export function nextNavigationValue(current: string | undefined, value: string, itemOnly = false) {
  return itemOnly && current === value ? '' : value;
}
export function ratingAtPointer(index: number, offset: number, width: number, allowHalf = true) {
  return index + (allowHalf && offset < width / 2 ? 0.5 : 1);
}
export function nextSelected(selected: boolean) {
  return !selected;
}
