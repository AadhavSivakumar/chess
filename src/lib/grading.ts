import { Chess, type PieceSymbol } from 'chess.js';
import type { Evaluation } from './engine';

export type Grade = 'book' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export const GRADES: Record<Grade, { label: string; symbol: string; tone: 'good' | 'ok' | 'bad' }> = {
  book: { label: 'Book move', symbol: '📖', tone: 'good' },
  best: { label: 'Best move', symbol: '★', tone: 'good' },
  excellent: { label: 'Excellent', symbol: '!', tone: 'good' },
  good: { label: 'Good', symbol: '✓', tone: 'ok' },
  inaccuracy: { label: 'Inaccuracy', symbol: '?!', tone: 'ok' },
  mistake: { label: 'Mistake', symbol: '?', tone: 'bad' },
  blunder: { label: 'Blunder', symbol: '??', tone: 'bad' },
};

export const PIECE_NAMES: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

/**
 * White's chance of winning, 0-100, for an evaluation of `fen`.
 * Uses the same curve as Lichess, so 1 pawn is about 59%.
 */
export function whiteWinChance(fen: string, ev: Evaluation | null): number {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return chess.turn() === 'w' ? 0 : 100;
  if (chess.isDraw()) return 50;
  if (!ev) return 50;
  if (ev.mate !== undefined) return ev.mate > 0 ? 100 : ev.mate < 0 ? 0 : 50;
  if (ev.cp === undefined) return 50;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * ev.cp)) - 1);
}

/** How far a move dropped the mover's winning chances, in percentage points. */
export function winLoss(before: number, after: number, mover: 'w' | 'b'): number {
  const loss = mover === 'w' ? before - after : after - before;
  return Math.max(0, loss);
}

export function classify(loss: number, isBest: boolean, isBook: boolean): Grade {
  if (isBook && loss < 5) return 'book';
  if (isBest) return 'best';
  if (loss < 2) return 'excellent';
  if (loss < 5) return 'good';
  if (loss < 10) return 'inaccuracy';
  if (loss < 18) return 'mistake';
  return 'blunder';
}

/** A move that gives up less than this (percentage points of winning chances) holds up. */
export const SOUND = 5;

/** How much each of the engine's lines gives up against the first one. */
export function lineLosses(fen: string, lines: Evaluation[]): number[] {
  const mover = fen.split(' ')[1] as 'w' | 'b';
  const best = whiteWinChance(fen, lines[0] ?? null);
  return lines.map((ev) => winLoss(best, whiteWinChance(fen, ev), mover));
}

/** Lichess's per-move accuracy formula, 0-100. */
export function moveAccuracy(loss: number): number {
  return Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
}

/** An evaluation as text from one side's point of view, e.g. "+1.2" or "M3". */
export function evalFor(ev: Evaluation | null, fen: string, side: 'w' | 'b'): string {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return chess.turn() === side ? 'Mated' : 'Mate';
  if (chess.isDraw()) return '0.0';
  if (!ev) return '…';
  const sign = side === 'w' ? 1 : -1;
  if (ev.mate !== undefined) {
    const m = sign * ev.mate;
    return m > 0 ? `M${m}` : `-M${-m}`;
  }
  if (ev.cp === undefined) return '…';
  const pawns = (sign * ev.cp) / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}
