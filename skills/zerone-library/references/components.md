# Component library

<!-- Generated from edition source by npm run generate:skill. -->

Use the CLI name with `zerone add`. Icon and LucideIcon are utility modules without a sibling CSS file. Use ZeroneIcon from LucideIconBase.tsx with named lucide-react imports; LucideIcon is the legacy name-based renderer. Find the React module in your installed edition. Inspect its exported types and defaults for props and variants, and its stylesheet for state selectors. Direct sibling imports below include type imports. Trace transitive imports when copying individual components.

Read [Component usage](component-usage.md) for anatomy, selection, patterns, and an implementation example.

## 2.0

| CLI name | Module | Component exports | Direct sibling imports |
| --- | --- | --- | --- |
| `accordion` | `Accordion.tsx` | AccordionGroup, Accordion | GroupChecks, Icon |
| `action-button` | `ActionButton.tsx` | ActionButton | — |
| `alert` | `Alert.tsx` | Alert | CloseButton, Icon, ZeroneLabels |
| `app-bar-header` | `AppBarHeader.tsx` | AppBarHeader | Icon |
| `app-navbar` | `AppNavbar.tsx` | AppNavbar | ComponentState |
| `avatar` | `Avatar.tsx` | Avatar, AvatarGroup | Badge |
| `badge` | `Badge.tsx` | Badge | — |
| `bottom-sheet` | `BottomSheet.tsx` | BottomSheetSkeleton, BottomSheet | CloseButton, Divider, SkeletonContent, ZeroneLabels |
| `brand-logo` | `BrandLogo.tsx` | BrandLogo | EmbeddedSvg |
| `breadcrumb` | `Breadcrumb.tsx` | Breadcrumb | Divider |
| `button` | `Button.tsx` | Button | — |
| `button-group` | `ButtonGroup.tsx` | ButtonGroup | — |
| `calendar` | `Calendar.tsx` | Calendar | Button, CalendarCell, CalendarModel, Icon, ZeroneLabels |
| `calendar-cell` | `CalendarCell.tsx` | CalendarCell | — |
| `chart` | `Chart.tsx` | Chart | — |
| `close-button` | `CloseButton.tsx` | CloseButton | Icon, ZeroneLabels |
| `combo-field` | `ComboField.tsx` | ComboField | ClearTextControl, CloseButton, Divider, Dropdown, Icon, Label, ZeroneLabels |
| `date-field` | `DateField.tsx` | DateField | Icon, Label, ZeroneLabels |
| `date-picker` | `DatePicker.tsx` | DatePicker | Calendar, CalendarModel, DateField, FloatingLayer |
| `divider` | `Divider.tsx` | Divider | LucideIconBase |
| `drawer` | `Drawer.tsx` | Drawer | CloseButton, SkeletonContent, ZeroneLabels |
| `dropdown` | `Dropdown.tsx` | DropdownOptionItem, DropdownDynamicContent, Dropdown | ActionButton, CloseButton, EmbeddedSvg, FloatingLayer, Icon, InlineContent, Label, LucideIconBase, SearchBar, SelectionControls, Tag, ZeroneLabels |
| `dropzone` | `Dropzone.tsx` | Dropzone | Button, EmbeddedSvg, FileAttachment, Icon, ProgressBar |
| `export-button` | `ExportButton.tsx` | ExportButton | FileIcon |
| `file-attachment` | `FileAttachment.tsx` | FileAttachment | CloseButton, FileIcon, Icon |
| `icon` | `Icon.tsx` | Icon | EmbeddedSvg, LucideIconBase |
| `indicator` | `Indicator.tsx` | Indicator | — |
| `inline-content` | `InlineContent.tsx` | InlineContent | — |
| `input-stepper` | `InputStepper.tsx` | InputStepper | Button, Icon |
| `label` | `Label.tsx` | Label | Icon, Tooltip, ZeroneLabels |
| `language-switcher` | `LanguageSwitcher.tsx` | LanguageSwitcher | EmbeddedSvg, SegmentedControls |
| `loading` | `Loading.tsx` | Loading | — |
| `lucide-icon` | `LucideIcon.tsx` | LucideIcon | LucideFallback, LucideIconBase |
| `modal` | `Modal.tsx` | Modal | CloseButton, ZeroneLabels |
| `pin` | `PIN.tsx` | PIN | — |
| `page-controls` | `PageControls.tsx` | PageControls | Button, Icon, Indicator |
| `pagination` | `Pagination.tsx` | PaginationItem, Pagination | Dropdown, Icon |
| `progress-bar` | `ProgressBar.tsx` | ProgressBar | ProgressValue |
| `progress-step` | `ProgressStep.tsx` | ProgressStep | Icon |
| `progress-upload` | `ProgressUpload.tsx` | ProgressUpload | CloseButton, Icon, ProgressBar, ProgressValue |
| `search-bar` | `SearchBar.tsx` | SearchBar | ClearTextControl, CloseButton, Icon, ZeroneLabels |
| `segmented-controls` | `SegmentedControls.tsx` | SegmentedControls | — |
| `selection-controls` | `SelectionControls.tsx` | SelectionGroup, SelectionControls | GroupChecks |
| `sidebar` | `Sidebar.tsx` | SidebarFooter, Sidebar | Badge, BrandLogo, Button, Divider, Dropdown, FloatingLayer, Icon, SmallHeader, ThemeSwitcher, Tooltip, User, ZeroneLabels |
| `skeleton-loading` | `SkeletonLoading.tsx` | SkeletonLoading | — |
| `slider` | `Slider.tsx` | SliderThumb, Slider | Tooltip |
| `small-header` | `SmallHeader.tsx` | SmallHeader | ActionButton |
| `star-rating` | `StarRating.tsx` | StarRating | ComponentState, SAssets |
| `tab` | `Tab.tsx` | Tab | CloseButton |
| `table` | `Table.tsx` | Table | SelectionControls, TableCell, ZeroneLabels |
| `table-cell` | `TableCell.tsx` | TableCell | ActionButton, Avatar, Icon, SelectionControls, SkeletonLoading, Tag, TextInput |
| `tag` | `Tag.tsx` | Tag | Avatar, CloseButton, ComponentState |
| `text-area` | `TextArea.tsx` | TextArea | ClearTextControl, CloseButton, Label, ZeroneLabels |
| `text-input` | `TextInput.tsx` | TextInput | ClearTextControl, CloseButton, Icon, Label, ZeroneLabels |
| `theme-switcher` | `ThemeSwitcher.tsx` | ThemeSwitcher | EmbeddedSvg, SegmentedControls, ZeroneLabels |
| `toast` | `Toast.tsx` | Toast | ActionButton, CloseButton, Divider, Icon, ZeroneLabels |
| `tooltip` | `Tooltip.tsx` | Tooltip | CloseButton, FloatingLayer, TUAssets, ZeroneLabels |
| `tree-select` | `TreeSelect.tsx` | TreeSelectSupportItem, TreeSelect | Icon, SelectionControls |
| `upload` | `Upload.tsx` | Upload | Dropzone, Icon, ProgressBar |
| `user` | `User.tsx` | User | Avatar, Icon |

## 2.0 Lite

| CLI name | Module | Component exports | Direct sibling imports |
| --- | --- | --- | --- |
| `accordion` | `Accordion.tsx` | AccordionGroup, Accordion | GroupChecks, Icon |
| `action-button` | `ActionButton.tsx` | ActionButton | — |
| `alert` | `Alert.tsx` | Alert | CloseButton, Icon, ZeroneLabels |
| `app-bar-header` | `AppBarHeader.tsx` | AppBarHeader | Icon |
| `app-navbar` | `AppNavbar.tsx` | AppNavbar | ComponentState |
| `avatar` | `Avatar.tsx` | Avatar, AvatarGroup | Badge |
| `badge` | `Badge.tsx` | Badge | — |
| `bottom-sheet` | `BottomSheet.tsx` | BottomSheetSkeleton, BottomSheet | CloseButton, Divider, SkeletonContent, ZeroneLabels |
| `brand-logo` | `BrandLogo.tsx` | BrandLogo | EmbeddedSvg |
| `breadcrumb` | `Breadcrumb.tsx` | Breadcrumb | Divider |
| `button` | `Button.tsx` | Button | — |
| `button-group` | `ButtonGroup.tsx` | ButtonGroup | — |
| `calendar` | `Calendar.tsx` | Calendar | Button, CalendarCell, CalendarModel, Icon, ZeroneLabels |
| `calendar-cell` | `CalendarCell.tsx` | CalendarCell | — |
| `chart` | `Chart.tsx` | Chart | — |
| `close-button` | `CloseButton.tsx` | CloseButton | Icon, ZeroneLabels |
| `combo-field` | `ComboField.tsx` | ComboField | ClearTextControl, CloseButton, Divider, Dropdown, Icon, Label, ZeroneLabels |
| `date-field` | `DateField.tsx` | DateField | Icon, Label, ZeroneLabels |
| `date-picker` | `DatePicker.tsx` | DatePicker | Calendar, CalendarModel, DateField, FloatingLayer |
| `divider` | `Divider.tsx` | Divider | LucideIconBase |
| `drawer` | `Drawer.tsx` | Drawer | CloseButton, SkeletonContent, ZeroneLabels |
| `dropdown` | `Dropdown.tsx` | DropdownOptionItem, DropdownDynamicContent, Dropdown | ActionButton, CloseButton, EmbeddedSvg, FloatingLayer, Icon, InlineContent, Label, LucideIconBase, SearchBar, SelectionControls, Tag, ZeroneLabels |
| `dropzone` | `Dropzone.tsx` | Dropzone | Button, EmbeddedSvg, FileAttachment, Icon, ProgressBar |
| `export-button` | `ExportButton.tsx` | ExportButton | FileIcon |
| `file-attachment` | `FileAttachment.tsx` | FileAttachment | CloseButton, FileIcon, Icon |
| `icon` | `Icon.tsx` | Icon | EmbeddedSvg, LucideIconBase |
| `indicator` | `Indicator.tsx` | Indicator | — |
| `inline-content` | `InlineContent.tsx` | InlineContent | — |
| `input-stepper` | `InputStepper.tsx` | InputStepper | Button, Icon |
| `label` | `Label.tsx` | Label | Icon, Tooltip, ZeroneLabels |
| `language-switcher` | `LanguageSwitcher.tsx` | LanguageSwitcher | EmbeddedSvg, SegmentedControls |
| `loading` | `Loading.tsx` | Loading | — |
| `lucide-icon` | `LucideIcon.tsx` | LucideIcon | LucideFallback, LucideIconBase |
| `modal` | `Modal.tsx` | Modal | CloseButton, ZeroneLabels |
| `pin` | `PIN.tsx` | PIN | — |
| `page-controls` | `PageControls.tsx` | PageControls | Button, Icon, Indicator |
| `pagination` | `Pagination.tsx` | PaginationItem, Pagination | Dropdown, Icon |
| `progress-bar` | `ProgressBar.tsx` | ProgressBar | ProgressValue |
| `progress-step` | `ProgressStep.tsx` | ProgressStep | Icon |
| `progress-upload` | `ProgressUpload.tsx` | ProgressUpload | CloseButton, Icon, ProgressBar, ProgressValue |
| `search-bar` | `SearchBar.tsx` | SearchBar | ClearTextControl, CloseButton, Icon, ZeroneLabels |
| `segmented-controls` | `SegmentedControls.tsx` | SegmentedControls | — |
| `selection-controls` | `SelectionControls.tsx` | SelectionGroup, SelectionControls | GroupChecks |
| `sidebar` | `Sidebar.tsx` | SidebarFooter, Sidebar | Badge, BrandLogo, Button, Divider, Dropdown, FloatingLayer, Icon, SmallHeader, ThemeSwitcher, Tooltip, User, ZeroneLabels |
| `skeleton-loading` | `SkeletonLoading.tsx` | SkeletonLoading | — |
| `slider` | `Slider.tsx` | SliderThumb, Slider | Tooltip |
| `small-header` | `SmallHeader.tsx` | SmallHeader | ActionButton |
| `star-rating` | `StarRating.tsx` | StarRating | ComponentState, SAssets |
| `tab` | `Tab.tsx` | Tab | CloseButton |
| `table` | `Table.tsx` | Table | SelectionControls, TableCell, ZeroneLabels |
| `table-cell` | `TableCell.tsx` | TableCell | ActionButton, Avatar, Icon, SelectionControls, SkeletonLoading, Tag, TextInput |
| `tag` | `Tag.tsx` | Tag | Avatar, CloseButton, ComponentState |
| `text-area` | `TextArea.tsx` | TextArea | ClearTextControl, CloseButton, Label, ZeroneLabels |
| `text-input` | `TextInput.tsx` | TextInput | ClearTextControl, CloseButton, Icon, Label, ZeroneLabels |
| `theme-switcher` | `ThemeSwitcher.tsx` | ThemeSwitcher | EmbeddedSvg, SegmentedControls, ZeroneLabels |
| `toast` | `Toast.tsx` | Toast | ActionButton, CloseButton, Divider, Icon, ZeroneLabels |
| `tooltip` | `Tooltip.tsx` | Tooltip | CloseButton, FloatingLayer, TUAssets, ZeroneLabels |
| `tree-select` | `TreeSelect.tsx` | TreeSelectSupportItem, TreeSelect | Icon, SelectionControls |
| `upload` | `Upload.tsx` | Upload | Dropzone, Icon, ProgressBar |
| `user` | `User.tsx` | User | Avatar, Icon |
