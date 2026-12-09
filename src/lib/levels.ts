import { Chess } from 'chess.js';
import { getEngine } from './engine';
import { parseUci } from './chess';

export interface Level {
  name: string;
  /** Chance of playing a random legal move instead of asking the engine. */
  blunder: number;
  skill: number;
  depth?: number;
  movetime?: number;
}

export const LEVELS: Level[] = [
  { name: '1 · First steps', blunder: 0.4, skill: 0, depth: 1 },
  { name: '2 · Beginner', blunder: 0.2, skill: 0, depth: 2 },
  { name: '3 · Casual', blunder: 0.08, skill: 0, depth: 4 },
  { name: '4 · Improving', blunder: 0, skill: 3, depth: 6 },
  { name: '5 · Club player', blunder: 0, skill: 8, depth: 10 },
  { name: '6 · Strong', blunder: 0, skill: 14, movetime: 600 },
  { name: '7 · Full strength', blunder: 0, skill: 20, movetime: 1200 },
];

const LEVEL_KEY = 'chess-trainer:level';

export function savedLevel(): number {
  const n = Number(localStorage.getItem(LEVEL_KEY) ?? 1);
  return n >= 0 && n < LEVELS.length ? n : 1;
}

export function saveLevel(n: number) {
  localStorage.setItem(LEVEL_KEY, String(n));
}

/** The engine's move (in SAN) at the given level. */
export async function engineMove(fen: string, level: number): Promise<string | undefined> {
  const cfg = LEVELS[level] ?? LEVELS[1];
  const legal = new Chess(fen).moves();
  if (!legal.length) return undefined;
  if (Math.random() < cfg.blunder) return legal[Math.floor(Math.random() * legal.length)];
  const ev = await getEngine('play').search(fen, { skill: cfg.skill, depth: cfg.depth, movetime: cfg.movetime });
  if (!ev.best) return legal[0];
  return new Chess(fen).move(parseUci(ev.best)).san;
}
