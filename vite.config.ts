import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // End-to-end tests in e2e/ belong to Playwright.
  test: { include: ['src/**/*.test.ts'] },
});
