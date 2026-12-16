# Design System

## Context

A well-structured design system improves component reusability and creates a shared language between developers and designers. Without clear organization, components become difficult to find, understand, and maintain.

## Decision

We use an **extended Atomic Design methodology** for organizing UI components. This creates a clear hierarchy from simple to complex components.

## Component Hierarchy

### 1. Utilities (`components/utilities/`)

The "invisible" components used primarily for layout purposes:

- `<BottomSheet />`
- `<Column />`
- `<Container />`
- `<Link />`
- `<Modal />`
- `<Screen />`

### 2. Atoms (`components/atoms/`)

The smallest, indivisible UI elements. Cannot be broken down further:

- `<Icon />`
- `<Image />`
- `<Spinner />`
- `<Typography />`

**Characteristics:**

- No dependencies on other components
- Highly reusable and generic
- Pure presentation, no business logic

**Example:**

```tsx
// ✅ Good: Atom component
export interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
}

const Button = ({ children, onClick, variant = 'primary' }: ButtonProps) => {
  return (
    <button onClick={onClick} className={styles[variant]}>
      {children}
    </button>
  );
};

Button.displayName = 'Button';

export default Button;
```

### 3. Molecules (`components/molecules/`)

Simple combinations of atoms with limited functionality:

- `<Button />`
- `<Checkbox />`
- `<Input />`
- `<Radiobutton />`
- `<Tag />`

**Characteristics:**

- Composed of atoms
- Still generic and reusable
- May include simple interactions

**Example:**

```tsx
// ✅ Good: Molecule component
export interface FormFieldProps {
  children: React.ReactNode;
  error?: string;
  label: string;
}

const FormField = ({ children, error, label }: FormFieldProps) => {
  return (
    <div className={styles.formField}>
      <Label>{label}</Label>

      {children}

      {error && <Text variant="error">{error}</Text>}
    </div>
  );
};

FormField.displayName = 'FormField';

export default FormField;
```

### 4. Organisms (`components/organisms/`)

Complex components composed of molecules and atoms:

- `<CardList />`
- `<Copy />`
- `<CopyAndMedia />`
- `<Footer />`
- `<Slider />`

**Characteristics:**

- Composed of molecules and/or atoms
- May contain business logic
- Represent distinct sections of an interface

**Example:**

```tsx
// ✅ Good: Organism component
export interface LoginFormProps {
  error?: string;
  onSubmit: (data: LoginData) => void;
}

const LoginForm = ({ error, onSubmit }: LoginFormProps) => {
  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.loginForm}>
      <FormField label="Email" error={errors.email}>
        <Input type="email" {...register('email')} />
      </FormField>
      <FormField label="Password" error={errors.password}>
        <Input type="password" {...register('password')} />
      </FormField>
      {error && <Text variant="error">{error}</Text>}
      <Button type="submit">Log In</Button>
    </form>
  );
};

LoginForm.displayName = 'LoginForm';

export default LoginForm;
```

### 5. Modules (`components/modules/`)

### 6. Templates (`components/templates/`)

Page-level layouts defining structure without real data:

- `<ErrorScreen />`
- `<HomeScreen />`

**Characteristics:**

- Define page structure and placement
- No real data, only placeholders
- Reusable across multiple pages

**Example:**

```tsx
// ✅ Good: Template component
export interface DashboardTemplateProps {
  content: React.ReactNode;
  header: React.ReactNode;
  sidebar: React.ReactNode;
}

const DashboardTemplate = ({ content, header, sidebar }: DashboardTemplateProps) => {
  return (
    <div className={styles.dashboard}>
      <header>{header}</header>

      <aside>{sidebar}</aside>

      <main>{content}</main>
    </div>
  );
};

DashboardTemplate.displayName = 'DashboardTemplate';

export default DashboardTemplate;
```

### 7. Pages (`app/` directory)

Route-level components with real data:

- `<HomeRoute />`
- Instances of templates with actual data
- Connect to APIs, context, and state management

## Component Directory Structure

```txt
components/
├── atoms/
│   └── button/
│       ├── button.tsx
│       ├── button.stories.tsx
│       ├── button.stubs.ts
│       └── button.test.tsx
│
├── modules/
├── molecules/
│   └── form-field/
│       ├── form-field.tsx
│       ├── form-field.stories.tsx
│       ├── form-field.stubs.ts
│       └── form-field.test.tsx
│
├── organisms/
│   └── login-form/
│       ├── components/
│       │   └── sub-component.tsx
│       │
│       ├── login-form.tsx
│       ├── login-form.stories.tsx
│       ├── login-form.stubs.ts
│       └── login-form.test.tsx
│
├── templates/
└── utilities/
```

## Consequences

**Positive:**

- Clear component hierarchy
- Easy to locate components
- Shared vocabulary with design team
- Natural component composition

**Negative:**

- Requires discipline to categorize correctly
- Sometimes boundary between levels is unclear
- Team must learn Atomic Design methodology
