import * as THREE from 'three';
import { SHEETS, IMAGES } from '../Animation/sheets.js';

// O Vite resolve estes ficheiros para URLs com hash na build (funciona em subcaminhos).
const files = import.meta.glob('../assets/sprites/*.png', { eager: true, query: '?url', import: 'default' });

function urlFor(file) {
  const url = files[`../assets/sprites/${file}`];
  if (!url) throw new Error(`Asset em falta: ${file}`);
  return url;
}

/**
 * Carrega todas as folhas de sprites e imagens como texturas do Three.js
 * (filtro "nearest" para manter o pixel art nítido).
 * @returns {Promise<Record<string, THREE.Texture>>}
 */
export async function loadTextures() {
  const loader = new THREE.TextureLoader();
  const entries = [
    ...Object.entries(SHEETS).map(([name, sheet]) => [name, sheet.file]),
    ...Object.entries(IMAGES),
  ];
  const textures = await Promise.all(entries.map(async ([name, file]) => {
    const texture = await loader.loadAsync(urlFor(file));
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    return [name, texture];
  }));
  return Object.fromEntries(textures);
}

/** URL de uma imagem para usar no DOM (logótipo, ícones de energia). */
export function imageUrl(name) {
  return urlFor(IMAGES[name]);
}
