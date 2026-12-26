# Naming Conventions

## Context

Consistent naming conventions prevent confusion, improve code readability, and make collaboration easier. Misaligned conventions cause friction and make code harder to maintain.

## Decision

Different types of code elements use different casing conventions for clarity and consistency.

## File and Directory Naming

### Directories

**Always use kebab-case for directory names.**

```txt
✅ Good:
components/
atoms/
user-profile/
login-form/
form-field/

❌ Bad:
Components/
Atoms/
userProfile/
user_profile/
UserProfile/
```

### Files

**Always use kebab-case for file names.**

```txt
✅ Good:
button.tsx
user-profile.tsx
login-form.module.scss
form-field.test.tsx
user-response.ts

❌ Bad:
Button.tsx
UserProfile.tsx
loginForm.tsx
FormField.test.tsx
apiClient.ts
user_response.ts
```

### File Categorization

Files can have categorization with a dot (`.`) separator:

```txt
✅ Examples:
component-name.tsx
component-name.stubs.ts
component-name.test.tsx
game-name.logic.ts
game-name.levels.ts
```

The part before the first dot is always the name of the folder, so `sea-battle.cpu.ts` and not `sea-battle-cpu.ts`.

## Code Naming (TypeScript/JavaScript)

### Variables

**Always use camelCase for variables.**

```tsx
✅ Good:
const userName = 'John';
const isLoading = false;
const userProfile = getUserProfile();

❌ Bad:
const UserName = 'John';
const user_name = 'John';
const user-name = 'John';
```

### No Abbreviations

**Always use full, descriptive names. This includes callback parameters, loop variables and catch parameters.**

Name a callback parameter after the item it represents, usually the singular of the collection. If that name is already taken in the scope, describe how it differs (e.g. `otherOrder`, `previousOrder`).

```tsx
✅ Good:
const activeOrders = orders.filter(order => !order.isCancelled);
const otherOrders = orders.filter(otherOrder => otherOrder.key !== order.key);
const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => { /* ... */ };
const total = prices.reduce((sum, price) => sum + price, 0);
items.map((item, index) => <Item key={index} {...item} />);

❌ Bad:
const activeOrders = orders.filter(o => !o.isCancelled);
const otherOrders = orders.filter(o2 => o2.key !== order.key);
const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => { /* ... */ };
const total = prices.reduce((acc, p) => acc + p, 0);
items.map((it, i) => <Item key={i} {...it} />);
```

### Functions

**Always use camelCase for functions.**

```tsx
✅ Good:
const getUserData = () => { /* ... */ };
const handleClick = () => { /* ... */ };
const formatDate = (date: Date) => { /* ... */ };

❌ Bad:
const GetUserData = () => { /* ... */ };
const handle_click = () => { /* ... */ };
const format-date = (date: Date) => { /* ... */ };
```

### Components

**Always use PascalCase for component names in code.**

Note: The **file** is still kebab-case, but the **component** export is PascalCase.

```tsx
// ✅ Good: File is button.tsx
export interface ButtonProps {
  children: React.ReactNode;
  variant: 'primary' | 'secondary';
}

const Button = ({ children, variant }: ButtonProps) => {
  return <button className={styles[variant]}>{children}</button>;
};

export default Button;

// Usage:
<Button variant="primary">Click me</Button>;

// ❌ Bad: Using camelCase for component
const button = ({ variant, children }: ButtonProps) => {
  return <button>{children}</button>;
};

// ❌ Bad: Using kebab-case for component
<button-component />;
```

### Interfaces and Types

**Always use PascalCase for interfaces and types.**

**Never prefix with `I` or `T` or suffix with `Type` or `Interface`.**

```tsx
✅ Good:
type Status = 'pending' | 'success' | 'error';

interface User {
  id: string;
  name: string;
}

interface ButtonProps {
  onClick?: () => void;
  variant: 'primary' | 'secondary';
}

❌ Bad - other casing:
type status = 'pending' | 'success';
interface user { /* ... */ }
interface buttonProps { /* ... */ }

❌ Bad - with prefixes/suffixes:
type TStatus = 'pending' | 'success';
interface IUser { /* ... */ }
interface ButtonPropsInterface { /* ... */ }

❌ Bad - component props without "Props" suffix:
interface Button { /* ... */ }

❌ Bad - too generic:
interface Props { /* ... */ }
```

### Constants

**Use UPPER_SNAKE_CASE for constants.**

```tsx
✅ Good:
const MAX_RETRY_COUNT = 3;
const API_BASE_URL = 'https://api.example.com';
const DEFAULT_TIMEOUT = 5000;

❌ Bad:
const maxRetryCount = 3;
const ApiBaseUrl = 'https://api.example.com';
```

### Class Names

**Use camelCase for CSS class names.**

```scss
✅good: .container {
  /* ... */
}
.buttonPrimary {
  /* ... */
}
.formField {
  /* ... */
}
.navBar {
  /* ... */
}
.isActive {
  /* ... */
}
.hasError {
  /* ... */
}

❌bad: .container-primary {
  /* ... */
}
.button_primary {
  /* ... */
}
.FormField {
  /* ... */
}
.nav-bar {
  /* ... */
}
.is-active {
  /* ... */
}
```

**State modifiers use camelCase with "is" or "has" prefix:**

```scss
✅good: .button.isActive {
  /* ... */
}
.input.hasError {
  /* ... */
}
.menu.isOpen {
  /* ... */
}

❌bad: .button.is-active {
  /* ... */
}
.input.has-error {
  /* ... */
}
.menu.active {
  /* ... */
}
```

## Summary Table

| Element              | Convention       | Example            |
| -------------------- | ---------------- | ------------------ |
| **Directories**      | kebab-case       | `user-profile/`    |
| **Files**            | kebab-case       | `user-profile.tsx` |
| **Variables**        | camelCase        | `userName`         |
| **Functions**        | camelCase        | `getUserData()`    |
| **Components**       | PascalCase       | `<UserProfile />`  |
| **Interfaces/Types** | PascalCase       | `UserProfileProps` |
| **Constants**        | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT`  |
| **CSS Classes**      | camelCase        | `.buttonPrimary`   |

## Critical Reminders

1. **File name is `user-profile.tsx`** but **component name is `UserProfile`**
2. **Never** use `I` prefix for interfaces or `T` for types
3. **Always** append `Props` to component prop interfaces
4. **Never** create generic `Props` interfaces
5. Component props must be `ComponentNameProps`, not `ComponentName`
6. **Never** abbreviate names: `order`, not `o`; `event`, not `e`; `index`, not `i`

## Consequences

**Positive:**

- Clear, consistent naming across the codebase
- Easy to distinguish between files, components, types, and variables
- Reduced cognitive load when reading code
- Better IDE autocomplete and search

**Negative:**

- Requires memorization and discipline
- Can be confusing for new developers
- Requires enforcement through linting and code review
