/*
 * A pixel art no repositório tem de ser a que o gerador produz hoje.
 * Compara os pixels e não os bytes dos PNG: o zlib comprime de forma
 * diferente em macOS e em Linux, mas a imagem descomprimida é a mesma.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';

const FILES = [
  ...readdirSync('src/assets/sprites').filter((f) => f.endsWith('.png')).map((f) => join('src/assets/sprites', f)),
  'public/favicon.png',
];

/** Cabeçalho (IHDR) e dados da imagem descomprimidos. */
function pixels(file) {
  const png = readFileSync(file);
  const idat = [];
  let header = null;
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at);
    const type = png.toString('ascii', at + 4, at + 8);
    const data = png.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') header = data.toString('hex');
    if (type === 'IDAT') idat.push(data);
    at += 12 + length;
  }
  return `${header}:${inflateSync(Buffer.concat(idat)).toString('base64')}`;
}

const before = new Map(FILES.map((f) => [f, pixels(f)]));
execFileSync(process.execPath, ['tools/generate-assets.mjs'], { stdio: 'inherit' });
const changed = FILES.filter((f) => pixels(f) !== before.get(f));
const added = readdirSync('src/assets/sprites').filter((f) => f.endsWith('.png') && !before.has(join('src/assets/sprites', f)));

if (changed.length || added.length) {
  console.error(`✗ a pixel art no repositório não é a que o gerador produz: ${[...changed, ...added].join(', ')}`);
  console.error('  corre `npm run assets` e faz commit dos PNG');
  process.exit(1);
}
console.log(`✓ ${FILES.length} imagens iguais às geradas`);
