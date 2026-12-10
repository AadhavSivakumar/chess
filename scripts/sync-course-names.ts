// Sets each course line's name and ECO code in src/data/courses.ts to those of
// the deepest named position along the line in the opening book (chess.com's
// names). Run after rebuilding the book: npx vite-node scripts/sync-course-names.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { allLines } from '../src/data/courses';
import book from '../src/data/openings.json';
import { epd } from '../src/lib/chess';

const { names, positions } = book as unknown as {
  names: [string, string, string][];
  positions: Record<string, [number, unknown]>;
};
const path = new URL('../src/data/courses.ts', import.meta.url);
let src = readFileSync(path, 'utf8');
const quote = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

for (const line of allLines) {
  let found: [string, string] | undefined;
  for (const m of line.moves) {
    const idx = positions[epd(m.fenAfter)]?.[0] ?? -1;
    if (idx >= 0) found = [names[idx][0], names[idx][1]];
  }
  if (!found) {
    console.warn(`No named position on line ${line.id}`);
    continue;
  }
  const [eco, name] = found;
  const re = new RegExp(`(id: '${line.id}',\\s*name: )(?:'(?:[^'\\\\]|\\\\.)*'|"[^"]*")(,\\s*eco: )'[A-E]\\d\\d'`);
  if (!re.test(src)) throw new Error(`Could not find line ${line.id} in courses.ts`);
  src = src.replace(re, `$1${quote(name)}$2'${eco}'`);
  if (name !== line.name || eco !== line.eco) console.log(`${line.id}: ${line.eco} ${line.name}  ->  ${eco} ${name}`);
}
writeFileSync(path, src);
