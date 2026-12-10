// Builds src/data/openings.json from data/chesscom-openings.tsv, the opening
// names chess.com uses (collected by scripts/fetch-chesscom-openings.py).
// Output:
//   names:     [[eco, name, "e4 e5 Nf3 ..."], ...]
//   positions: { epd: [nameIndex | -1, { san: linesBelow }] }
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const epd = (c) => c.fen().split(' ').slice(0, 4).join(' ');

const names = [];
const positions = {};
const node = (key) => (positions[key] ??= [-1, {}]);
let skipped = 0;

const rows = readFileSync(join(root, 'data', 'chesscom-openings.tsv'), 'utf8').trim().split('\n').slice(1);
// Shorter lines first, so where two names share a position the more general one is kept.
rows.sort((a, b) => a.split('\t')[2].split(' ').length - b.split('\t')[2].split(' ').length);

for (const row of rows) {
  const [eco, name, moves] = row.split('\t');
  const sans = moves.trim().split(/\s+/);
  const c = new Chess();
  try {
    for (const san of sans) c.move(san);
  } catch {
    skipped++;
    continue;
  }
  const key = epd(c);
  if (positions[key] && positions[key][0] >= 0) {
    skipped++;
    continue;
  }
  const replay = new Chess();
  for (const san of c.history()) {
    const n = node(epd(replay));
    const m = replay.move(san);
    n[1][m.san] = (n[1][m.san] ?? 0) + 1;
  }
  names.push([eco, name, c.history().join(' ')]);
  node(key)[0] = names.length - 1;
}

writeFileSync(join(root, 'src', 'data', 'openings.json'), JSON.stringify({ names, positions }));
console.log(`${names.length} openings, ${Object.keys(positions).length} positions (${skipped} duplicates or bad rows skipped)`);
