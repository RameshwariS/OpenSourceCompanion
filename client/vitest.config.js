import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Component tests are the .jsx files. The .js files in tests/ check the production build with `node --test`.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.jsx'],
    setupFiles: ['tests/setup.js'],
    env: { VITE_API_URL: '' }, // a developer's own .env must not change the results
  },
});
