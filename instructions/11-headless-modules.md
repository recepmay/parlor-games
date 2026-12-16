# Headless Modules

## Context

Headless modules (`*HeadlessModuleDto`) arrive from the CMS without their content. The page only gets the identifiers (`id`, `pageId`, `parameters`), and the module fetches its own data on the client. Earlier modules fetched data inside the rendering component, which made them impossible to show in Storybook without a mock server and hard to test.

## Decision

Every headless module is split into a **container** that fetches data and a **pure component** that renders it. The data comes from a single **mock** that is shared by the Storybook stubs and the MSW handlers.

Reference implementations: `blocks/my-trip-wishlist` and `blocks/excursions`.

## File Overview

```txt
packages/
├── components/blocks/[module-name]/
│   ├── [module-name]-container.tsx   # Fetches data, renders the component
│   ├── [module-name].tsx             # Pure component, data via props
│   ├── [module-name].module.scss
│   ├── [module-name].stories.tsx
│   └── [module-name].stubs.ts        # Spreads the mock
│
├── components/utilities/content-modules/
│   └── [flow]-module-list/           # Registers the container for the $type
│
└── integrations/content/
    ├── content-modules/[module-name]/
    │   ├── [module-name].fetch.ts    # Server side fetch against the CMS
    │   ├── [module-name].handler.ts  # Next.js API route handler
    │   ├── [module-name].hooks.ts    # useQuery hook calling the API route
    │   └── [module-name].mock.ts     # Static mock data
    │
    ├── handlers.ts                   # MSW handlers serving the mock
    └── utils.ts                      # QueryId enum

apps/[app-name]/src/pages/api/content-modules/
└── [module-name].ts                  # Re-exports the handler, one per app
```

## Steps

### 1. Integration

Create `packages/integrations/content/content-modules/[module-name]/` with the fetch, handler and hook. Copy them from an existing module, e.g. `my-trip-wishlist`, and follow the [TanStack Query instructions](./tanstack-query.instructions.md).

- **Fetch:** calls `v1/ContentModules/Get[ModuleName]Module` through `contentClient`.
- **Handler:** reads `bookingStateId`, `id` and `pageId` from the query and returns the fetch response.
- **Hook:** `useQuery[ModuleName]` calls `/api/content-modules/[module-name]`, keyed on a new `QueryId.[MODULE_NAME]` in `integrations/content/utils.ts`.

Then add the API route to **every** app in `apps/*/src/pages/api/content-modules/[module-name].ts`:

```ts
import handleContentModules[ModuleName] from '@/integrations/content/content-modules/[module-name]/[module-name].handler';

export default handleContentModules[ModuleName];
```

### 2. Mock

`[module-name].mock.ts` exports **one static object** typed as the module DTO. Keep it small: one or two items are enough to show the module.

- ✅ A plain object, like `my-trip-wishlist.mock.ts`
- ❌ In-memory state, builder functions or business logic. The mock is data, not a fake backend.

```ts
const mockContentModules[ModuleName]: Content.Components['[ModuleName]ModuleDto'] = {
  $type: '[ModuleName]ModuleDto',
  // ...
};

export default mockContentModules[ModuleName];
```

Serve it from `packages/integrations/content/handlers.ts` so `npm run dev-mock` works:

```ts
http.get('/api/content-modules/[module-name]', async () => {
  return HttpResponse.json(mockContentModules[ModuleName], { status: 200 });
}),
```

Mutations used by the module (add, delete, …) get a handler in the same file that simply returns success.

### 3. Pure Component

`[module-name].tsx` receives the module data as **optional props**, plus `isLoading` and `isFetching`. It does not call the query hook.

- `isLoading`: render the loading skeleton. For booking extras, use `<BookingExtraTeaser isLoading />`.
- `isFetching`: keep the content on screen and show a busy state. Do not swap in the skeleton, because that would unmount open modals.
- The identifiers (`id`, `pageId`, `parameters`) stay as props when the component runs mutations.
- Mutation hooks and UI-only context (e.g. scrolling to an anchor) may stay in the component. See `my-trip-wishlist.tsx`.

```tsx
export interface [ModuleName]Props extends ModuleWrapperProps {
  /** The items to show */
  items?: Content.Components['[ModuleName]ModuleDto']['items'];
  /** Whether the module is fetching */
  isFetching?: boolean;
  /** Whether the module is loading */
  isLoading?: boolean;
  // ...identifiers
}
```

### 4. Container

`[module-name]-container.tsx` owns the data:

- **Fetching:** calls `useQuery[ModuleName]` with `{ ...parameters, id, pageId }`.
- **Side effects that depend on the response:** for example, reporting completeness to the booking flow with `updateModuleStatus`.
- **Rendering:** `isLoading` → the component with `isLoading`. No data → `null`. Otherwise → the component with the data and `isFetching`.

```tsx
const [ModuleName]Container = ({ id, pageId, parameters }: [ModuleName]ContainerProps) => {
  const { data, isFetching, isLoading } = useQuery[ModuleName]({
    parameters: { ...parameters, id, pageId },
  });

  if (isLoading) return <[ModuleName] id={id} isLoading pageId={pageId} parameters={parameters} />;

  if (!data) return null;

  return <[ModuleName] {...data} isFetching={isFetching} />;
};
```

### 5. Registration

In the module list for the flow it appears in, e.g. `booking-flow-module-list.tsx`:

- Dynamically import the **container**, not the component.
- Add the `$type: '[ModuleName]HeadlessModuleDto'` union member typed with `[ModuleName]ContainerProps`.
- Map the `$type` to the container.

### 6. Stubs and Stories

The stubs spread the mock, so Storybook renders real data without MSW:

```ts
import mockContentModules[ModuleName] from '@/integrations/content/content-modules/[module-name]/[module-name].mock';
import { [ModuleName]Props } from './[module-name]';

const defaultStub: [ModuleName]Props = {
  ...mockContentModules[ModuleName],
};

const isLoadingStub: [ModuleName]Props = {
  ...defaultStub,
  isLoading: true,
};

export default <{ [key: string]: [ModuleName]Props }>{
  default: defaultStub,
  isLoading: isLoadingStub,
};
```

Stories target the **pure component** and include at least `Default` and `IsLoading`.

## Checklist

- [ ] Fetch, handler and hook in `integrations/content/content-modules/[module-name]/`
- [ ] `QueryId` added
- [ ] API route added to every app
- [ ] Static mock plus handlers in `integrations/content/handlers.ts`
- [ ] Pure component without the query hook, with `isLoading` and `isFetching`
- [ ] Container fetching the data
- [ ] Container registered in the module list
- [ ] Stubs spreading the mock, stories `Default` and `IsLoading`

## Consequences

**Positive:**

- Modules render in Storybook and tests from plain props
- One mock feeds Storybook, tests and `dev-mock`
- Loading and fetching states are consistent across modules

**Negative:**

- More files per module
- Interactions that refetch (e.g. saving) don't update the data in Storybook, because stories pass fixed props
