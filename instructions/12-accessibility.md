# Accessibility

## Context

Our brand sites sell and manage travel for everyone, including people using screen readers, keyboards, zoom and reduced motion. The European Accessibility Act (in force since June 2025) also makes accessibility a legal requirement for consumer e-commerce in the EU. Fixing accessibility after release is far more expensive than building it in.

## Decision

All components and pages MUST meet **WCAG 2.2 level AA**. Accessibility is part of the definition of done, not a follow-up task.

Tooling already in place:

- `eslint-plugin-jsx-a11y` (strict) — static checks on every lint
- `jest-axe` — automated checks in unit tests (matcher registered globally in `packages/configurations/jest/setup.ts`)
- `@storybook/addon-a11y` — visual audit per story in Storybook

Automated tools catch roughly a third of issues. Keyboard and screen reader behaviour must still be reasoned about manually.

## Rules

### Semantic HTML first

- ✅ Use native elements: `<button>` for actions, `<a href>` for navigation, `<input>`/`<select>` for form controls
- ✅ Use landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`) and one logical heading order per page — never skip levels for styling
- ❌ Don't put `onClick` on `<div>`/`<span>`; don't use `role="button"` when `<button>` works
- ❌ Don't add ARIA that duplicates native semantics (`<button role="button">`)

### Names and labels

- Every interactive element needs an accessible name. Icon-only buttons need `aria-label` (translated via `t()`)
- Every form control needs a visible `<label>` linked with `htmlFor`/`id`; placeholders are not labels
- Errors are linked to their field with `aria-describedby` and announced (`role="alert"` or `aria-live="polite"`)
- Images: meaningful `alt`, or `alt=""` for decorative images. Decorative icons get `aria-hidden="true"`

### Keyboard and focus

- Everything usable with a mouse is usable with the keyboard, in a logical tab order. No positive `tabIndex`
- Focus must always be visible — never remove `outline` without a replacement `:focus-visible` style
- Modals, bottom sheets and dropdowns: move focus in on open, trap focus while open, close on `Escape`, return focus to the trigger on close
- Custom widgets (tabs, comboboxes, menus, date pickers) follow the [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) keyboard patterns
- Interactive targets are at least 24×24 CSS px (WCAG 2.5.8)

### State and dynamic content

- Expose state with ARIA: `aria-expanded`, `aria-selected`, `aria-pressed`, `aria-checked`, `aria-current`, `aria-busy`
- Loading, price updates and search results are announced with an `aria-live` region
- Don't convey information with color alone (e.g. selected seats, availability, errors)

### Visual

- Text contrast ≥ 4.5:1 (≥ 3:1 for large text, UI components and focus indicators) — check in Storybook's a11y panel per brand theme, since jsdom cannot check contrast
- Content works at 200% zoom and 320px width without horizontal scrolling
- Respect `prefers-reduced-motion` for animations and Rive assets

## Examples

```tsx
// ❌ Don't
<div className={styles.close} onClick={onClose}>
  <Icon name="close" />
</div>

// ✅ Do
<button aria-label={t('common.close')} className={styles.close} onClick={onClose} type="button">
  <Icon aria-hidden="true" name="close" />
</button>
```

```tsx
// ✅ Accordion trigger exposes its state
<button aria-controls={panelId} aria-expanded={isOpen} onClick={toggle} type="button">
  {title}
</button>
<div hidden={!isOpen} id={panelId}>{children}</div>
```

## Testing

Every main component test includes an axe check (see `06-component-development.md`):

```tsx
import { axe } from 'jest-axe';

test('should have no accessibility violations', async () => {
  const { container } = render(<Button {...buttonStubs.default} />);

  expect(await axe(container)).toHaveNoViolations();
});
```

Prefer `getByRole(..., { name })` and `getByLabelText` in tests — if a query by role fails, the component is probably not accessible.

## Consequences

- ✅ Usable by more travellers and compliant with the EAA
- ✅ Role-based queries make tests more robust
- ⚠️ Slightly more markup and test code per component
- ⚠️ Contrast and screen reader behaviour still need manual checks
