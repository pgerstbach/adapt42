import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // .upstream/ holds third-party checkouts; their test files are not ours to run.
    include: ['test/**/*.test.ts'],
  },
});
