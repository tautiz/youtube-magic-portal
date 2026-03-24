import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: 'src/main.ts',
      name: 'MagicPortal',
      formats: ['es', 'umd'],
      fileName: (format) => `magic-portal.${format}.js`
    },
    rollupOptions: {
      // By not externalizing three.js, we bundle it inside out component
      // allowing it to be a 100% plug & play zero-dependency script for any user!
    }
  }
});
