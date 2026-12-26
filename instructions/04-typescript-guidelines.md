# TypeScript Guidelines

## Context

TypeScript adds static typing to JavaScript, helping catch errors at compile time rather than runtime. Strong typing practices lead to more maintainable and reliable code.

## Decision

This project uses TypeScript in strict mode with comprehensive type checking.

## Configuration

### Required Compiler Options

```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "forceConsistentCasingInFileNames": true,
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "jsx": "react-jsx",
    "allowJs": false,
    "paths": { "@/*": ["./src/*"] }
  }
}
```

This shows the options that matter. `tsconfig.json` is the source of truth.

## Type Practices

### Never Use `any`

**The `any` type defeats the purpose of TypeScript.**

```tsx
// ❌ Bad: Using any
const processData = (data: any) => {
  return data.value; // No type safety!
};

// ✅ Good: Use unknown for truly unknown types
const processData = (data: unknown) => {
  if (typeof data === 'object' && data !== null && 'value' in data) {
    return (data as { value: string }).value;
  }

  throw new Error('Invalid data');
};

// ✅ Better: Use proper types
interface Data {
  value: string;
}

const processData = (data: Data) => {
  return data.value;
};
```

### Interfaces vs Types

**Prefer `interface` for object shapes, `type` for unions/intersections.**

```tsx
// ✅ Good: Interface for object shape
interface User {
  id: string;
  name: string;
  email: string;
}

// ✅ Good: Type for union
type Status = 'idle' | 'loading' | 'success' | 'error';

// ✅ Good: Type for intersection
type UserWithPermissions = User & {
  permissions: string[];
};

// ❌ Bad: Type for simple object (use interface)
type User = {
  id: string;
  name: string;
};
```

### Component Props

**Always define and export prop interfaces.**

```tsx
// ✅ Good: Exported props interface
export interface ButtonProps {
  children: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  size?: 'small' | 'medium' | 'large';
  variant?: 'primary' | 'secondary' | 'tertiary';
}

const Button = ({
  children,
  disabled = false,
  loading = false,
  onClick,
  size = 'medium',
  variant = 'primary',
}: ButtonProps) => {
  // Implementation
};

Button.displayName = 'Button';

export default Button;

// ❌ Bad: Inline props without export
const Button = ({ children, onClick }: { children: React.ReactNode; onClick: () => void }) => {
  // Implementation
};

// ❌ Bad: Props not exported
interface ButtonProps {
  /* ... */
}

const Button = (props: ButtonProps) => {
  /* ... */
};

Button.displayName = 'Button';

export default Button; // ButtonProps not exported!
```

### Generics

**Use generics for reusable, type-safe components.**

```tsx
// ✅ Good: Generic component
export interface ListProps<T> {
  keyExtractor: (item: T) => string;
  items: T[];
  renderItem: (item: T) => React.ReactNode;
}

const List = <T,>({ keyExtractor, items, renderItem }: ListProps<T>) => {
  return (
    <ul>
      {items.map((item) => (
        <li key={keyExtractor(item)}>{renderItem(item)}</li>
      ))}
    </ul>
  );
};

export default List;

// Usage with full type safety:
<List<User>
  items={users}
  renderItem={(user) => <span>{user.name}</span>}
  keyExtractor={(user) => user.id}
/>;
```

### Return Types

**Explicitly type function returns for complex functions.**

```tsx
// ✅ Good: Explicit return type
const getUserById = (id: string): User | null => {
  const user = users.find((u) => u.id === id);

  return user ?? null;
};

// ✅ Good: Explicit async return type
const fetchUser = async (id: string): Promise<User> => {
  const response = await fetch(`/api/users/${id}`);

  return response.json();
};

// ✅ Acceptable: Inferred for simple cases
const formatName = (first: string, last: string) => {
  return `${first} ${last}`;
};
```

### Type Assertions

**Use type assertions sparingly and safely.**

```tsx
// ❌ Bad: Unsafe assertion
const data = response as User; // What if response isn't a User?

// ✅ Good: Validate before asserting
const isUser = (data: unknown): data is User => {
  return (
    typeof data === 'object' && data !== null && 'id' in data && 'name' in data && 'email' in data
  );
};

if (isUser(response)) {
  const user = response; // Type is now User
}

// ✅ Good: Type guard
const assertIsUser = (data: unknown): asserts data is User => {
  if (!isUser(data)) {
    throw new Error('Not a valid user');
  }
};

assertIsUser(response);
const user = response; // Type is now User
```

### Null and Undefined

**Be explicit about nullable values.**

```tsx
// ✅ Good: Explicit optional
interface User {
  avatar: string | null; // Explicitly nullable
  id: string;
  name: string;
  nickname?: string; // Optional
}

// ❌ Bad: Implicit undefined
interface User {
  avatar: string; // Can this be null?
  id: string;
  name: string;
  nickname: string; // Should this be optional?
}

// ✅ Good: Handle nullability
const getUserNickname = (user: User): string => {
  return user.nickname ?? user.name;
};
```

## Shared Types

Types used by more than one module live in `src/types/` (for example `game.ts` with `GameProps`, `Outcome` and `GameMeta`). A type used by one component stays next to it. Stub data for shared types goes in a `.stubs.ts` file (for example `src/types/game.stubs.ts`).

SCSS module typings come from Next.js (`next-env.d.ts`), so there is no need for a custom declaration.

## Type Imports

**Use type-only imports when importing types.**

```tsx
// ✅ Good: Type-only import
import type { User } from './types';
import type { ButtonProps } from './button';

// ✅ Also good: Inline type imports
import { type User, type Organization } from './types';

// ❌ Bad: Regular import for types (increases bundle size)
import { User } from './types';
```

## Commands

Run type checking:

```bash
npm run check-types
```

## Consequences

**Positive:**

- Catches errors at compile time
- Excellent IDE autocomplete and IntelliSense
- Self-documenting code
- Safer refactoring

**Negative:**

- Requires learning TypeScript syntax
- Can slow down initial development
- Sometimes requires complex type gymnastics
- Strict mode can be frustrating initially
