import { useMemo, useState } from 'react';
import { useBook, type Book } from '../lib/openings';
import { explorerLink, playLink } from '../lib/router';

interface Variation {
  eco: string;
  /** The part of the name after the family, e.g. "Najdorf Variation". */
  name: string;
  moves: string[];
}

interface Family {
  name: string;
  ecoRange: string;
  variations: Variation[];
}

const VOLUMES: [string, string][] = [
  ['A00 to A99', 'Flank openings (English, Réti, Bird) and unusual replies to 1.d4 such as the Dutch and Benoni.'],
  ['B00 to B99', 'Semi-open games: replies to 1.e4 other than 1...e5 and the French, above all the Sicilian and Caro-Kann.'],
  ['C00 to C99', 'The French Defense and the open games with 1.e4 e5: Italian, Ruy Lopez, Scotch, King\'s Gambit.'],
  ['D00 to D99', 'Closed games with 1.d4 d5: the Queen\'s Gambit, Slav and London, plus the Grünfeld.'],
  ['E00 to E99', 'Indian defenses with 1.d4 Nf6 and 2...e6 or 2...g6: Nimzo-Indian, Queen\'s Indian, King\'s Indian.'],
];

function groupFamilies(book: Book): Family[] {
  const map = new Map<string, Variation[]>();
  for (const [eco, full, moves] of book.names) {
    const cut = full.indexOf(':');
    const family = cut < 0 ? full : full.slice(0, cut);
    const name = cut < 0 ? '' : full.slice(cut + 1).trim();
    const list = map.get(family) ?? [];
    list.push({ eco, name, moves: moves.split(' ') });
    map.set(family, list);
  }
  return [...map.entries()]
    .map(([name, variations]) => {
      variations.sort((a, b) => a.eco.localeCompare(b.eco) || a.moves.length - b.moves.length);
      const first = variations[0].eco;
      const last = variations[variations.length - 1].eco;
      return { name, variations, ecoRange: first === last ? first : `${first} to ${last}` };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** "e4 e5 Nf3" -> "1.e4 e5 2.Nf3" */
export function numbered(moves: string[]): string {
  return moves.map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}.${san}` : san)).join(' ');
}

function FamilySection({ family, matches, forceOpen }: { family: Family; matches: Variation[]; forceOpen: boolean }) {
  const [open, setOpen] = useState(false);
  const show = open || forceOpen;
  return (
    <details className="family" open={show} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary>
        <strong>{family.name}</strong>
        <span className="badge eco-code">{family.ecoRange}</span>
        <span className="muted small">
          {matches.length === family.variations.length
            ? `${matches.length} named line${matches.length === 1 ? '' : 's'}`
            : `${matches.length} of ${family.variations.length} named lines`}
        </span>
      </summary>
      {show && (
        <div className="variations">
          {matches.map((v) => (
            <div key={`${v.eco}:${v.name}:${v.moves.join(' ')}`} className="variation">
              <span className="eco">{v.eco}</span>
              <div>
                <a href={explorerLink(v.moves)}>{v.name || family.name}</a>
                <span className="muted small"> {numbered(v.moves)}</span>
              </div>
              <a className="small" href={playLink(v.moves)}>
                Play
              </a>
            </div>
          ))}
        </div>
      )}
    </details>
  );
}

export function Catalogue() {
  const book = useBook();
  const [query, setQuery] = useState('');
  const families = useMemo(() => (book ? groupFamilies(book) : []), [book]);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = useMemo(() => {
    if (!words.length) return families.map((family) => ({ family, matches: family.variations }));
    return families
      .map((family) => ({
        family,
        matches: family.variations.filter((v) => {
          const hay = `${v.eco} ${family.name} ${v.name}`.toLowerCase();
          return words.every((w) => hay.includes(w));
        }),
      }))
      .filter((f) => f.matches.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [families, query]);

  const total = filtered.reduce((n, f) => n + f.matches.length, 0);

  return (
    <div className="page narrow">
      <h1>Opening catalogue</h1>
      <p className="muted">
        Every named opening and variation in the book, grouped by opening family, with its ECO code and defining moves.
        Click a name to step through it in the explorer.
      </p>

      <details className="box volumes">
        <summary>How the ECO codes are organised</summary>
        <ul>
          {VOLUMES.map(([range, text]) => (
            <li key={range}>
              <strong>{range}</strong> {text}
            </li>
          ))}
        </ul>
      </details>

      <input
        type="search"
        placeholder="Filter by name or ECO code, e.g. Najdorf, gambit, C42"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p className="muted small">
        {book
          ? `${total.toLocaleString()} named lines in ${filtered.length} opening ${filtered.length === 1 ? 'family' : 'families'}`
          : 'Loading the opening book…'}
      </p>

      {filtered.map(({ family, matches }) => (
        <FamilySection
          key={family.name}
          family={family}
          matches={matches}
          forceOpen={words.length > 0 && total <= 60}
        />
      ))}
    </div>
  );
}
