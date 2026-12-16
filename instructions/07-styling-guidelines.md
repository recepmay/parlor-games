# Styling Guidelines

## Context

Consistent styling practices make styles maintainable, predictable, and easy to understand.

**Note:** This document covers styling for **Next.js web applications** using SCSS and CSS Modules.

## Decision

All component styles for web applications use **SCSS** with **CSS Modules** following specific naming and organizational conventions.

## File Organization

### Component Styles

Each component has its own `.module.scss` file:

```txt
button/
├── button.tsx
├── button.module.scss  # Component styles
└── button.test.tsx
```

### Global Styles

Global styles live in `apps/[app-name]/styles/` (app specific) or `packages/styles/` (shared):

```txt
.../styles/
├── functions/      # SCSS functions
├── mixins/         # SCSS mixins
├── themes/         # Theme definitions with CSS variables
└── variables/      # SCSS variables
```

## Naming Conventions

### Variables

**Use camelCase with dash separation for categorization.**

```scss
// ✅ Good: camelCase with dash categories
$color-primary: #007bff;
$color-secondary: #6c757d;
$fontSize-sm: rem(14);
$fontSize-md: rem(16);
$fontSize-lg: rem(18);
$spacing-small: rem(8);
$spacing-medium: rem(16);
$borderWidth-thin: rem(1);
$borderWidth-thick: rem(2);

// ❌ Bad: Other conventions
$colorPrimary: #007bff; // Don't mix category and keys in camelCase
$FontSizeMd: rem(16); // Don't use PascalCase
$border_width_sm: rem(1); // Don't use snake_case
```

### Class Names

**Use camelCase for all class names.**

```scss
// ✅ Good: camelCase classes
.button {
  padding: rem(12) rem(24);
}

.buttonPrimary {
  background: $color-primary;
}

.formField {
  margin-bottom: rem(16);
}

.navBar {
  position: fixed;
}

// ❌ Bad: Other casings
.button-primary {
  /* Don't use kebab-case */
}
.ButtonPrimary {
  /* Don't use PascalCase */
}
.button_primary {
  /* Don't use snake_case */
}
```

### State Classes

**Use camelCase with "is" or "has" prefix for state modifiers.**

```scss
// ✅ Good: State classes
.button {
  &.isActive {
    background: $color-primary;
  }

  &.isDisabled {
    opacity: 0.5;
  }

  &.hasError {
    border-color: red;
  }
}

// Usage in JSX:
<button className={`${styles.button} ${isActive ? styles.isActive : ''}`}>

// ❌ Bad: Other conventions
.button {
  &.is-active { /* Don't use kebab-case */ }
  &.active { /* Don't omit "is/has" prefix */ }
  &.IsActive { /* Don't use PascalCase */ }
}
```

## Component Styling Example

```scss
// button.module.scss
@import '@/styles/variables/colors';
@import '@/styles/variables/spacing';
@import '@/styles/mixins/transitions';

.button {
  padding: $spacing-medium;
  border: none;
  border-radius: rem(4);
  cursor: pointer;
  @include transition(background-color);

  &.primary {
    background: $color-primary;
    color: white;
  }

  &.secondary {
    background: $color-secondary;
    color: white;
  }

  &.small {
    padding: $spacing-small;
    font-size: $fontSize-sm;
  }

  &.medium {
    padding: $spacing-medium;
    font-size: $fontSize-md;
  }

  &.large {
    padding: $spacing-large;
    font-size: $fontSize-lg;
  }

  &.isDisabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &.isLoading {
    cursor: wait;
  }
}
```

## Using Styles in Components

```tsx
// button.tsx
import styles from './button.module.scss';
import classNames from 'classnames';

export interface ButtonProps {
  variant?: 'primary' | 'secondary';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  children: React.ReactNode;
}

const Button = ({ variant = 'primary', size = 'medium', disabled = false, loading = false, children }: ButtonProps) => {
  return (
    <button
      className={classNames(styles.button, styles[variant], styles[size], {
        [styles.isDisabled]: disabled,
        [styles.isLoading]: loading,
      })}
      disabled={disabled || loading}
    >
      {children}
    </button>
  );
};

export default Button;
```

## SCSS Functions

Store reusable functions in `packages/styles/functions/`:

```scss
// packages/styles/functions/units.scss
@function rem($value) {
  @return math.div($value, $scale) * 1rem;
}

// Usage:
.button {
  font-size: rem(16); // 1rem
  padding: rem(12) rem(24); // 0.75rem 1.5rem
}
```

## SCSS Mixins

Store reusable mixins in `packages/styles/mixins/`:

```scss
// packages/styles/mixins/transitions.scss
@mixin transition($properties...) {
  transition: $properties 0.3s ease-in-out;
}

@mixin media-query($breakpoint) {
  @if $breakpoint == mobile {
    @media (max-width: 767px) {
      @content;
    }
  }
  @if $breakpoint == tablet {
    @media (min-width: 768px) and (max-width: 1023px) {
      @content;
    }
  }
  @if $breakpoint == desktop {
    @media (min-width: 1024px) {
      @content;
    }
  }
}

// Usage:
.button {
  @include transition(background-color, transform);

  @include media-query(mobile) {
    width: 100%;
  }
}
```

## SCSS Variables

Store variables in `packages/styles/variables/`:

```scss
// packages/styles/variables/colors.scss
$color-primary: #007bff;
$color-secondary: #6c757d;
$color-success: #28a745;
$color-danger: #dc3545;
$color-warning: #ffc107;
$color-info: #17a2b8;

// packages/styles/variables/spacing.scss
$spacing-xs: rem(4);
$spacing-sm: rem(8);
$spacing-md: rem(16);
$spacing-lg: rem(24);
$spacing-xl: rem(32);

// packages/styles/variables/typography.scss
$fontSize-xs: rem(12);
$fontSize-sm: rem(14);
$fontSize-md: rem(16);
$fontSize-lg: rem(18);
$fontSize-xl: rem(24);

$fontWeight-normal: 400;
$fontWeight-medium: 500;
$fontWeight-bold: 700;
```

## Theming with CSS Variables

Create themes in `packages/styles/themes/`:

```scss
// packages/styles/themes/light.scss
:root {
  --color-primary: #007bff;
  --color-background: #ffffff;
  --color-text: #333333;
  --color-border: #dddddd;
}

// packages/styles/themes/dark.scss
[data-theme='dark'] {
  --color-primary: #0d6efd;
  --color-background: #1a1a1a;
  --color-text: #ffffff;
  --color-border: #444444;
}

// Usage in components:
.button {
  background: var(--color-primary);
  color: var(--color-text);
  border: rem(1) solid var(--color-border);
}
```

## Nesting Conventions

**Limit nesting to 3 levels maximum.**

```scss
// ✅ Good: Shallow nesting
.card {
  padding: rem(16);

  .cardHeader {
    font-weight: bold;
  }

  .cardBody {
    margin-top: rem(8);
  }
}

// ❌ Bad: Too deep nesting
.card {
  .cardHeader {
    .cardTitle {
      .titleText {
        .textContent {
          /* Too deep! */
          color: red;
        }
      }
    }
  }
}
```

## Unit Conventions

**Use rem function for scalable layouts, px for fixed measurements.**

```scss
// ✅ Good: rem for scalable
.container {
  padding: rem(16); // Scales with root font size
  font-size: rem(16);
  margin: rem(32) auto;
}

// ❌ Bad: Using em everywhere (compounds)
.container {
  padding: 1em; // Compounds with parent font size
  font-size: 1.2em;

  .child {
    font-size: 1.2em; // Now 1.2 * 1.2 = 1.44
  }
}
```

## Exports

**Export component styles as default.**

```tsx
// ✅ Good: Default export
import styles from './button.module.scss';

// Usage:
<button className={styles.button} />;

// ❌ Bad: Named export
import { button } from './button.module.scss';
```

## Consequences

**Positive:**

- Scoped styles prevent conflicts
- Clear naming conventions
- Easy to maintain and refactor
- Powerful SCSS features available

**Negative:**

- More verbose than utility CSS (Tailwind)
- Requires learning SCSS syntax
- Must remember naming conventions
- Extra `.module.scss` file for each component
