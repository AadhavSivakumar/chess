// Copies the single-threaded lite Stockfish build into public/engine so the
// browser can load it as a Web Worker.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules', 'stockfish', 'bin');
const dest = join(root, 'public', 'engine');
mkdirSync(dest, { recursive: true });
copyFileSync(join(src, 'stockfish-19-lite-single.js'), join(dest, 'stockfish.js'));
// The loader looks for a .wasm with the same base name as the script.
copyFileSync(join(src, 'stockfish-19-lite-single.wasm'), join(dest, 'stockfish.wasm'));
console.log('Stockfish copied to public/engine');
