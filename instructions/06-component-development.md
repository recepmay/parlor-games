# Component Development

## Context

Components should be easy to extract, test, and reuse. When components rely on external data, state, or context, they become tightly coupled and difficult to move or test in isolation.

## Decision

All components must be **pure** and **data-driven** through props. This ensures components are portable, testable, and reusable.

## Pure Component Principles

### Definition

A pure component:

- Receives all data via props
- Has no external dependencies (no context, no global state)
- Can be extracted and moved anywhere
- Easy to test in isolation
- Predictable behavior based on props

### Component File Requirements

Every component MUST have:

1. **Rendering** - `.tsx` file with component implementation
2. **Stories** - `.stories.tsx` file for Storybook
3. **Stubs** - `.stubs.ts` file with mock data
4. **Tests** - `.test.tsx` file with unit tests

## File Structure

### Simple Component

```txt
button/
├── button.tsx           # Component implementation
├── button.stories.tsx   # Storybook stories
├── button.stubs.ts      # Mock data for stories/tests
└── button.test.tsx      # Unit tests
```

### Complex Component with Sub-components

```txt
login-form/
├── components/
│  └── login-form-header.tsx
│
├── login-form.tsx
├── login-form.stories.tsx
├── login-form.stubs.ts
└── login-form.test.tsx
```

**Note:** Only the main component has stories, stubs and tests. Sub-components are tested through the main component.

## Component Implementation

### Basic Component Example

```tsx
// button.tsx
import styles from './button.module.scss';

export interface ButtonProps {
  children: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  size?: 'small' | 'medium' | 'large';
  variant?: 'primary' | 'secondary' | 'tertiary';
}

const Button = ({ children, disabled = false, loading = false, onClick, size = 'medium', variant = 'primary' }: ButtonProps) => {
  return (
    <button className={`${styles.button} ${styles[variant]} ${styles[size]}`} disabled={disabled || loading} onClick={onClick}>
      {loading ? 'Loading...' : children}
    </button>
  );
};

export default Button;
```

### Stubs File

```tsx
// button.stubs.ts
import type { ButtonProps } from './button';

const defaultStub: ButtonProps = {
  children: 'Click me',
  variant: 'primary',
  size: 'medium',
};

const disabledStub: ButtonProps = {
  ...defaultStub,
  disabled: true,
};

export default {
  default: defaultStub,
  disabled: disabledStub,
};
```

### Stories File

```tsx
// button.stories.tsx
import type { Meta, StoryObj } from '@storybook/react';
import Button from './button';
import buttonStubs from './button.stubs';

type Story = StoryObj<typeof Button>;

const meta: Meta<typeof Button> = {
  args: buttonStubs.default,
  component: Button,
  title: 'Button',
};

export const Default: Story = {};

export const Disabled: Story = {
  args: buttonStubs.disabled,
};

export default meta;
```

### Test File

Keep the test files concise and testing the crucial functionality. We don´t need over extensive testing.

Refrain from adding arbitrary tests where we only test for result of being truthy. Make concise, relevant, useful and spcific tests.

Every main component test includes one `jest-axe` check (see [Accessibility](./12-accessibility.md)).

```tsx
// button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { axe } from 'jest-axe';
import Button from './button';
import buttonStubs from './button.stubs';

describe('Button', () => {
  it('renders children correctly', () => {
    render(<Button {...buttonStubs.default} />);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = jest.fn();
    render(<Button {...buttonStubs.default} onClick={handleClick} />);

    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('disables button when disabled prop is true', () => {
    render(<Button {...buttonStubs.disabled} />);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Button {...buttonStubs.default} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
```

## Anti-Patterns to Avoid

### ❌ Bad: External Dependencies

```tsx
// ❌ Don't use context directly in components
const Button = () => {
  const { theme } = useTheme(); // External dependency!
  return <button className={theme.button}>Click</button>;
};

// ✅ Good: Pass data via props
interface ButtonProps {
  theme: 'light' | 'dark';
}

const Button = ({ theme }: ButtonProps) => {
  return <button className={styles[theme]}>Click</button>;
};
```

### ❌ Bad: Global State

```tsx
// ❌ Don't access global state directly
const UserProfile = () => {
  const user = useSelector(selectCurrentUser); // Global state!
  return <div>{user.name}</div>;
};

// ✅ Good: Pass data via props
interface UserProfileProps {
  user: User;
}

const UserProfile = ({ user }: UserProfileProps) => {
  return <div>{user.name}</div>;
};
```

### ❌ Bad: Data Fetching Inside Components

```tsx
// ❌ Don't fetch data inside components
const UserProfile = ({ userId }: { userId: string }) => {
  const [user, setUser] = useState<User>();

  useEffect(() => {
    fetchUser(userId).then(setUser);
  }, [userId]);

  return <div>{user?.name}</div>;
};

// ✅ Good: Fetch data outside and pass as props
interface UserProfileProps {
  user: User;
}

const UserProfile = ({ user }: UserProfileProps) => {
  return <div>{user.name}</div>;
};
```

## Wrapper Components Pattern

When you need to connect pure components to data sources, use **wrapper components**:

```tsx
// user-profile.tsx (pure component)
export interface UserProfileProps {
  user: User;
  onEdit: () => void;
}

const UserProfile = ({ user, onEdit }: UserProfileProps) => {
  return (
    <div className={styles.profile}>
      <h2>{user.name}</h2>
      <button onClick={onEdit}>Edit</button>
    </div>
  );
};

UserProfile.displayName = 'UserProfile';

export default UserProfile;
```

```tsx
// user-profile.container.tsx (container with data fetching)
import UserProfile from './user-profile';

interface UserProfileContainerProps {
  userId: string;
}

const UserProfileContainer = ({ userId }: UserProfileContainerProps) => {
  const user = useUser(userId); // Fetch data here
  const { openEditModal } = useEditUser();

  if (!user) return <Loading />;

  return <UserProfile user={user} onEdit={openEditModal} />;
};

UserProfileContainer.displayName = 'UserProfileContainer';

export default UserProfileContainer;
```

## When to Split Components

Split a component into sub-components when:

- Component becomes too large (>200 lines)
- A section is reused multiple times
- Logic becomes too complex
- Testing becomes difficult

**Remember:** Only main components need stories and stubs.

## Consequences

**Positive:**

- Easy to test in isolation
- Highly reusable
- Easy to extract and move
- Predictable behavior
- Storybook works seamlessly

**Negative:**

- Requires more planning
- More boilerplate (props passing)
- Need container components for data fetching
- Can feel over-engineered for simple cases
