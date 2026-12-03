/** Minimal spaced repetition: an interval ladder that resets on a miss. */
export interface Card {
  /** Current interval in days (0 = still learning). */
  interval: number;
  /** Timestamp (ms) when the card is next due. */
  due: number;
  reps: number;
  lapses: number;
  last: number;
}

const DAY = 24 * 60 * 60 * 1000;
const LADDER = [1, 3, 7, 16];
export const RELEARN_DELAY = 10 * 60 * 1000;

export function review(card: Card | undefined, clean: boolean, now = Date.now()): Card {
  const prev = card ?? { interval: 0, due: now, reps: 0, lapses: 0, last: 0 };
  if (!clean) {
    return { interval: 0, due: now + RELEARN_DELAY, reps: prev.reps + 1, lapses: prev.lapses + 1, last: now };
  }
  const step = LADDER.find((d) => d > prev.interval);
  const interval = step ?? Math.round(prev.interval * 2.2);
  return { interval, due: now + interval * DAY, reps: prev.reps + 1, lapses: prev.lapses, last: now };
}

export const isDue = (card: Card | undefined, now = Date.now()) => !!card && card.due <= now;

export function describeDue(card: Card | undefined, now = Date.now()): string {
  if (!card) return 'New';
  const ms = card.due - now;
  if (ms <= 0) return 'Due now';
  if (ms < 60 * 60 * 1000) return `Due in ${Math.ceil(ms / 60000)} min`;
  if (ms < DAY) return `Due in ${Math.round(ms / (60 * 60 * 1000))} h`;
  return `Due in ${Math.round(ms / DAY)} d`;
}
