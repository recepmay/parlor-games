# Styling Guidelines

## Context

Styles need to stay predictable and consistent across 100 games, on every screen and for people who reduce motion.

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
├── themes/palettes/        # Six palettes, each for the dark and for the light
├── themes/tokens.scss      # Which palette applies where, sizes and spaces
├── themes/semantic.scss    # Purpose-based aliases (--color-bg, --color-text, ...)
└── variables/              # breakpoints.scss, typography.scss
```

A component's styles live next to it in `[component].module.scss`.

## Rules

### Colors come from semantic tokens

- Components use only the semantic aliases from `themes/semantic.scss` (`var(--color-surface)`), never raw palette values or hex codes
- A new color goes into every file in `palettes/` first, then gets a semantic alias that says what it is for
- Check contrast when you add or change a color: text 4.5:1 (large text 3:1), controls and focus indicators 3:1
- Never use color as the only signal. Pair it with text, an icon or a shape

### Six palettes, two sides, one set of names

Each file in `palettes/` has three mixins with the same names as every other: `shared`, `dark-colours` and `light-colours`. `<html data-palette="iris" data-theme="dark">` is the default. `libraries/utilities/browser/theme.ts` sets and saves the choice, and an element with both attributes shows another palette, as the examples in `palette-picker` do.

- A hue keeps its name in every palette. `cobalt` is always a blue, `mint` a green and `sun` a yellow, because the rules of games speak of colours. What differs most is the page, the accent, the band above a game and the colours of the categories (`--cat-*`)
- To add a palette: copy a file in `palettes/`, add its three rules to `tokens.scss`, its name and page colours to `theme.ts`, and its name to `look.palettes` in `ui.json`. The tests tell what does not fit
- White text (`--on-brand`) belongs on cobalt, crimson, grape and red, dark text (`--on-bright`) on the other hues
- Text in a colour uses `--cobalt-text`, `--red-text` and so on. A bright shape that is not text uses `--flame-accent` or `--sun-accent`. The plain `-300`, `-500` and `-600` values are the same on both sides of a palette and are for filled areas
- Text on a filled area uses `--on-brand` or `--on-bright`, not `--color-text`. On a category it uses `--cat-word-ink` and so on
- A canvas game is a dark screen in every theme. `start-gate` with `isScreen` sets `data-theme="dark"` on that part of the page, and `readCssColors(spec, canvas)` reads the colours from there
- `styles.test.ts` fails when a variable does not exist, when a palette misses a token, or when text or controls have too little contrast

### Class names

- camelCase: `.root`, `.title`, `.isActive`, `.scoreRow`
- State classes read like state (`.selected`, `.disabled`), applied with `classnames`
- No element selectors for layout and no global selectors inside a module

```tsx
<div className={classNames(styles.root, { [styles.selected]: isSelected })} />
```

### Enlarged text

`rem` in a media query follows the text size of the browser. `@media (width < rem(300))` is therefore only true on a phone with enlarged text, where grids go to one column and labels may wrap. Grids that hold fields or headings use `minmax(0, 1fr)`, so that they never get wider than the page.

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
- On a phone the board comes first: the title is one line, the rules are behind the question mark, and the result stays below the board. A board takes its height from `--board-height`, which also knows a phone held sideways
- The colours of Iris are the original ones of the owner. Do not make them paler
- `repeat()` does not work in the `grid-template` shorthand together with named areas. Use `grid-template-areas` and `grid-template-columns`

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
