# File Structure

## Context

Knowing where to put things and where to find things is critical for project maintainability and scalability.

**Note:** For framework-specific file structures, see:

- [Next.js Specific Guidelines](./10-nextjs-specific.md) - Web app file structure

## Decision

### Root Directory Structure

```txt
/
├── .github/            # GitHub workflows and Copilot instructions
├── .husky/             # Git hooks configuration
├── .vscode/            # VS Code workspace settings
├── apps/               # Brand applications (Next.js)
├── imports/
├── packages/           # Shared packages
├── pipelines/          # Azure DevOps pipeline templates
├── package.json        # Root dependencies and scripts
└── turbo.json          # Turborepo configuration
```

### App Directory Structure

The structure of an app is currently Next.js-based:

**For Next.js (web):** See [Next.js Specific Guidelines](./10-nextjs-specific.md#file-structure)

**Common structure:**

```txt
apps/[app-name]/
├── assets/             # Project-specific assets
│   ├── fonts/          # Font files
│   └── icons/          # Icon assets
│
├── components/         # All UI components (Atomic Design)
│   ├── atoms/
│   ├── molecules/
│   ├── organisms/
│   └── templates/
│
├── package.json        # App dependencies
└── tsconfig.json       # TypeScript configuration
```

### Shared Directory Structure (`packages/`)

```txt
packages/
├── assets/             # Project-specific assets
│   ├── fonts/          # Font files
│   └── icons/          # Icon assets
│
├── components/         # All UI components
│   ├── atoms/          # Smallest building blocks
│   ├── modules/
│   ├── molecules/      # Simple combinations with interactions
│   ├── organisms/      # Complex "module" components
│   ├── templates/      # Page structure definitions
│   └── utilities/
│
├── configurations/     # Shared configurations for tools
│   └── typescript/     # Typescript configurations
│
├── integrations/       # External service integrations
│   ├── content/        # CMS content integration
│   └── services/       # Services integration
│
├── libraries/          # Custom utilities and helpers
│   ├── constants/      # Global constants
│   ├── contexts/       # Context providers
│   ├── formatters/     # Value formatting functions
│   ├── getters/        # Custom getter utilities
│   ├── hooks/          # React hooks
│   ├── setters/        # Custom setter utilities
│   └── utilities/      # Misc utility functions
│
├── styles/             # Global styling
│   ├── functions/      # SCSS functions
│   ├── mixins/         # SCSS mixins
│   ├── themes/         # Theme definitions with CSS variables
│   └── variables/      # SCSS variables
│
└── types/
    ├── dependencies/
    └── integrations/
```

### Component File Structure

Each component directory follows this pattern:

```txt
[component-name]/
│   ├── assets/                  # Optional assets
│   │   ├── [sub-component-name-1].*
│   │   └── [sub-component-name-2].tsx
│   │
│   └── components/              # Optional sub-components
│       ├── [sub-component-name-1].tsx
│       └── [sub-component-name-2].tsx
│
├── [component-name].tsx         # Main component implementation
├── [component-name].stories.tsx # Storybook stories
├── [component-name].stubs.ts    # Mock data for stories/tests
└── [component-name].test.tsx    # Unit tests
```

**Example:**

```txt
button/
├── button.tsx
├── button.stories.tsx
├── button.stubs.ts
└── button.test.tsx
```

### Library File Structure

```txt
libraries/
├── formatters/
│   ├── format-date.ts
│   └── format-currency.ts
│
├── getters/
│   ├── get-domain.ts
│   └── get-locale.ts
│
├── hooks/
│   ├── use-media-query.ts
│   └── use-local-storage.ts
│
├── setters/
│   ├── set-domain.ts
│   └── set-locale.ts
│
└── validators/
    ├── validate-email.ts
    └── validate-phone.ts
```

## Critical Rules

### ❌ Do NOT Create Barrel Exports

**Never** create `index.ts` files in component directories. They flood file search and reduce code discoverability.

```txt
❌ Bad:
button/
├── index.ts          # Don't create this!
└── button.tsx

✅ Good:
button/
└── button.tsx
```

### ✅ Import Components Directly

Always import from the full file path:

```tsx
// ✅ Good: Direct imports
import Button from '@/components/atoms/button/button';
import FormField from '@/components/molecules/form-field/form-field';
import LoginForm from '@/components/organisms/login-form/login-form';

// ❌ Bad: Directory imports via barrel exports
import Button from '@/components/atoms/button';
import FormField from '@/components/molecules/form-field';
import LoginForm from '@/components/organisms/login-form';
```

## File Categorization

Files can have categorization suffixes with a preceding dot (`.`):

```txt
✅ Examples:
component-name.tsx
component-name.stories.tsx       # Storybook stories
component-name.stubs.ts          # Mock data
component-name.test.tsx          # Unit tests
```

## Consequences

**Positive:**

- Clear organization of where files belong
- Easy to locate specific functionality
- Consistent structure across the codebase
- Direct imports improve code searchability

**Negative:**

- Requires learning the directory structure
- Import paths can be longer
- Must decide correct categorization for components
