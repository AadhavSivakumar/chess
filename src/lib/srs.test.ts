import { describe, expect, it } from 'vitest';
import { RELEARN_DELAY, describeDue, isDue, review } from './srs';

const DAY = 86_400_000;

describe('spaced repetition', () => {
  it('climbs the interval ladder on clean reviews', () => {
    let card = review(undefined, true, 0);
    const intervals = [card.interval];
    for (let i = 0; i < 5; i++) {
      card = review(card, true, card.due);
      intervals.push(card.interval);
    }
    expect(intervals).toEqual([1, 3, 7, 16, 35, 77]);
    expect(card.due - card.last).toBe(77 * DAY);
  });

  it('resets on a miss and comes back soon', () => {
    const learned = review(review(undefined, true, 0), true, DAY);
    const missed = review(learned, false, 5 * DAY);
    expect(missed.interval).toBe(0);
    expect(missed.lapses).toBe(1);
    expect(missed.due).toBe(5 * DAY + RELEARN_DELAY);
    expect(isDue(missed, 5 * DAY)).toBe(false);
    expect(isDue(missed, 5 * DAY + RELEARN_DELAY)).toBe(true);
    expect(review(missed, true, missed.due).interval).toBe(1);
  });

  it('describes due dates', () => {
    expect(describeDue(undefined)).toBe('New');
    const card = review(undefined, true, 0);
    expect(describeDue(card, 0)).toBe('Due in 1 d');
    expect(describeDue(card, DAY)).toBe('Due now');
  });
});
