/** @jsxImportSource react */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { fieldDefaults } from './FieldDefaults';

const english = {
  light: 'Light',
  dark: 'Dark',
  colorTheme: 'Color theme',
  sidebar: 'Sample sidebar',
  sidebarTheme: 'Sidebar theme',
  collapseSidebar: 'Collapse sidebar',
  expandSidebar: 'Expand sidebar',
  submenu: (name: string) => `${name} submenu`,
  close: 'Close',
  closeAlert: 'Close alert',
  closeBottomSheet: 'Close bottom sheet',
  closeDrawer: 'Close drawer',
  closeModal: 'Close modal',
  closeNotification: 'Close notification',
  closeTooltip: 'Close tooltip',
  modalFooter: 'Modal footer',
  statusMessage: 'Status message',
  dialog: 'Dialog',
  search: 'Search',
  clearSearch: 'Clear search',
  searchOptions: 'Search options',
  select: 'Select',
  selectAll: 'Select all',
  clearSelection: 'Clear selection',
  noIcons: 'No icons found',
  noData: 'No data',
  remove: (label: string) => `Remove ${label}`,
  choosePrefix: 'Choose prefix',
  inputPlaceholder: fieldDefaults.placeholder,
  clearInput: 'Clear input',
  moreInformation: 'More information',
  success: 'Success',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  datePlaceholder: 'DD/MM/YYYY',
  endDate: (name: string) => `${name || 'Date'}, end date`,
  openCalendar: 'Open calendar',
  previousMonth: 'Previous month',
  chooseMonthYear: 'Choose month and year',
  nextMonth: 'Next month',
  month: 'Month',
  year: 'Year',
  today: 'Today',
  dataTable: 'Data table',
  selectAllRows: 'Select all rows',
  selectRow: (id: string) => `Select row ${id}`,
};

export type ZeroneLabels = Readonly<typeof english>;
const LabelsContext = createContext<ZeroneLabels>(english);

export function useZeroneLabels() {
  return useContext(LabelsContext);
}

/** Optional app or subtree translations. Explicit component props take precedence. */
export function ZeroneLabelsProvider({
  labels,
  children,
}: {
  labels: Partial<ZeroneLabels>;
  children: ReactNode;
}) {
  const parent = useZeroneLabels();
  const value = useMemo(() => {
    const overrides = Object.entries(labels).filter(([, entry]) => entry !== undefined);
    return { ...parent, ...Object.fromEntries(overrides) };
  }, [parent, labels]);
  return <LabelsContext.Provider value={value}>{children}</LabelsContext.Provider>;
}
