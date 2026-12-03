import { Chess } from 'chess.js';
import { parseUci } from './chess';

export interface Puzzle {
  id: string;
  /** Position before the opponent's first move. */
  fen: string;
  /** UCI moves: opponent, you, opponent, you, ... */
  moves: string[];
  rating: number;
  themes: string[];
}

type RawPuzzle = [string, string, string, number, string];

let cached: Promise<Puzzle[]> | null = null;

export function loadPuzzles(): Promise<Puzzle[]> {
  return (cached ??= import('../data/puzzles.json').then((m) =>
    (m.default as unknown as RawPuzzle[]).map(([id, fen, moves, rating, themes]) => ({
      id,
      fen,
      moves: moves.split(' '),
      rating,
      themes: themes.split(' '),
    })),
  ));
}

export const THEMES: [string, string][] = [
  ['', 'All themes'],
  ['mateIn1', 'Mate in 1'],
  ['mateIn2', 'Mate in 2'],
  ['mateIn3', 'Mate in 3'],
  ['backRankMate', 'Back-rank mate'],
  ['fork', 'Fork'],
  ['pin', 'Pin'],
  ['skewer', 'Skewer'],
  ['discoveredAttack', 'Discovered attack'],
  ['hangingPiece', 'Hanging piece'],
  ['sacrifice', 'Sacrifice'],
  ['deflection', 'Deflection'],
  ['attraction', 'Attraction'],
  ['promotion', 'Promotion'],
  ['opening', 'Opening tactics'],
  ['middlegame', 'Middlegame'],
  ['endgame', 'Endgame'],
  ['rookEndgame', 'Rook endgame'],
  ['pawnEndgame', 'Pawn endgame'],
];

const THEME_LABELS = new Map(THEMES);

export function themeLabel(theme: string): string {
  return THEME_LABELS.get(theme) ?? theme.replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
}

/** The position after the first `count` moves of the puzzle. */
export function positionAfter(puzzle: Puzzle, count: number): Chess {
  const chess = new Chess(puzzle.fen);
  for (const uci of puzzle.moves.slice(0, count)) chess.move(parseUci(uci));
  return chess;
}

/** Picks an unsolved puzzle close to the player's rating. */
export function pickPuzzle(
  puzzles: Puzzle[],
  rating: number,
  theme: string,
  done: Record<string, boolean>,
  avoid?: string,
): Puzzle | undefined {
  const pool = puzzles.filter((p) => p.id !== avoid && (!theme || p.themes.includes(theme)));
  if (!pool.length) return undefined;
  const fresh = pool.filter((p) => done[p.id] !== true);
  const from = fresh.length ? fresh : pool;
  for (let window = 75; ; window += 75) {
    const near = from.filter((p) => Math.abs(p.rating - rating) <= window);
    if (near.length >= Math.min(5, from.length)) return near[Math.floor(Math.random() * near.length)];
  }
}

/** Elo-style update of the player's puzzle rating. */
export function updateRating(player: number, puzzle: number, solved: boolean): number {
  const expected = 1 / (1 + 10 ** ((puzzle - player) / 400));
  return Math.max(400, Math.round(player + 32 * ((solved ? 1 : 0) - expected)));
}
