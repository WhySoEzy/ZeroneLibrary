# Accessibility

- Check the applicable contrast requirements against computed colors. For WCAG 2.2 AA, normal text needs at least 4.5:1 and large text 3:1. Where non-text contrast applies, test required control boundaries, state indicators, and focus indicators against adjacent colors at 3:1.
- Use labels that describe the control's action or field purpose. Link field hints and errors through the supported props or native accessible description. Keep required, invalid, and disabled states available to assistive technology.
- Preserve logical Tab order and visible focus. Use Enter and Space according to the control's semantics. Respect the component's existing arrow-key handling for menus and selectable groups.
- For an actual modal, move focus inside, constrain it while open, provide a keyboard dismissal path when appropriate, and restore focus to the trigger. Check what the local component provides before composing an overlay.
- Check zoom, narrow widths, long copy, and reduced motion. Provide feedback through the appropriate status semantics when an update occurs away from focus. Avoid redundant announcements when the interaction already provides feedback.
