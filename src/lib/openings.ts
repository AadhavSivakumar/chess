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

function nameAt(book: Book, fen: string): OpeningName | undefined {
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
