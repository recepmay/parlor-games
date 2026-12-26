/** @type {import('stylelint').Config} */
const stylelintConfig = {
  extends: ['stylelint-config-standard-scss'],
  rules: {
    'declaration-block-no-redundant-longhand-properties': true,
    'max-nesting-depth': 3,
    'scss/dollar-variable-pattern': '^[a-z][a-zA-Z0-9]+(-[a-z][a-zA-Z0-9]+)?$',
    'selector-class-pattern': '^[a-z][a-zA-Z0-9]+$',
  },
};

export default stylelintConfig;
