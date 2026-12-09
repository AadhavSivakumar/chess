import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { epd } from './chess';

export interface Book {
  /** [eco, name, moves in SAN separated by spaces] */
  names: [string, string, string][];
  /** position key -> [index into names or -1, { san: named lines below }] */
  positions: Record<string, [number, Record<string, number>]>;
}

export interface OpeningName {
  eco: string;
  name: string;
}

export interface Continuation {
  san: string;
  lines: number;
  opening?: OpeningName;
}

let cached: Promise<Book> | null = null;

export function loadBook(): Promise<Book> {
  return (cached ??= import('../data/openings.json').then((m) => m.default as unknown as Book));
}

export function useBook(): Book | null {
  const [book, setBook] = useState<Book | null>(null);
  useEffect(() => {
    let live = true;
    loadBook().then((b) => live && setBook(b));
    return () => {
      live = false;
    };
  }, []);
  return book;
}

/** The opening named at exactly this position, if any. */
export function nameAt(book: Book, fen: string): OpeningName | undefined {
  const idx = book.positions[epd(fen)]?.[0] ?? -1;
  if (idx < 0) return undefined;
  const [eco, name] = book.names[idx];
  return { eco, name };
}

/** The most specific named opening reached along a game from the start position. */
export function identifyOpening(book: Book, sans: string[]): OpeningName | undefined {
  const chess = new Chess();
  let found: OpeningName | undefined;
  for (const san of sans) {
    chess.move(san);
    found = nameAt(book, chess.fen()) ?? found;
  }
  return found;
}

/** Book moves from a position, most common first. */
export function continuations(book: Book, fen: string): Continuation[] {
  const node = book.positions[epd(fen)];
  if (!node) return [];
  return Object.entries(node[1])
    .map(([san, lines]) => {
      const chess = new Chess(fen);
      chess.move(san);
      return { san, lines, opening: nameAt(book, chess.fen()) };
    })
    .sort((a, b) => b.lines - a.lines);
}

export function searchOpenings(book: Book, query: string, limit = 40) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits: { eco: string; name: string; moves: string[] }[] = [];
  for (const [eco, name, moves] of book.names) {
    const hay = `${eco} ${name}`.toLowerCase();
    if (words.every((w) => hay.includes(w))) hits.push({ eco, name, moves: moves.split(' ') });
  }
  // Shorter lines first: the base opening before its sub-variations.
  return hits.sort((a, b) => a.moves.length - b.moves.length).slice(0, limit);
}

/** Number of named lines that pass through a position (transpositions included). */
export function linesThrough(book: Book, fen: string): number {
  const node = book.positions[epd(fen)];
  if (!node) return 0;
  const below = Object.values(node[1]).reduce((a, b) => a + b, 0);
  return below + (node[0] >= 0 ? 1 : 0);
}

/** Opening families whose named lines start with these moves, most lines first. */
export function familiesAfter(book: Book, sans: string[]): { family: string; lines: number }[] {
  const prefix = sans.join(' ');
  const counts = new Map<string, number>();
  for (const [, name, moves] of book.names) {
    if (moves === prefix || moves.startsWith(`${prefix} `)) {
      const family = name.split(':')[0];
      counts.set(family, (counts.get(family) ?? 0) + 1);
    }
  }
  return [...counts].map(([family, lines]) => ({ family, lines })).sort((a, b) => b.lines - a.lines);
}
