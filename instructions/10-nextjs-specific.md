# Next.js Specific Guidelines

Brand apps run **Next.js 15** with the App Router. Most pages come from the CMS through a catch-all route. Code examples for the rules below are in [Next.js Examples](./reference/nextjs-examples.md).

## File Structure

```txt
apps/[app-name]/
├── public/            # Static files
├── src/
│   ├── app/
│   │   ├── _data/         # Server-side getters for the layout and pages (page, navigation, settings)
│   │   ├── [...slug]/     # CMS pages (home, login and not-found have their own routes)
│   │   ├── api/           # API routes (App Router route.ts)
│   │   ├── layout.tsx     # Root layout: fonts, global styles, providers
│   │   └── providers.tsx  # Client-side providers
│   ├── components/    # App-specific components and overrides of packages/components
│   ├── pages/api/     # API routes (Pages Router), e.g. content-modules
│   ├── styles/        # Brand styles
│   └── middleware.ts
├── next.config.js
└── tsconfig.json
```

Aliases such as `@/components/*` and `@/integrations/*` resolve to the app's `src/` first, then to `packages/`. A file at the same path in the app overrides the shared one for that brand.

## Rules

- Server Components by default. Add `'use client'` only for state, effects, event handlers or browser APIs
- Fetch data in routes, `_data/` getters and containers, not in components (see [Component Development](./06-component-development.md) and [Headless Modules](./11-headless-modules.md))
- Content module API routes are added to every app and only re-export shared code: Pages Router routes in `src/pages/api/content-modules/` re-export the handler from `@/integrations` (see [Headless Modules](./11-headless-modules.md)), App Router routes in `src/app/api/content-modules/[module-name]/route.ts` re-export from `@/routing/api`
- Route `params` and `searchParams` are Promises in Next.js 15: `const { slug } = await params`
- Use the `Image` atom (`@/components/atoms/image/image`) for images; it wraps `next/image` with the CMS loader
- Load fonts with `next/font` in the root layout
- Set page metadata with `generateMetadata` (or `export const metadata` when static)
- Only `NEXT_PUBLIC_*` environment variables reach the browser, so never put secrets in them
- Load heavy or client-only components with `next/dynamic`

## Commands

Run from the repository root through Turborepo: `npm run dev`, `npm run dev-mock`, `npm run build`, `npm run check-types`, `npm run lint`. Add `:[brand]` (e.g. `:bravotours`) to target one brand's apps.
