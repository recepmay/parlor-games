---
applyTo: 'packages/integrations/**/*.ts'
---

# TanStack Query Instructions

## General Guidelines

- Use TanStack Query for all data fetching operations
- Follow the established patterns in the `packages/libraries` directory
- Maintain consistency with the monorepo structure and shared utilities
- Use TypeScript for all query definitions and return types

## Query Structure

### Query Keys

- Use consistent, hierarchical query key patterns
- Include relevant parameters and filters in query keys
- Use the format: `[domain, action, ...params]`

```typescript
// Good examples
const queryKey = ['travel', 'bookings', { userId, status }];
const queryKey = ['destinations', 'search', { query, filters }];
const queryKey = ['user', 'profile', userId];
```

### Query Functions

- Create dedicated query functions in separate files
- Use the existing formatters from `packages/libraries/formatters/`
- Leverage utility functions from `packages/libraries/utilities/`
- Handle errors consistently across all queries

```typescript
import { formatPrice } from '@/libraries/formatters/format-price';
import { formatUrlWithParameters } from '@/libraries/formatters/format-url-with-parameters';

export const fetchBookings = async (params: BookingParams) => {
  const url = formatUrlWithParameters('/api/bookings', params);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch bookings: ${response.statusText}`);
  }
  const data = await response.json();
  return data;
};
```

## Hooks Patterns

### Custom Query Hooks

- Create custom hooks that encapsulate query logic
- Use the existing hook patterns from `packages/libraries/hooks/`
- Include proper loading, error, and success states
- Use consistent naming: `use[Entity][Action]Query`

```typescript
import { useQuery } from '@tanstack/react-query';
import { useClientOnlyValue } from '@/libraries/hooks/use-client-only-value';

export const useBookingsQuery = (userId: string, options?: UseQueryOptions) => {
  const isClient = useClientOnlyValue(true, false);

  return useQuery({
    queryKey: ['bookings', 'user', userId],
    queryFn: () => fetchBookings({ userId }),
    enabled: !!userId && isClient,
    staleTime: 5 * 60 * 1000, // 5 minutes
    ...options,
  });
};
```

### Mutation Hooks

- Follow similar patterns for mutations
- Include optimistic updates where appropriate
- Handle error states properly
- Use consistent naming: `use[Entity][Action]Mutation`

```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';

export const useCreateBookingMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createBooking,
    onSuccess: (data, variables) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['user', 'bookings', variables.userId] });
    },
    onError: error => {
      console.error('Failed to create booking:', error);
    },
  });
};
```

## Integration with App Context

- Utilize the app context from `packages/libraries/contexts/app-context.tsx`
- Access user data and app state through the context when needed
- Ensure queries are properly scoped to the current user/brand

```typescript
import { useAppContext } from '@/libraries/contexts/app-context';

export const useUserBookingsQuery = () => {
  const { accessToken, bookingContextId } = useAppContext();

  return useQuery({
    queryKey: ['bookings', 'user', user?.id, brand],
    queryFn: () => fetchUserBookings(user?.id, brand),
    enabled: !!user?.id,
  });
};
```

## Error Handling

- Use consistent error handling patterns
- Leverage existing error handling utilities if available
- Provide meaningful error messages to users
- Log errors appropriately for debugging

```typescript
export const useBookingsQuery = (userId: string) => {
  return useQuery({
    queryKey: ['bookings', userId],
    queryFn: () => fetchBookings(userId),
    throwOnError: false,
    retry: (failureCount, error) => {
      // Don't retry on 4xx errors
      if (error instanceof Error && error.message.includes('4')) {
        return false;
      }
      return failureCount < 3;
    },
  });
};
```

## Data Formatting

- Use the formatters from `packages/libraries/formatters/` for consistent data presentation
- Format data at the query level when possible
- Maintain separation between raw API data and formatted display data

```typescript
import { formatPrice } from '@/libraries/formatters/format-price';
import { formatDate } from '@/libraries/formatters/date-formatting';

export const useBookingQuery = (bookingId: string) => {
  return useQuery({
    queryKey: ['booking', bookingId],
    queryFn: () => fetchBooking(bookingId),
    select: data => ({
      ...data,
      formattedPrice: formatPrice(data.price, data.currency),
      formattedDate: formatDate(data.bookingDate),
    }),
  });
};
```

## Performance Optimization

- Use appropriate `staleTime` and `cacheTime` values
- Implement proper query invalidation strategies
- Use `select` to transform data and prevent unnecessary re-renders
- Leverage React Query's built-in optimizations

```typescript
export const useOptimizedBookingsQuery = (userId: string) => {
  return useQuery({
    queryKey: ['bookings', userId],
    queryFn: () => fetchBookings(userId),
    staleTime: 10 * 60 * 1000, // 10 minutes
    cacheTime: 30 * 60 * 1000, // 30 minutes
    select: useCallback(data => data.filter(booking => booking.isActive), []),
  });
};
```

## Testing Considerations

- Create mock query clients for testing
- Use the test helpers pattern if available in the utilities
- Ensure queries are properly mocked in component tests

```typescript
// In test files
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
```
