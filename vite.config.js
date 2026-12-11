import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite config for the Release-Plan Generator (static SPA, deployed to Netlify).
// base stays '/' (site served from the domain root); build output goes to dist/.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.{js,jsx}'],
  },
});
