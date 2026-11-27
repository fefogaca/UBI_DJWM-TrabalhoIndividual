import * as THREE from 'three';
import { SHEETS, IMAGES } from '../Animation/sheets.js';

// o vite troca esses arquivos por url com hash na build
const files = import.meta.glob('../assets/sprites/*.png', { eager: true, query: '?url', import: 'default' });

function urlFor(file) {
  const url = files[`../assets/sprites/${file}`];
  if (!url) throw new Error(`Asset em falta: ${file}`);
  return url;
}

// carrega as folhas como texturas do three com filtro nearest pro pixel art ficar nítido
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

// url de imagem pra usar no dom
export function imageUrl(name) {
  return urlFor(IMAGES[name]);
}
