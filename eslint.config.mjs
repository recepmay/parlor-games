import coreWebVitals from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import perfectionist from 'eslint-plugin-perfectionist';

const eslintConfig = [
  ...coreWebVitals,
  ...typescript,
  perfectionist.configs['recommended-natural'],
  prettier,
  { ignores: ['.next/**', 'coverage/**', 'node_modules/**', 'scripts/**'] },
  {
    rules: {
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/naming-convention': [
        'error',
        {
          custom: { match: false, regex: '^(I|T)[A-Z]|(Interface|Type)$' },
          format: ['PascalCase'],
          selector: 'typeLike',
        },
      ],
      // Names describe what they hold. `t` (translate), `x`/`y` (coordinates) and `id` are the only short names.
      'id-length': [
        'error',
        {
          exceptions: ['_', 'as', 'el', 'id', 't', 'to', 'ui', 'x', 'y'],
          min: 3,
          properties: 'never',
        },
      ],
    },
  },
  {
    // WCAG checks on every component. eslint-config-next already registers the jsx-a11y plugin; this turns on its strict rule set.
    files: ['src/**/*.tsx'],
    rules: jsxA11y.flatConfigs.strict.rules,
  },
  {
    // No hard-coded UI copy: strings must come from src/locales. JSX text nodes are flagged.
    files: ['src/**/*.tsx'],
    rules: {
      'react/jsx-no-literals': [
        'error',
        {
          allowedStrings: ['·', '/', '–', '×', ':', '%', '+', '−', '-', '(', ')', '?'],
          noStrings: false,
        },
      ],
    },
  },
];

export default eslintConfig;
