# Code Quality

## Context

Consistent code quality and style enforcement prevent bugs, improve maintainability, and ensure a professional codebase. Automated tooling catches issues before they reach production.

## Decision

This project uses **ESLint**, **Stylelint**, **Prettier**, **TypeScript**, and **Husky** for automated code quality enforcement.

## Tools

### 1. ESLint

Lints JavaScript and TypeScript code for errors and style issues.

#### Configuration

Extends Next.js, Prettier, and uses **Perfectionist** plugin for automatic sorting:

```json
// .eslintrc or eslint.config.js
{
  "extends": ["next/core-web-vitals", "prettier", "plugin:perfectionist/recommended-natural"],
  "plugins": ["perfectionist"],
  "rules": {
    "perfectionist/sort-imports": [
      "error",
      {
        "type": "natural",
        "order": "asc"
      }
    ],
    "perfectionist/sort-objects": [
      "error",
      {
        "type": "natural",
        "order": "asc"
      }
    ]
  }
}
```

#### Commands

```bash
# Lint all files
npm run lint

# Auto-fix issues
npm run lint -- --fix
```

#### Perfectionist Plugin

Automatically sorts:

- Import statements
- Object keys
- Array items
- Type unions
- JSX props

**Example:**

```tsx
// ❌ Bad: Unsorted imports
import { useState } from 'react';
import styles from './button.module.scss';
import { ButtonProps } from './button.types';
import classNames from 'classnames';

// ✅ Good: Sorted by Perfectionist
import classNames from 'classnames';
import { useState } from 'react';
import type { ButtonProps } from './button.types';
import styles from './button.module.scss';
```

### 2. Stylelint

Lints SCSS/CSS files for style errors and conventions.

#### Configuration

```js
// stylelint.config.js
module.exports = {
  extends: ['stylelint-config-standard-scss'],
  rules: {
    'selector-class-pattern': '^[a-z][a-zA-Z0-9]+$', // camelCase
    'scss/dollar-variable-pattern': '^[a-z][a-zA-Z0-9]+(-[a-z][a-zA-Z0-9]+)?$',
    'declaration-block-no-redundant-longhand-properties': true,
  },
};
```

#### Commands

```bash
# Lint styles
npm run stylelint

# Auto-fix issues
npm run stylelint -- --fix
```

### 3. Prettier

Formats code for consistent style.

#### Configuration

```json
// .prettierrc
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100,
  "arrowParens": "always"
}
```

#### Commands

```bash
# Format all files
npx prettier --write .

# Check formatting
npx prettier --check .
```

### 4. TypeScript

Type checks the codebase.

#### Commands

```bash
# Check types
npm run check-types

# Build (also type checks)
npm run build
```

## Git Hooks with Husky

Husky automatically runs quality checks before commits and pushes.

### Pre-commit Hook

Runs on `git commit`:

```bash
#!/bin/sh
# .husky/pre-commit
npx lint-staged
```

#### lint-staged Configuration

Only lints changed files:

```json
// .lintstagedrc or package.json
{
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{scss,css}": ["stylelint --fix", "prettier --write"],
    "*.{json,md}": ["prettier --write"]
  }
}
```

### Pre-push Hook

Runs on `git push`:

```bash
#!/bin/sh
# .husky/pre-push

# Run linting
npm run lint

# Run tests
npm run test

# Validate branch name
npx validate-branch-name
```

#### Branch Name Validation

```json
// package.json
{
  "validate-branch-name": {
    "pattern": "^(main|develop){1}$|^(bugfix|feature|hotfix)/[0-9]+(-[a-z0-9]+){1,4}$|^release/[0-9]+[.][0-9]+[.][0-9]+$",
    "errorMsg": "Invalid branch name, make sure branch name structure is correct: [bugfix|feature|hotfix]/[user-story-id]-[branch-name] e.g. feature/12345-add-new-feature"
  }
}
```

**Valid branch names:**

- `main`
- `develop`
- `release/1.2.0`
- `feature/12345-add-login`
- `bugfix/98765-fix-button`
- `hotfix/11111-critical-fix`

**Invalid branch names:**

- `my-feature` (no prefix)
- `feature/add-login` (no ticket number)
- `Feature/12345-add-login` (capitalized)

## File Structure

```txt
/
├── .eslintrc                # ESLint configuration
├── .lintstagedrc            # lint-staged configuration
├── .prettierrc              # Prettier configuration
├── .prettierignore          # Prettier ignore file
├── stylelint.config.js      # Stylelint configuration
├── tsconfig.json            # TypeScript configuration
└── .husky/                  # Git hooks
    ├── pre-commit           # Pre-commit hook
    └── pre-push             # Pre-push hook
```

## VS Code Integration

Install these extensions for automatic linting/formatting:

- **ESLint** (`dbaeumer.vscode-eslint`)
- **Stylelint** (`stylelint.vscode-stylelint`)
- **Prettier** (`esbenp.prettier-vscode`)

#### Settings

```json
// .vscode/settings.json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true,
    "source.fixAll.stylelint": true
  },
  "[typescript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[typescriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[scss]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  }
}
```

## Bypassing Hooks (Not Recommended)

**Only use in emergencies:**

```bash
# Skip pre-commit hook
git commit --no-verify

# Skip pre-push hook
git push --no-verify
```

⚠️ **Warning:** Bypassing hooks can introduce bugs and style inconsistencies. Use only when absolutely necessary.

## Workflow

### Normal Development

1. Write code
2. Save file → Prettier formats automatically (if VS Code is configured)
3. Run `git add .`
4. Run `git commit -m "message"` → Pre-commit hook runs
5. Run `git push` → Pre-push hook runs

### If Hooks Fail

```bash
# Fix linting errors
npm run lint -- --fix

# Fix style errors
npm run stylelint -- --fix

# Format all files
npx prettier --write .

# Check types
npm run check-types

# Run tests
npm run test

# Try commit/push again
git commit
git push
```

## Continuous Integration

Run the same checks in CI/CD:

```yaml
# Example: GitHub Actions
name: Quality Checks

on: [push, pull_request]

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run lint
      - run: npm run stylelint
      - run: npm run check-types
      - run: npm run test
```

## Consequences

**Positive:**

- Consistent code style across team
- Catches errors before commit
- Automated enforcement reduces review burden
- Perfectionist keeps imports/objects organized
- Branch naming prevents chaos

**Negative:**

- Can slow down commits initially
- Learning curve for new developers
- Sometimes need to bypass for urgent fixes
- Hook failures can be frustrating
