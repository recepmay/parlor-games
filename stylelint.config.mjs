/** @type {import('stylelint').Config} */
const stylelintConfig = {
  extends: ['stylelint-config-standard-scss'],
  rules: {
    'selector-class-pattern': '^[a-z][a-zA-Z0-9]+$',
    'scss/dollar-variable-pattern': '^[a-z][a-zA-Z0-9]+(-[a-z][a-zA-Z0-9]+)?$',
    'declaration-block-no-redundant-longhand-properties': true,
    'max-nesting-depth': 3,
  },
};

export default stylelintConfig;
