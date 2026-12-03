import { describe, expect, it } from 'vitest';
import { loadPuzzles, pickPuzzle, positionAfter, updateRating } from './puzzles';

describe('puzzles', () => {
  it('every bundled puzzle replays legally and ends well for the solver', async () => {
    const puzzles = await loadPuzzles();
    expect(puzzles.length).toBeGreaterThan(1000);
    for (const p of puzzles) {
      expect(p.moves.length % 2, p.id).toBe(0);
      const end = positionAfter(p, p.moves.length);
      if (p.themes.includes('mate')) expect(end.isCheckmate(), p.id).toBe(true);
    }
  });

  it('picks puzzles near the rating and skips solved ones', async () => {
    const puzzles = await loadPuzzles();
    for (let i = 0; i < 50; i++) {
      const p = pickPuzzle(puzzles, 800, 'fork', {})!;
      expect(p.themes).toContain('fork');
      expect(Math.abs(p.rating - 800)).toBeLessThan(300);
    }
    const [a, b] = puzzles;
    expect(pickPuzzle([a, b], a.rating, '', { [a.id]: true })).toBe(b);
    expect(pickPuzzle([a, b], a.rating, '', { [a.id]: true, [b.id]: true }, a.id)).toBe(b);
    expect(pickPuzzle(puzzles, 800, 'noSuchTheme', {})).toBeUndefined();
  });

  it('moves the rating up on a solve and down on a miss', () => {
    expect(updateRating(800, 800, true)).toBe(816);
    expect(updateRating(800, 800, false)).toBe(784);
    expect(updateRating(800, 1200, true)).toBeGreaterThan(825);
    expect(updateRating(400, 1200, false)).toBe(400);
  });
});
