import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['specs/{markup,scripts}/**/*.test.js'],
  },
});
