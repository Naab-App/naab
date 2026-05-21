import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@convex-be': path.resolve(import.meta.dirname, 'convex-dist/convex')
    }
  },
  test: {
    include: ['src/**/*.test.ts']
  }
});
