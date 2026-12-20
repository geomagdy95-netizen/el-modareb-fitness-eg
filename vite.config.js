import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('lucide-react')) return 'icons';
            return 'vendor';
          }
          if (id.includes('src/data/egyptianRecipes') || id.includes('src/data/pantryCatalog')) {
            return 'recipes-data';
          }
          if (id.includes('src/data/exerciseLibrary')) {
            return 'exercise-library';
          }
          if (id.includes('src/data/dohaPlanData')) {
            return 'doha-plan';
          }
          return undefined;
        },
      },
    },
  },
});
