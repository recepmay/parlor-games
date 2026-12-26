import coreWebVitals from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import perfectionist from 'eslint-plugin-perfectionist';

/** From the smallest building block to a whole page. A layer may only use itself and the layers before it. */
const COMPONENT_LAYERS = ['atoms', 'molecules', 'utilities', 'organisms', 'templates'];

const forbidImports = (files, group, message) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group, message }] }] },
});

/** Which folder may use which. See instructions/02-file-structure.md. */
const boundaries = [
  ...COMPONENT_LAYERS.slice(0, -1).map((layer, position) =>
    forbidImports(
      [`src/components/${layer}/**`],
      COMPONENT_LAYERS.slice(position + 1).map((bigger) => `@/components/${bigger}/**`),
      `A component in ${layer} cannot use a bigger building block.`
    )
  ),
  forbidImports(
    ['src/components/modules/*/**'],
    ['@/components/modules/**', '@/components/templates/**'],
    'A game stands on its own. Move what it shares with another game to src/libraries or to a shared component. Use a relative path for its own files.'
  ),
  forbidImports(
    ['src/libraries/**'],
    ['@/components/**', '@/app/**'],
    'The libraries do not know the components. Move what they share to src/types or src/libraries.'
  ),
  forbidImports(
    ['src/types/**'],
    ['@/components/**', '@/app/**', '@/libraries/**'],
    'Types stand on their own.'
  ),
];

const eslintConfig = [
  ...coreWebVitals,
  ...typescript,
  perfectionist.configs['recommended-natural'],
  prettier,
  ...boundaries,
  {
    ignores: [
      '.next/**',
      'coverage/**',
      'node_modules/**',
      'playwright-report/**',
      'scripts/**',
      'test-results/**',
    ],
  },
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
      // Blank lines set the steps of a function apart, and everything that takes more than one line.
      'padding-line-between-statements': [
        'error',
        {
          blankLine: 'always',
          next: '*',
          prev: ['directive', 'multiline-block-like', 'multiline-const'],
        },
        {
          blankLine: 'always',
          next: ['multiline-block-like', 'multiline-const', 'return'],
          prev: '*',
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
      // An empty line between neighbouring elements, so that each of them is easy to find.
      'react/jsx-newline': ['error', { prevent: false }],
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
