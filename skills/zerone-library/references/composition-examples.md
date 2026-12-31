# Compose product UI with Zerone library

Use these as examples for both editions. Confirm the local props first. Each snippet is a separate file under `src/`. Replace `./zerone` with the component path relative to that file as reported by `status`. For a selective app add only missing modules using [the installed edition](component-usage.md#add-a-missing-component). Import the two stylesheets once as shown in [setup](setup-and-theming.md#render-a-first-component).

## Controlled form

Use `text-input`, `dropdown` and `button`. Put the form on a primary surface. On a grey surface pass `inverse` to both fields if they blend into it. Keep submission, pending state and data ownership in the app.

```tsx
import { useState } from 'react';
import { Button } from './zerone/Button';
import { TextInput } from './zerone/TextInput';
import { Dropdown } from './zerone/Dropdown';

export function CourseForm({ save, pending }: {
  save: (title: string, level: string) => void;
  pending: boolean;
}) {
  const [title, setTitle] = useState('');
  const [level, setLevel] = useState('beginner');
  return (
    <form className="course-form" onSubmit={event => {
      event.preventDefault();
      if (!pending && title.trim() && level) save(title.trim(), level);
    }}>
      <TextInput label="Course title" placeholder="Enter a title" required
        value={title} onChange={event => setTitle(event.currentTarget.value)} />
      <Dropdown label="Level" value={level} onValueChange={setLevel}
        options={[
          { label: 'Beginner', value: 'beginner' },
          { label: 'Advanced', value: 'advanced' },
        ]} />
      <Button type="submit" disabled={pending || !title.trim() || !level}>
        {pending ? 'Saving…' : 'Save course'}
      </Button>
    </form>
  );
}
```

Keep changes scoped to the product wrapper in the app stylesheet, loaded last. Add server validation with the installed field's `status` and `helperText` props.

```css
.course-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-gap-20);
  background: var(--bg-surface-primary);
  color: var(--text-base-primary);
}
@media (max-width: 63.999rem) {
  .course-form { gap: var(--space-gap-16); }
}
```

## Dashboard search

Use `search-bar` for discovery and reuse existing table and pagination controls for large data sets. Filter before pagination and reset the page when the query changes. This small example takes data from the app.

```tsx
import { useState } from 'react';
import { SearchBar } from './zerone/SearchBar';

export function CourseSearch({ courses }: {
  courses: { id: string; title: string }[];
}) {
  const [query, setQuery] = useState('');
  const results = courses.filter(course =>
    course.title.toLowerCase().includes(query.trim().toLowerCase())
  );
  return (
    <section aria-label="Courses">
      <SearchBar aria-label="Search courses" value={query} onValueChange={setQuery} />
      <p className="body-md" role="status">{results.length} courses</p>
      <ul>{results.map(course => <li key={course.id}>{course.title}</li>)}</ul>
    </section>
  );
}
```

## Theme control

Reuse the app's existing theme provider. Pass its resolved Light or Dark value, including the OS preference when unset. A change handler can set the root attribute and persist a preference. Restore that preference before first paint in the app bootstrap. When choosing system mode, remove the override and track changes to the OS preference.

```tsx
import { ThemeSwitcher, type ThemeMode } from './zerone/ThemeSwitcher';

export function Appearance({ mode, setMode }: {
  mode: ThemeMode;
  setMode: (next: ThemeMode) => void;
}) {
  return <ThemeSwitcher value={mode} onValueChange={next => {
    document.documentElement.dataset.theme = next;
    setMode(next);
  }} />;
}
```

Use the built-in Sidebar footer with `theme` and `onThemeChange` when available. Avoid adding another switcher. Keep icons and labels visible in expanded navigation.

## Compose an overlay

For editing a course, place `CourseForm` in an installed `Modal` or `Drawer`. Check its implementation before adding a portal or backdrop. An inline surface may only emit `onClose`. Let one app layer manage open state, dismissal, scroll locking, focus containment and restoration. Use one backdrop with `--bg-overlay-primary`, following the [default rules](../SKILL.md#default-zerone-style). Preserve edits on failed saves. Test Escape, the close button, Tab and Shift+Tab, and touch dismissal.

Keep product wrappers, event handlers and persistence outside the managed component folder. If the user customizes a variant, isolate overrides to that scope and retest it against the [update checklist](cli.md#protect-work-in-progress).

## Grouped questions, charts and labels

Use the installed Accordion module for both exports. Direct children share the existing 16px list gap. The default closes other open siblings. Add `multiple` to keep several answers open.

```tsx
import { Accordion, AccordionGroup } from './zerone/Accordion';
import { Chart } from './zerone/Chart';
import { ZeroneLabelsProvider } from './zerone/ZeroneLabels';
import { SearchBar } from './zerone/SearchBar';

export function Activity() {
  const data = [{ label: 'Mon', value: 1 }, { label: 'Tue', value: 3 }];
  return (
    <ZeroneLabelsProvider labels={{ search: 'Tìm kiếm', clearSearch: 'Xóa', light: 'Sáng', dark: 'Tối' }}>
      <SearchBar aria-label="Tìm kiếm" />
      <AccordionGroup aria-label="Activity">
        <Accordion title="Weekly trend">
          <Chart variant="area" data={data} aria-label="Orders per day" />
        </Accordion>
        <Accordion title="Monday">
          <Chart variant="bar" responsive height={180} max={3} valueFormat="raw" data={[data[0]]} />
        </Accordion>
      </AccordionGroup>
    </ZeroneLabelsProvider>
  );
}
```

For `line` and `area`, pass points in display order for one series. Arrow keys inspect adjacent points. Labeled bars default to rounded percentages. Use `valueFormat="raw"` for counts or `valueFormatter={(value) => currency.format(value)}` with your own Intl.NumberFormat. An explicit value label takes precedence. Labels do not change plot geometry.

Use the provider once above the components that share copy. Explicit local labels take precedence. Override just the keys you need. The provider translates controls independently of date parsing and calendar locale. For a custom button foreground, use `iconColor="inherit"` to match monochrome icons to the current text across states. Keep the token default for standard buttons.

## Form inside a native dialog

```tsx
import { useRef } from 'react';
import { Button } from './zerone/Button';
import { DatePicker } from './zerone/DatePicker';
import { Dropdown } from './zerone/Dropdown';
import { Modal } from './zerone/Modal';

export function EditPayment() {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Button size="medium" onClick={() => ref.current?.showModal()}>Edit payment</Button>
      <dialog ref={ref} aria-label="Payment" className="payment-dialog">
        <Modal title="Payment" onClose={() => ref.current?.close()}>
          <div style={{display: 'grid', gap: 'var(--space-gap-16)'}}>
            <DatePicker label="Due date" />
            <Dropdown label="Method" options={[
              { value: 'bank', label: 'Bank transfer' },
              { value: 'card', label: 'Card' },
            ]} />
          </div>
        </Modal>
      </dialog>
    </>
  );
}
```

Set the dialog shell to zero padding and border, transparent background and a viewport-safe maximum width. Use the backdrop rule above. Keep normal spacing after the last control. Dropdown, ComboField's prefix and DatePicker position their popups in the available space and scroll when necessary. Use `portalContainer` only for an explicit host inside the dialog. Keep `display="list"` and `calendarLayout="contained"` for in-flow content.

## Responsive navigation

```tsx
import { useRef } from 'react';
import { Button } from './zerone/Button';
import { Sidebar, type SidebarProps } from './zerone/Sidebar';

export function Navigation({ compact, ...props }: SidebarProps & { compact: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  if (!compact) return <Sidebar {...props} />;
  const close = () => ref.current?.close();
  return (
    <>
      <Button size="medium" onClick={() => ref.current?.showModal()}>Menu</Button>
      <dialog ref={ref} aria-label="Menu" className="navigation-dialog">
        <Sidebar {...props} collapsed={false} onCollapsedChange={close}
          onValueChange={item => { props.onValueChange?.(item); close(); }} />
      </dialog>
    </>
  );
}
```

Drive `compact` with your layout breakpoint. Keep navigation selection and theme in the parent. Give the dialog shell zero padding, zero border, a start-edge margin of zero and a maximum height of 100dvh. Scope site styles to the marketing navigation instead of global nav, header or summary selectors.
