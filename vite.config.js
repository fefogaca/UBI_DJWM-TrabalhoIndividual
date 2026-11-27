import { defineConfig } from 'vite';

export default defineConfig({
  // caminho relativo pra funcionar na raiz no preview e no pages
  base: './',
  build: {
    // o rapier compat embute o wasm então o aviso de chunk grande é normal
    chunkSizeWarningLimit: 4500,
  },
});
