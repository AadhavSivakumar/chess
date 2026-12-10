import { describe, expect, it } from 'vitest';
import { gauntlets } from './gauntlets';

describe('gauntlets', () => {
  it('parses every challenge into legal moves', () => {
    expect(gauntlets.length).toBeGreaterThan(0);
    for (const g of gauntlets) for (const c of g.challenges) expect(c.steps.length, c.id).toBeGreaterThan(2);
  });

  it('has unique ids', () => {
    const ids = gauntlets.flatMap((g) => [g.id, ...g.challenges.map((c) => `${g.id}/${c.id}`)]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('ends every challenge on a move by the trainee', () => {
    for (const g of gauntlets) for (const c of g.challenges) expect(c.steps.at(-1)!.yours, c.id).toBe(true);
  });
});
