# Styling Guidelines

## Context

Styles need to stay predictable and consistent across 38 games, in light and dark themes and for people who reduce motion.

## Decision

Use **SCSS modules** with camelCase class names and CSS custom properties for design tokens.

## File Organization

```txt
src/styles/
├── app.scss                # Imports the global styles in order
├── base.scss               # Reset and element defaults, global :focus-visible
├── layout.module.scss      # Shared layout classes
├── functions/units.scss    # rem()
├── mixins/media-query.scss # media-query-below, media-query-from, reduced-motion
├── themes/tokens.scss      # Raw palette (ink, mist, flame, cobalt, ...)
├── themes/semantic.scss    # Purpose-based aliases (--color-bg, --color-text, ...)
└── variables/              # breakpoints.scss, typography.scss
```

A component's styles live next to it in `[component].module.scss`.

## Rules

### Colors come from semantic tokens

- Components use only the semantic aliases from `themes/semantic.scss` (`var(--color-surface)`), never raw palette values or hex codes
- A new color goes into `tokens.scss` first, then gets a semantic alias that says what it is for
- Check contrast when you add or change a color: text 4.5:1 (large text 3:1), controls and focus indicators 3:1
- Never use color as the only signal. Pair it with text, an icon or a shape

### Class names

- camelCase: `.root`, `.title`, `.isActive`, `.scoreRow`
- State classes read like state (`.selected`, `.disabled`), applied with `classnames`
- No element selectors for layout and no global selectors inside a module

```tsx
<div className={classNames(styles.root, { [styles.selected]: isSelected })} />
```

### Units and functions

- Sizes use `rem()` from `@/styles/functions/units.scss`. Use `px` only for borders and hairlines
- Import helpers with `@use`, never `@import`

```scss
@use '@/styles/functions/units' as *;
@use '@/styles/mixins/media-query' as *;

.root {
  padding: rem(16);

  @include media-query-from($breakpoint-medium) {
    padding: rem(24);
  }
}
```

### Responsive

- Design mobile first, then add `media-query-from`. Use the breakpoints in `variables/breakpoints.scss`
- Games must work at 320px width without horizontal scrolling
- Give game areas stable sizes so that results, banners and buttons do not move the layout. Overlays use absolute positioning or reserved space

### Motion

- Wrap animation and transitions in or pair them with the `reduced-motion` mixin so they switch off for people who ask for it
- Motion shows a change of state. Do not animate for decoration

### Focus

- The global `:focus-visible` outline in `base.scss` applies everywhere
- Do not write `outline: none` without a visible replacement. The only exception is an element that is a programmatic focus target (`tabindex="-1"`)

### Nesting

- At most three levels deep
- Use `&` for states and modifiers, for example `&:hover`, `&:focus-visible`, `&.selected`

## Linting

`npm run stylelint` checks every `.scss` file with `stylelint-config-standard-scss` and runs in the pre-push hook and in CI.

## Consequences

- ✅ Themes change in one place
- ✅ Scoped class names avoid style clashes
- ⚠️ Class names are accessed as `styles.className`, so names must be valid camelCase
