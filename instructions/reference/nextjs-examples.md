# Next.js Examples

Examples for the rules in [Next.js Specific Guidelines](../10-nextjs-specific.md), taken from the bravotours app. For anything not covered here, see the [Next.js 15 documentation](https://nextjs.org/docs/app).

## CMS Page With Metadata

`src/app/[...slug]/page.tsx` renders every CMS page. `params` and `searchParams` are Promises:

```tsx
interface PageProps<T extends string> {
  params: Promise<Record<string, string | string[]>>;
  searchParams: Promise<Record<string, string | string[]>>;
}

export const generateMetadata = async ({ params, searchParams }: PageProps<'/[...slug]'>) => {
  const { slug } = await params;
  const query = await searchParams;
  const page = await getPage(slug, accessToken, query);

  return getPageMetadata(page, slug);
};

const SlugPage = async ({ params, searchParams }: PageProps<'/[...slug]'>) => {
  const { slug } = await params;

  // Independent requests run in parallel
  const [props, dictionary, siteSettings] = await Promise.all([getPage(slug, accessToken, await searchParams), getDictionaryItems(), getSiteSettings()]);

  // ...
};
```

## Root Layout and Fonts

```tsx
// src/app/layout.tsx
import { DM_Sans } from 'next/font/google';
import '@/styles/_app.scss';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  weight: ['400', '500', '600', '700'],
});

const Layout = async ({ children }: { children: React.ReactNode }) => {
  const siteSettings = await getSiteSettings();

  return (
    <html className={dmSans.variable} lang={getLocale()}>
      <body>{/* providers, then children */}</body>
    </html>
  );
};

export default Layout;
```

## API Routes

Content module routes use the Pages Router and re-export the shared handler (see [Headless Modules](../11-headless-modules.md)):

```ts
// src/pages/api/content-modules/booking-price-details.ts
import handleContentModulesBookingPriceDetails from '@/integrations/content/content-modules/booking-price-details/booking-price-details.handler';

export default handleContentModulesBookingPriceDetails;
```

App Router routes export one function per HTTP method:

```ts
// src/app/api/health/route.ts
export const dynamic = 'force-static';

export const GET = async () => Response.json({ ok: true }, { status: 200 });
```

## Dynamic Imports

The content module lists load each module only when the page uses it:

```tsx
// packages/components/utilities/content-modules/booking-flow-module-list/booking-flow-module-list.tsx
import dynamic from 'next/dynamic';

const BannerSlider = dynamic(() => import('@/components/modules/banner-slider/banner-slider'), {
  loading: ModuleLoadingFallback,
});
```

`ssr: false` (skip server rendering) is only allowed in Client Components.

## Middleware

`src/middleware.ts` runs before every matched request, e.g. to add request headers the layout reads with `headers()`:

```ts
import { NextRequest, NextResponse } from 'next/server';

export const middleware = (request: NextRequest) => {
  const requestHeaders = new Headers(request.headers);

  requestHeaders.set('x-pathname', request.nextUrl.pathname);

  return NextResponse.next({ request: { headers: requestHeaders } });
};
```

## Configuration

Each app has its own `next.config.js`. Shared values (e.g. image sizes) live in `packages/configurations/nextjs/`. Don't use options Next.js 15 removed or deprecated, such as `swcMinify`, `experimental.serverActions` or `images.domains` (use `images.remotePatterns`).
