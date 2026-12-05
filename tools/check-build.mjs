// checagens da build antes de publicar
// dist completa caminhos relativos sem atalho de dev e tamanho dentro do limite
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = 'dist';
// o rapier vem com o wasm dentro do js
const BUDGET_GZIP = 1.8 * 1024 * 1024;

const files = readdirSync(DIST, { recursive: true }).map(String).filter((f) => statSync(join(DIST, f)).isFile());
const fail = (message) => { console.error(`✗ ${message}`); process.exitCode = 1; };
const ok = (message) => console.log(`✓ ${message}`);

const html = readFileSync(join(DIST, 'index.html'), 'utf8');
if (/(src|href)="\/(?!\/)/.test(html)) fail('index.html tem caminhos absolutos: no Pages o jogo vive numa subpasta');
else ok('caminhos relativos no index.html');

// sprites pequenos vão embutidos e só o favicon fica fora
if (!files.includes('favicon.png')) fail('falta o favicon.png');
else ok('favicon presente');

const scripts = files.filter((f) => f.endsWith('.js'));
if (scripts.some((f) => readFileSync(join(DIST, f), 'utf8').includes('__fabrica'))) fail('o atalho window.__fabrica (só para dev) entrou na build');
else ok('sem atalhos de desenvolvimento');

const gzip = files.reduce((sum, f) => sum + gzipSync(readFileSync(join(DIST, f))).length, 0);
const mb = (gzip / 1024 / 1024).toFixed(2);
if (gzip > BUDGET_GZIP) fail(`build com ${mb} MB comprimida, acima do orçamento de ${(BUDGET_GZIP / 1024 / 1024).toFixed(1)} MB`);
else ok(`tamanho comprimido: ${mb} MB`);
