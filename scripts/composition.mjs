// Shared by the catalog, skill recipes, installation hints and UI diagnostics.
// One reviewed entry per public module. Additional Group exports share the same install.
export const groups = {
  accordion: {
    parent: 'AccordionGroup',
    direct: true,
    gap: '--space-gap-16',
    mode: 'single',
    options: ['multiple', 'expandHitArea'],
  },
  button: {
    parent: 'ButtonGroup',
    direct: true,
    gap: '--space-gap-12',
    options: ['joined', 'wrap', 'fullWidth', 'direction'],
  },
  'selection-controls': {
    parent: 'SelectionGroup',
    direct: true,
    gap: '--space-gap-12',
    options: ['legend', 'name', 'direction'],
  },
};
const options = '[{value:"a",label:"First"},{value:"b",label:"Second"}]';
export const recipes = {
  accordion: [
    'Use multiple for independent expansion. In a card with --space-inset-20 horizontal padding, use <AccordionGroup expandHitArea> to extend clicks into the empty side gutters. Keep the padding on the card only. Header text, icons, dividers and content stay aligned. Omit expandHitArea when there is no free space on either side, including nested lists.',
    '<AccordionGroup expandHitArea><Accordion title="Delivery">Two days</Accordion><Accordion title="Returns">30 days</Accordion></AccordionGroup>',
  ],
  'action-button': [
    'Name icon-only actions and preserve their hit target.',
    '<ActionButton>Edit</ActionButton>',
  ],
  alert: [
    'Use tone for meaning and include a readable message.',
    '<Alert title="Saved">Your changes are ready.</Alert>',
  ],
  'app-bar-header': ['Use leading and trailing slots for actions.', '<AppBarHeader title="Orders" />'],
  'app-navbar': [
    'Supply items with icons and labels. Sync the selected value with navigation.',
    '<AppNavbar items={[{value:"home",label:"Home",icon:<LucideIcon name="Home" />}]} />',
  ],
  avatar: [
    'Provide meaningful alt text or empty alt beside an identical name.',
    '<Avatar initials="AN" alt="An Nguyen" />',
  ],
  badge: ['Use counts or notification dots. Use Tag for status text.', '<Badge count={3} />'],
  'bottom-sheet': [
    'Use one backdrop and focus owner. Test dismissal on touch.',
    '<BottomSheet title="Filters">Filters</BottomSheet>',
  ],
  'brand-logo': ['Keep the intrinsic aspect ratio.', '<BrandLogo />'],
  breadcrumb: [
    'Supply ordered navigation items and mark the current destination.',
    '<Breadcrumb items={[{label:"Orders"},{label:"Details"}]} />',
  ],
  button: [
    'Give icon-only buttons an accessible name. Keep standard foreground tokens.',
    '<Button size="medium" variant="solid">Continue</Button>',
  ],
  'button-group': [
    'Pass buttons directly. Use joined only for a connected set.',
    '<ButtonGroup><Button>Cancel</Button><Button>Save</Button></ButtonGroup>',
  ],
  calendar: ['Keep month and date values consistent. Use DatePicker for a popup.', '<Calendar />'],
  'calendar-cell': ['Use Calendar for a complete date grid.', '<CalendarCell>14</CalendarCell>'],
  chart: [
    'Set the scale and unit. Use raw for counts and percent for ratios.',
    '<Chart variant="bar" responsive height={220} valueFormat="raw" data={[{label:"Mon",value:60}]} />',
  ],
  'close-button': [
    'Provide a target-specific accessible name and dismissal handler.',
    '<CloseButton aria-label="Close filters" />',
  ],
  'combo-field': [
    'Use prefixOptions for selectable prefixes. Verify the popup inside dialogs.',
    '<ComboField label="Amount" prefix="USD" />',
  ],
  'date-field': [
    'Connect onCalendarClick or use DatePicker for an integrated calendar.',
    '<DateField label="Due date" onCalendarClick={() => {}} />',
  ],
  'date-picker': [
    'Use the integrated calendar. Keep popup hosts inside active dialogs.',
    '<DatePicker label="Due date" />',
  ],
  divider: ['Let a single layer own separation and surrounding space.', '<Divider />'],
  drawer: [
    'Use for supplementary panels. Keep workspace navigation in Sidebar.',
    '<Drawer title="Filters">Filters</Drawer>',
  ],
  dropdown: [
    'Use inverse on muted surfaces. Check scrolling and placement near viewport edges.',
    '<Dropdown label="Team" options={' + options + '} />',
  ],
  dropzone: [
    'Provide a keyboard alternative to file dragging. Verify accept and size feedback.',
    '<Dropzone />',
  ],
  'export-button': [
    'Connect the export action to real file generation.',
    '<ExportButton>Export</ExportButton>',
  ],
  'file-attachment': [
    'Connect removal and show the actual file name.',
    '<FileAttachment fileName="Report.pdf" />',
  ],
  icon: ['Use a built-in alias. Label the enclosing interactive control.', '<Icon name="dateCalendar" />'],
  indicator: ['Keep count and selection synchronized with the slides.', '<Indicator count={3} />'],
  'inline-content': [
    'Use the icon slot and check wrapping with long text.',
    '<InlineContent>Details</InlineContent>',
  ],
  'input-stepper': [
    'Set bounds and step. Verify keyboard and button changes.',
    '<InputStepper min={0} max={10} />',
  ],
  label: [
    'Connect htmlFor to the input id. Avoid duplicating built-in labels.',
    '<Label htmlFor="reference">Reference</Label>',
  ],
  'language-switcher': ['Connect locale changes to translated content.', '<LanguageSwitcher />'],
  loading: ['Name the operation and avoid repeated announcements.', '<Loading label="Loading orders" />'],
  'lucide-icon': ['Use a supported icon name. Label the parent action.', '<LucideIcon name="Calendar" />'],
  modal: [
    'Use the footer slot for actions. Keep a single dialog and backdrop owner.',
    '<Modal title="Confirm" footer={<Button>Save</Button>}>Save changes?</Modal>',
  ],
  'page-controls': ['Synchronize count and index with the visible page.', '<PageControls count={4} />'],
  pagination: ['Reset the page when filters change.', '<Pagination pageCount={6} />'],
  pin: ['Use one PIN component per code. Exercise paste and deletion.', '<PIN length={6} />'],
  'progress-bar': [
    'Check the parent width and pass a matching value and maximum.',
    '<ProgressBar label="Weekly goal" value={22} max={25} />',
  ],
  'progress-step': [
    'Provide ordered steps. Check narrow screens and long labels.',
    '<ProgressStep items={[{label:"Start"},{label:"Finish"}]} />',
  ],
  'progress-upload': [
    'Bind progress to upload state and connect cancellation.',
    '<ProgressUpload label="Report.pdf" value={40} />',
  ],
  'search-bar': [
    'Connect filtering and reset stale results on clear.',
    '<SearchBar aria-label="Find orders" />',
  ],
  'segmented-controls': [
    'Use items for mutually exclusive views. Keep values unique.',
    '<SegmentedControls items={' + options + '} />',
  ],
  'selection-controls': [
    'Use one fieldset per question. Give radios distinct values and one name.',
    '<SelectionGroup legend="Delivery" name="delivery"><SelectionControls value="a" label="Standard" /><SelectionControls value="b" label="Express" /></SelectionGroup>',
  ],
  sidebar: [
    'Use groups directly at every breakpoint. Check the rail and footer widths.',
    '<Sidebar groups={[{items:[{label:"Home",value:"home"}]}]} />',
  ],
  'skeleton-loading': ['Match the final layout and remove on completion.', '<SkeletonLoading lines={3} />'],
  slider: ['Provide accessible labels and bounds. Test arrow keys.', '<Slider min={0} max={100} />'],
  'small-header': ['Use the action slot for a secondary action.', '<SmallHeader label="Recent orders" />'],
  'star-rating': [
    'Use readOnly for display. Expose a meaningful rating label.',
    '<StarRating value={4} readOnly />',
  ],
  tab: [
    'Use one items array. Synchronize the active panel with its value.',
    '<Tab items={' + options + '} />',
  ],
  table: [
    'Use columns and rows. Confine scrolling to the table on narrow screens.',
    '<Table columns={[{key:"name",title:"Name"}]} rows={[]} />',
  ],
  'table-cell': [
    'Prefer the table column renderer. Keep status styles consistent.',
    '<TableCell text="Order" />',
  ],
  tag: ['Use the same shape for statuses in a set.', '<Tag>Pending</Tag>'],
  'text-area': [
    'Use built-in labeling and helper slots. Check focus and error states.',
    '<TextArea label="Notes" />',
  ],
  'text-input': [
    'Use built-in control styling. Check for a second focus ring. Supply a label, aria-label or aria-labelledby.',
    '<TextInput label="Name" />',
  ],
  'theme-switcher': [
    'Bind to the actual theme and use compact mode on a collapsed rail.',
    '<ThemeSwitcher />',
  ],
  toast: ['Announce feedback once and provide enough time to read it.', '<Toast message="Saved" />'],
  tooltip: [
    'Use a focusable trigger. Check both keyboard and pointer access.',
    '<Tooltip content="More information" trigger={<button>Help</button>} />',
  ],
  'tree-select': ['Use nested items and stable unique values.', '<TreeSelect items={' + options + '} />'],
  upload: ['Connect file handling and validation. Use Dropzone for a drop surface.', '<Upload />'],
  user: ['Use built-in avatar and description slots.', '<User name="An Nguyen" />'],
};
