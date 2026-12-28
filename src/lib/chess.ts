import { Chess, type Square } from 'chess.js';

export type Color = 'white' | 'black';

export const colorOf = (c: 'w' | 'b'): Color => (c === 'w' ? 'white' : 'black');
export const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');

/** Position key that ignores move counters, so transpositions match. */
export const epd = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

export function legalDests(chess: Chess): Map<string, string[]> {
  const dests = new Map<string, string[]>();
  for (const m of chess.moves({ verbose: true })) {
    const list = dests.get(m.from);
    if (list) list.push(m.to);
    else dests.set(m.from, [m.to]);
  }
  return dests;
}

export function isPromotion(fen: string, from: string, to: string): boolean {
  const piece = new Chess(fen).get(from as Square);
  return !!piece && piece.type === 'p' && (to[1] === '8' || to[1] === '1');
}

/** Replays SAN moves from a starting FEN. Throws on an illegal move. */
export function replay(sans: string[], startFen?: string): Chess {
  const chess = new Chess(startFen);
  for (const san of sans) chess.move(san);
  return chess;
}

export function parseUci(uci: string) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] as string | undefined };
}

/** A UCI move as SAN, or undefined when it does not fit the position. */
export function sanOf(fen: string, uci: string | undefined): string | undefined {
  return uci ? sansOf(fen, [uci])[0] : undefined;
}

/** A line of UCI moves as SAN, up to the first one that does not fit. */
export function sansOf(fen: string, pv: string[]): string[] {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (const uci of pv) {
    try {
      out.push(chess.move(parseUci(uci)).san);
    } catch {
      break;
    }
  }
  return out;
}

export function gameResult(chess: Chess): string | null {
  if (chess.isCheckmate()) return `Checkmate. ${chess.turn() === 'w' ? 'Black' : 'White'} wins.`;
  if (chess.isStalemate()) return 'Draw by stalemate.';
  if (chess.isThreefoldRepetition()) return 'Draw by repetition.';
  if (chess.isInsufficientMaterial()) return 'Draw: not enough material to mate.';
  if (chess.isDraw()) return 'Draw by the fifty-move rule.';
  return null;
}
