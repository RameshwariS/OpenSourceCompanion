import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { PRODUCT_NAME } from './src/config/brand.js';

// index.html can't import, so it writes %PRODUCT_NAME% instead
const productName = {
  name: 'product-name',
  transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%PRODUCT_NAME%', PRODUCT_NAME) },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), productName],
  server: {
    port: 5173,
    // In development, forward /api/* to the Express server
        proxy: {
      '/api': 'http://localhost:5000',
      // Socket.io connects to the same origin, so the cookie flows. `ws` enables WebSockets.
      '/socket.io': { target: 'http://localhost:5000', ws: true },
    },
  },
});