/** Shared by source components, Code recipes and imported documentation specimens. */
export const fieldDefaults = { placeholder: 'Enter', size: 'medium' as const };
export function specimenPlaceholder(value?: string) {
  return !value || value === 'Enter' || value === 'Lorem ipsum' ? fieldDefaults.placeholder : value;
}
