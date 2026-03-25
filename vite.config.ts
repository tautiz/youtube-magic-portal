import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

export default defineConfig({
  plugins: [
    dts({
      insertTypesEntry: true,
      include: ['src/**/*.ts']
    })
  ],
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
