import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Libraries change rarely, so keep them in their own file: a normal
        // app update then re-downloads only our own code, not React again.
        manualChunks(id) {
          if (id.includes('node_modules/xlsx') || id.includes('node_modules/codepage') || id.includes('node_modules/cfb') || id.includes('node_modules/ssf') || id.includes('node_modules/adler-32') || id.includes('node_modules/crc-32')) return 'xlsx';
          if (id.includes('node_modules')) return 'vendor';
        },
      },
    },
  },
  server: {
    port: 3000,
    open: true,
  },
});
