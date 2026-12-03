// Builds src/data/openings.json from the Lichess chess-openings dataset (CC0).
// Output:
//   names:     [[eco, name, "e4 e5 Nf3 ..."], ...]
//   positions: { epd: [nameIndex | -1, { san: linesBelow }] }
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master/';
const epd = (c) => c.fen().split(' ').slice(0, 4).join(' ');

const names = [];
const positions = {};
const node = (key) => (positions[key] ??= [-1, {}]);

for (const f of ['a', 'b', 'c', 'd', 'e']) {
  const res = await fetch(`${base}${f}.tsv`);
  if (!res.ok) throw new Error(`Failed to fetch ${f}.tsv: ${res.status}`);
  const rows = (await res.text()).trim().split('\n').slice(1);
  for (const row of rows) {
    const [eco, name, pgn] = row.split('\t');
    const sans = pgn.replace(/\d+\.\s*/g, '').trim().split(/\s+/);
    const c = new Chess();
    for (const san of sans) {
      const n = node(epd(c));
      const m = c.move(san);
      n[1][m.san] = (n[1][m.san] ?? 0) + 1;
    }
    names.push([eco, name, c.history().join(' ')]);
    node(epd(c))[0] = names.length - 1;
  }
}

writeFileSync(join(root, 'src', 'data', 'openings.json'), JSON.stringify({ names, positions }));
console.log(`${names.length} openings, ${Object.keys(positions).length} positions`);
