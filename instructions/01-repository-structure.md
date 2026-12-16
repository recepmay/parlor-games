# Repository Structure

## Context

This is a Turborepo monorepo designed to support multiple applications and shared packages. Clear organization enables maintainability, scalability, and code reuse across projects.

## Decision

### Monorepo Layout

```txt
/
├── __mocks__/            # Package mocking
├── .github/              # GitHub workflows and Copilot instructions
├── .husky/               # Git hooks configuration
├── .vscode/              # VS Code workspace settings
├── apps/                 # Brand applications (Next.js)
│   └── [app-name]/
│       ├── e2e-tests/    # App-specific Playwright tests
│       ├── public/       # Public static assets
│       ├── src/          # App source code
│       └── package.json  # App-specific package configuration
│
├── imports/              # All shared imported information (e.g., tokens from Figma)
├── packages/             # All shared packages
│   ├── assets/
│   ├── components/
│   │   ├── atoms/
│   │   ├── molecules/
│   │   ├── organisms/
│   │   └── templates/
│   │
│   ├── configurations/
│   ├── libraries/
│   │   ├── contexts/
│   │   ├── formatters/
│   │   ├── getters/
│   │   ├── hooks/
│   │   └── validators/
│   │
│   ├── routing/
│   ├── styles/
│   └── types/
│
├── pipelines/            # Azure pipelines
├── .editorconfig         # Root editor configuration
├── .prettierrc           # Root prettier configuration
├── .eslintrc.json         # Root eslint configuration
├── package.json          # Root package configuration
└── turbo.json            # Turborepo configuration
```

### Workspace Namespaces

Workspace naming conventions:

- **Apps**: Use brand-scoped names (e.g., `@bravotours/bravotours`, `@snow/nortlander-dk`)
- **Packages**: Use namespace `@package/*` (e.g., `@package/components`, `@package/configurations`)

### Package Management

- **Orchestration**: Turborepo for task running and caching
- **Package Manager**: npm (with root `package-lock.json`)
- **Internal Dependencies**: Shared packages are referenced with `"*"` in app `package.json` files

## Current State

The repository is currently an active multi-application setup focused on Next.js web apps:

- Application code lives in separate sub-directories in the `apps/` directory
- Shared packages live in each their own sub-directory in the `packages/` directory

## Consequences

**Positive:**

- Clear separation between apps, and packages
- Easy to add new applications or shared packages
- Supports code reuse and shared libraries
- Turborepo provides efficient build caching

**Negative:**

- More complex than a simple single-app repository
- Requires understanding of monorepo patterns
- Initial setup is more involved
