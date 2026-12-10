import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { allLines, courses } from './courses';
import book from './openings.json';
import { epd } from '../lib/chess';

describe('opening courses', () => {
  it('parses every line into legal moves', () => {
    expect(courses.length).toBeGreaterThan(0);
    for (const line of allLines) expect(line.moves.length, line.id).toBeGreaterThan(3);
  });

  it('has unique line ids', () => {
    const ids = allLines.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('ends every line on a move by the side being trained', () => {
    for (const line of allLines) {
      const lastMover = line.moves.length % 2 === 1 ? 'white' : 'black';
      expect(lastMover, line.id).toBe(line.side);
    }
  });

  it('names every line after the deepest named position in the opening book (chess.com names)', () => {
    const positions = (book as unknown as { positions: Record<string, [number, unknown]> }).positions;
    const names = (book as unknown as { names: [string, string, string][] }).names;
    for (const line of allLines) {
      let eco = '';
      let name = '';
      for (const m of line.moves) {
        const idx = positions[epd(m.fenAfter)]?.[0] ?? -1;
        if (idx >= 0) [eco, name] = names[idx];
      }
      expect(line.eco, line.id).toBe(eco);
      expect(line.name, line.id).toBe(name);
    }
  });

  it('keeps the claimed checkmates and traps honest', () => {
    const end = (id: string) => new Chess(allLines.find((l) => l.id === id)!.moves.at(-1)!.fenAfter);
    expect(end('trap-legal').isCheckmate()).toBe(true);
    expect(end('trap-petrov').inCheck()).toBe(true);
    // Elephant trap: Black ends a piece up (White has lost a knight for a pawn).
    const fen = end('qgd-elephant').fen().split(' ')[0];
    const count = (re: RegExp) => (fen.match(re) ?? []).length;
    expect(count(/[NB]/g)).toBe(2);
    expect(count(/[nb]/g)).toBe(3);
    // Noah's Ark: the b3 bishop has no safe square.
    const ark = end('trap-noahs-ark');
    const bishopMoves = ark.moves({ square: 'b3', verbose: true });
    expect(bishopMoves.every((m) => ark.isAttacked(m.to, 'b'))).toBe(true);
  });
});
