# Zerone React components

Copy the TSX file and matching CSS file into the same directory in your React project.
For example, Button.tsx imports Button.css. Each CSS file includes only its component's rules and required tokens.
The complete CSS token catalog is in zerone-tokens.css. See zerone-library.md for the variable names, modes and usage guidelines.
React and react-dom 18+ are peer requirements; TypeScript users need @types/react.
Examples with swapped icons also use LucideIcon.tsx, LucideIconData.tsx, and LucideNavbarData.tsx. Keep LUCIDE-LICENSE with redistributed Lucide artwork.
Load the Inter font in your app. Components accept native HTML attributes in addition to their typed props.

Example:

import { Button } from './Button';
<Button variant="outline">Continue</Button>

ButtonGroup composes Button, so copy both files when using that example.
Icon.tsx renders local SVGs inline. Copy EmbeddedSvg.tsx with components that import it.
Other vector assets are embedded data URLs; supplied user images remain normal image URLs. The original public/assets files are also bundled.
Icon slots also accept ReactNode from your own icon library. Avatar image URLs are supplied by the consuming app.
Callbacks are optional. Close controls do not hide surfaces unless your app updates the open state.
BottomSheet is an inline surface; a modal integration must supply focus management and an overlay.
Calendar defaults to the current local date. It supports internal state or controlled year, month (1-12), value, onValueChange and onMonthChange. Copy CalendarModel.tsx with Calendar and DatePicker.

These local source files are supplied directly, rather than importing a published Zerone npm package.
