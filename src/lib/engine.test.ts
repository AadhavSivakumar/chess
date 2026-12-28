import { describe, expect, it } from 'vitest';
import { parseInfo } from './engine';

describe('parseInfo', () => {
  const line = (rest: string) => `info depth 14 seldepth 21 ${rest} nodes 289493 nps 397655 time 728 pv g7g6 h5d1 f8g7`;

  it('reads the rank, depth and line of a multi-line search', () => {
    expect(parseInfo(line('multipv 2 score cp 26'), 1)).toEqual({
      rank: 2,
      ev: { depth: 14, pv: ['g7g6', 'h5d1', 'f8g7'], best: 'g7g6', cp: 26, mate: undefined },
    });
  });

  it("turns scores to White's point of view", () => {
    expect(parseInfo(line('multipv 1 score cp 26'), -1)!.ev.cp).toBe(-26);
    expect(parseInfo(line('score mate -3'), -1)).toMatchObject({ rank: 1, ev: { mate: 3, cp: undefined } });
  });

  it('ignores lines without a variation', () => {
    expect(parseInfo('info depth 3 currmove e2e4 currmovenumber 1', 1)).toBeNull();
    expect(parseInfo('bestmove e2e4 ponder e7e5', 1)).toBeNull();
  });
});
