import { describe, expect, it } from 'vitest';
import { classify, evalFor, moveAccuracy, whiteWinChance, winLoss } from './grading';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const MATED = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';

describe('grading', () => {
  it('maps evaluations to winning chances', () => {
    expect(whiteWinChance(START, { cp: 0, depth: 10, pv: [] })).toBeCloseTo(50);
    expect(whiteWinChance(START, { cp: 100, depth: 10, pv: [] })).toBeGreaterThan(55);
    expect(whiteWinChance(START, { mate: -3, depth: 10, pv: [] })).toBe(0);
    expect(whiteWinChance(MATED, null)).toBe(0);
  });

  it('measures loss from the mover’s side', () => {
    expect(winLoss(60, 40, 'w')).toBe(20);
    expect(winLoss(60, 40, 'b')).toBe(0);
    expect(winLoss(40, 60, 'b')).toBe(20);
  });

  it('classifies moves', () => {
    expect(classify(0, true, true)).toBe('book');
    expect(classify(0, true, false)).toBe('best');
    expect(classify(1, false, false)).toBe('excellent');
    expect(classify(7, false, true)).toBe('inaccuracy');
    expect(classify(12, false, false)).toBe('mistake');
    expect(classify(40, false, false)).toBe('blunder');
  });

  it('scores accuracy', () => {
    expect(moveAccuracy(0)).toBeCloseTo(100, 0);
    expect(moveAccuracy(50)).toBeLessThan(15);
  });

  it('formats evaluations for either side', () => {
    expect(evalFor({ cp: 150, depth: 1, pv: [] }, START, 'w')).toBe('+1.5');
    expect(evalFor({ cp: 150, depth: 1, pv: [] }, START, 'b')).toBe('-1.5');
    expect(evalFor({ mate: -2, depth: 1, pv: [] }, START, 'b')).toBe('M2');
    expect(evalFor(null, MATED, 'b')).toBe('Mate');
  });
});
