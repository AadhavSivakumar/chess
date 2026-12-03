// Builds src/data/puzzles.json from the head of the Lichess puzzle database
// (CC0). Reads CSV from stdin:
//   curl -s https://database.lichess.org/lichess_db_puzzle.csv.zst | zstd -d | head -n 400000 | node scripts/build-puzzles.mjs
// Keeps well-rated, well-tested puzzles in the beginner-to-intermediate range.
import { writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PER_BUCKET = 400;
const buckets = new Map(); // 400-599, 600-799, ... 1600-1799

for await (const line of createInterface({ input: process.stdin })) {
  const [id, fen, moves, rating, rd, pop, plays, themes] = line.split(',');
  const r = Number(rating);
  if (!Number.isFinite(r) || r < 400 || r >= 1800) continue;
  if (Number(rd) > 85 || Number(pop) < 88 || Number(plays) < 800) continue;
  const b = Math.floor(r / 200) * 200;
  const list = buckets.get(b) ?? [];
  if (list.length >= PER_BUCKET) continue;
  list.push([id, fen, moves, r, themes]);
  buckets.set(b, list);
}

const puzzles = [...buckets.values()].flat().sort((a, b) => a[3] - b[3]);
if (!puzzles.length) throw new Error('No puzzles read from stdin');
writeFileSync(join(root, 'src', 'data', 'puzzles.json'), JSON.stringify(puzzles));
console.log(`${puzzles.length} puzzles`, [...buckets].map(([b, l]) => `${b}:${l.length}`).join(' '));
