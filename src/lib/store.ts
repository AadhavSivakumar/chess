import { useSyncExternalStore } from 'react';
import type { Card } from './srs';

export interface AppState {
  cards: Record<string, Card>;
  puzzleRating: number;
  /** Puzzle id -> true if solved cleanly, false if failed. */
  puzzles: Record<string, boolean>;
  /** Local date (YYYY-MM-DD) -> number of drills and puzzles completed. */
  activity: Record<string, number>;
  /** Gauntlet id -> best run. */
  gauntlets: Record<string, GauntletRecord>;
  /** Drill id -> fewest moves used to complete it. */
  drills: Record<string, number>;
  /** Learning-path task id -> ticked off by hand. */
  checks: Record<string, boolean>;
}

export interface GauntletRecord {
  /** Most challenges cleared in one run. */
  best: number;
  /** Fewest lives lost in a completed run, if completed. */
  completedLosing?: number;
}

const KEY = 'chess-trainer:v1';
const initial: AppState = { cards: {}, puzzleRating: 600, puzzles: {}, activity: {}, gauntlets: {}, drills: {}, checks: {} };

function load(): AppState {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? { ...initial, ...JSON.parse(saved) } : initial;
  } catch {
    return initial;
  }
}

let state = load();
const listeners = new Set<() => void>();

export function getState() {
  return state;
}

export function update(fn: (s: AppState) => AppState) {
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable: keep working in memory.
  }
  listeners.forEach((l) => l());
}

export function useStore(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

export function today(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function logActivity(s: AppState): AppState {
  const key = today();
  return { ...s, activity: { ...s.activity, [key]: (s.activity[key] ?? 0) + 1 } };
}

/** Consecutive days with activity, counting back from today (or yesterday). */
export function streak(activity: Record<string, number>): number {
  const d = new Date();
  if (!activity[today(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (activity[today(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function exportData(): string {
  return JSON.stringify(state, null, 2);
}

export function importData(json: string) {
  const parsed = JSON.parse(json);
  if (!parsed || typeof parsed !== 'object' || typeof parsed.cards !== 'object') {
    throw new Error('Not a Chess Trainer backup file');
  }
  update(() => ({ ...initial, ...parsed }));
}
