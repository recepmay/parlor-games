import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    coverage: {
      exclude: ['src/**/*.stubs.{ts,tsx}', 'src/**/*.test.{ts,tsx}', 'src/types/**'],
      include: ['src/**/*.{ts,tsx}'],
      reporter: ['text-summary', 'html'],
      // A little below what the tests cover now. Raise them when the tests grow.
      thresholds: { branches: 86, functions: 92, lines: 94, statements: 93 },
    },
    // Component tests (.test.tsx) opt in to jsdom with a `@vitest-environment jsdom` docblock.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
    // A few tests play a whole game, which takes longer than the default 5 s on a busy machine.
    testTimeout: 20_000,
  },
});
