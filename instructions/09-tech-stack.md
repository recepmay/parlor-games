# Tech Stack

## Context

This document outlines the technologies, frameworks, and tools used in the project.

**Note:** For framework-specific details, see:

- [Next.js Specific Guidelines](./10-nextjs-specific.md) - Web applications

## Core Technologies

### Frameworks

This monorepo currently runs on:

- **Next.js 15** - Brand web applications in `apps/*`

See the framework-specific documentation for detailed guidance on each.

### Runtime: React

**Version:** 19+ (latest stable)

React features used:

- Functional components
- Hooks (useState, useEffect, useContext, etc.)
- JSX/TSX syntax
- Virtual DOM
- One-way data binding

### Language: TypeScript

**Version:** 5.4.x (repository pinned)

Strict TypeScript configuration:

- Strict mode enabled
- No implicit any
- Null checking
- Interface and type definitions

### Styling

Web styling is primarily SCSS/CSS Modules plus shared styles in `packages/styles`.

## Development Tools

### Monorepo: Turborepo

Manages multiple packages and apps:

```bash
# Run command across all workspaces
turbo run build
turbo run lint
turbo run stylelint
turbo run test
```

#### Configuration

```json
// turbo.json
{
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**"]
    },
    "dev": {
      "persistent": true,
      "cache": false
    },
    "lint": {},
    "stylelint": {},
    "test": {},
    "check-types": {
      "dependsOn": ["^check-types"]
    }
  }
}
```

### Storybook

Component development and documentation environment.

```bash
# Run Storybook
npm run storybook
```

Features:

- Component isolation
- Interactive props
- Multiple variants/states
- Auto-generated documentation
- Visual testing

### Code Generation: GitHub Copilot

Generates boilerplate code based on prompts.

Examples:

If a user asks to generate a component, ask what atomic design level to place it at and follow the corresponding rules.

If a user asks to generate an app, use the Next.js app conventions documented for this repository.

## Testing

### Unit Testing: Jest

```bash
# Run tests
npm run test

# Run tests in watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### Visual Testing: Chromatic

Automated visual regression testing integrated with Storybook.

## Code Quality

### ESLint

**Plugins:**

- `eslint-config-next` - Next.js rules
- `eslint-config-prettier` - Prettier compatibility
- `eslint-plugin-perfectionist` - Auto-sorting

```bash
npm run lint
```

### Stylelint

SCSS/CSS linting:

```bash
npm run stylelint
```

### Prettier

Code formatting:

```bash
npx prettier --write .
```

### TypeScript Compiler

Type checking:

```bash
npm run check-types
```

### Husky

Git hooks for quality enforcement:

- **Pre-commit:** Lint staged files
- **Pre-push:** Full test suite and linting

## Integrations

### Content Management

Integration layer for headless CMS:

```txt
packages/integrations/content/
```

### Analytics/Tracking

Integration for analytics services:

```txt
packages/integrations/tracking/
```

### Application Insights

Azure Application Insights for monitoring (production).

## CI/CD

### Azure DevOps

Pipeline templates:

```txt
pipelines/
└── [pipeline templates]
```

### GitHub

Pipeline templates:

```txt
.github/workflows/
└── [pipeline templates]
```

### Build Process

```bash
# 1. Install dependencies
npm ci

# 2. Type check
npm run check-types

# 3. Lint
npm run lint
npm run stylelint

# 4. Test
npm run test

# 5. Build
npm run build
```

## Package Management

### Node Version Manager (Volta)

```json
// package.json
{
  "volta": {
    "node": "22.22.2",
    "npm": "11.13.0"
  }
}
```

## Browser Support

Targets modern browsers:

- Chrome (last 2 versions)
- Firefox (last 2 versions)
- Safari (last 2 versions)
- Edge (last 2 versions)

## Features

### Context Management

React Context for global state (themes, user data, etc.):

```txt
packages/utilities/contexts/
```

### Localization

i18n support for multiple languages.

### Theming (for web)

CSS variables for light/dark themes:

```txt
packages/styles/themes/
├── light.scss
└── dark.scss
```

## Performance

### Optimization

- Next.js automatic code splitting
- Image optimization via `next/image`
- Font optimization
- Tree shaking
- Bundle analysis

### Monitoring

- Application Insights for production monitoring
- Performance metrics tracking

## Documentation

### Storybook

Auto-generated component documentation.

## Summary

| Category       | Technology           |
| -------------- | -------------------- |
| **Framework**  | Next.js 15+          |
| **Runtime**    | React 19+            |
| **Language**   | TypeScript 5.4.x     |
| **Styling**    | SCSS + CSS Modules   |
| **Monorepo**   | Turborepo            |
| **Testing**    | Jest + Chromatic     |
| **Linting**    | ESLint + Stylelint   |
| **Formatting** | Prettier             |
| **Git Hooks**  | Husky                |
| **Code Gen**   | GitHub Copilot       |
| **Storybook**  | Latest stable        |
| **CI/CD**      | Azure DevOps         |
| **Monitoring** | Application Insights |

## Consequences

**Positive:**

- Modern, performant stack
- Strong type safety
- Excellent developer experience
- Automated quality checks
- Comprehensive testing

**Negative:**

- Learning curve for the entire stack
- Many tools to master
- Configuration complexity
- Build times can be slow for large projects
