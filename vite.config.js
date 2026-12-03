import { defineConfig } from 'vite';

export default defineConfig({
  // Caminhos relativos: a mesma build funciona na raiz, em `npm run preview`
  // e no subcaminho do GitHub Pages (/UBI_DJWM-TrabalhoIndividual/).
  base: './',
  build: {
    // O Rapier "compat" embute o WASM em base64 (~3,3 MB). O aviso de chunk
    // grande é esperado para esta dependência e não indica um problema.
    chunkSizeWarningLimit: 4500,
  },
});
