import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    // Component and store tests need a DOM. Server tests opt out with `// @vitest-environment node`.
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
    css: false,
    restoreMocks: true,
    // Each jsdom worker costs a few hundred MB; the default of one per CPU exhausts memory on small machines.
    maxWorkers: 2,
  },
});
