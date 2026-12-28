import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';

export interface Evaluation {
  /** Centipawns from White's point of view (undefined when mate is found). */
  cp?: number;
  /** Mate in N from White's point of view (negative = Black mates). */
  mate?: number;
  depth: number;
  /** Best move in UCI notation, e.g. "e2e4". */
  best?: string;
  pv: string[];
}

/** Reads one UCI "info … pv …" line. `sign` is -1 when Black is to move. */
export function parseInfo(line: string, sign: 1 | -1): { rank: number; ev: Evaluation } | null {
  if (!line.startsWith('info') || !line.includes(' pv ')) return null;
  const cp = / score cp (-?\d+)/.exec(line);
  const mate = / score mate (-?\d+)/.exec(line);
  const pv = line.split(' pv ')[1].trim().split(' ');
  return {
    rank: Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1),
    ev: {
      depth: Number(/ depth (\d+)/.exec(line)?.[1] ?? 0),
      pv,
      best: pv[0],
      cp: cp ? sign * Number(cp[1]) : undefined,
      mate: mate ? sign * Number(mate[1]) : undefined,
    },
  };
}

export interface SearchOptions {
  depth?: number;
  movetime?: number;
  /** Stockfish "Skill Level", 0-20. */
  skill?: number;
  /** Stop the search in progress first (default). Queued analysis passes false. */
  interrupt?: boolean;
}

/** Thin promise wrapper around a Stockfish Web Worker speaking UCI. */
export class Engine {
  private worker: Worker;
  private onLine: (line: string) => void = () => {};
  private queue: Promise<unknown>;
  private skill = 20;
  private lines = 1;

  constructor() {
    this.worker = new Worker(`${import.meta.env.BASE_URL}engine/stockfish.js`);
    this.worker.onmessage = (e) => {
      if (typeof e.data === 'string') this.onLine(e.data);
    };
    this.queue = this.command('uci', 'uciok').then(() => this.command('isready', 'readyok'));
  }

  private command(cmd: string, until: string): Promise<void> {
    return new Promise((resolve) => {
      this.onLine = (line) => {
        if (line.startsWith(until)) resolve();
      };
      this.worker.postMessage(cmd);
    });
  }

  /**
   * Searches a position. Starting a new search stops the one in progress,
   * which then resolves early with whatever it had found.
   */
  async search(fen: string, opts: SearchOptions, onInfo?: (e: Evaluation) => void): Promise<Evaluation> {
    let latest: Evaluation = { depth: 0, pv: [] };
    const best = await this.go(fen, opts, 1, (_, ev) => {
      latest = ev;
      onInfo?.(ev);
    });
    return { ...latest, best };
  }

  /**
   * The engine's `count` best moves, best first. Each report holds one whole
   * depth, so a search cut short never lists a move twice.
   */
  async searchLines(
    fen: string,
    count: number,
    opts: SearchOptions,
    onLines?: (lines: Evaluation[]) => void,
  ): Promise<Evaluation[]> {
    const total = Math.min(count, new Chess(fen).moves().length);
    let done: Evaluation[] = [];
    let partial: Evaluation[] = [];
    await this.go(fen, opts, count, (rank, ev, bound) => {
      if (bound) return;
      if (rank === 1) partial = [];
      partial[rank - 1] = ev;
      if (rank === total && partial.filter(Boolean).length === total) {
        done = partial;
        onLines?.(done);
      }
    });
    return done;
  }

  /** Queues a search and resolves with its best move. */
  private go(
    fen: string,
    opts: SearchOptions,
    count: number,
    onInfo: (rank: number, ev: Evaluation, bound: boolean) => void,
  ): Promise<string | undefined> {
    if (opts.interrupt !== false) this.worker.postMessage('stop');
    const run = () =>
      new Promise<string | undefined>((resolve) => {
        const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
        this.onLine = (line) => {
          const info = parseInfo(line, sign);
          if (info) {
            onInfo(info.rank, info.ev, / (lower|upper)bound /.test(line));
          } else if (line.startsWith('bestmove')) {
            const best = line.split(' ')[1];
            resolve(best && best !== '(none)' ? best : undefined);
          }
        };
        if (count !== this.lines) {
          this.worker.postMessage(`setoption name MultiPV value ${count}`);
          this.lines = count;
        }
        const skill = opts.skill ?? 20;
        if (skill !== this.skill) {
          this.worker.postMessage(`setoption name Skill Level value ${skill}`);
          this.skill = skill;
        }
        this.worker.postMessage(`position fen ${fen}`);
        const limits = [
          opts.depth ? `depth ${opts.depth}` : '',
          opts.movetime ? `movetime ${opts.movetime}` : '',
        ].filter(Boolean);
        this.worker.postMessage(`go ${limits.join(' ') || 'depth 12'}`);
      });
    const result = this.queue.then(run);
    this.queue = result.catch(() => {});
    return result;
  }

  stop() {
    this.worker.postMessage('stop');
  }
}

const engines: Record<string, Engine> = {};

/** Separate workers for playing and analysing so they never interrupt each other. */
export function getEngine(role: 'play' | 'analysis' | 'queue'): Engine {
  return (engines[role] ??= new Engine());
}

const analysed = new Map<string, Evaluation>();
let pending: Promise<unknown> = Promise.resolve();

/**
 * Analyses positions one at a time on their own engine, each to the full
 * depth, and remembers the results. A queued request whose `wanted` returns
 * false by the time its turn comes is skipped and resolves to null.
 */
export function analyse(fen: string, depth: number, wanted: () => boolean = () => true): Promise<Evaluation | null> {
  const key = `${depth} ${fen}`;
  const known = analysed.get(key);
  if (known) return Promise.resolve(known);
  const run = pending.then(async () => {
    const done = analysed.get(key);
    if (done) return done;
    if (!wanted()) return null;
    const ev = await getEngine('queue').search(fen, { depth, interrupt: false });
    analysed.set(key, ev);
    return ev;
  });
  pending = run.catch(() => {});
  return run;
}

/** Live evaluation of a position while `enabled` is true. */
export function useEvaluation(fen: string, enabled: boolean, depth = 16): Evaluation | null {
  const [result, setResult] = useState<{ fen: string; ev: Evaluation } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let current = true;
    const engine = getEngine('analysis');
    const report = (ev: Evaluation) => {
      if (current && ev.depth >= 6) setResult({ fen, ev });
    };
    engine.search(fen, { depth }, report).then((ev) => {
      if (current && ev.depth > 0) setResult({ fen, ev });
    });
    return () => {
      current = false;
      engine.stop();
    };
  }, [fen, enabled, depth]);

  return enabled && result?.fen === fen ? result.ev : null;
}

interface LineSearch {
  lines: Evaluation[];
  done: boolean;
  finished: Promise<Evaluation[]>;
  listeners: Set<() => void>;
}

/** Depth for judging moves. Everything that rates a move uses it, so no two places disagree. */
export const JUDGE_DEPTH = 14;

const lineSearches = new Map<string, LineSearch>();

function lineSearch(fen: string): LineSearch {
  const known = lineSearches.get(fen);
  if (known) return known;
  const search: LineSearch = { lines: [], done: false, listeners: new Set(), finished: Promise.resolve([]) };
  const report = (lines: Evaluation[], done: boolean) => {
    search.lines = lines;
    search.done = done;
    search.listeners.forEach((l) => l());
    return lines;
  };
  search.finished = pending
    .then(() =>
      getEngine('queue').searchLines(fen, 3, { depth: JUDGE_DEPTH, interrupt: false }, (lines) => report(lines, false)),
    )
    .then((lines) => report(lines, true));
  pending = search.finished.catch(() => {});
  lineSearches.set(fen, search);
  return search;
}

/** The engine's three best moves in a position, best first. Always searched to full depth and remembered. */
export const bestLines = (fen: string): Promise<Evaluation[]> => lineSearch(fen).finished;

/** The same moves for the screen, updated as the engine looks deeper. Pass null to switch it off. */
export function useBestLines(fen: string | null): { lines: Evaluation[]; done: boolean } | null {
  const [result, setResult] = useState<{ fen: string; lines: Evaluation[]; done: boolean } | null>(null);

  useEffect(() => {
    if (!fen) return;
    const search = lineSearch(fen);
    const show = () => {
      if (search.done || search.lines[0]?.depth >= 6) setResult({ fen, lines: search.lines, done: search.done });
    };
    show();
    search.listeners.add(show);
    return () => {
      search.listeners.delete(show);
    };
  }, [fen]);

  return fen && result?.fen === fen ? result : null;
}

export function formatEval(ev: Evaluation | null): string {
  if (!ev) return '…';
  if (ev.mate !== undefined) return ev.mate === 0 ? '#' : `${ev.mate > 0 ? '' : '-'}M${Math.abs(ev.mate)}`;
  if (ev.cp === undefined) return '…';
  const pawns = ev.cp / 100;
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

/** White's share of the eval bar, 0-100. */
export function evalPercent(ev: Evaluation | null): number {
  if (!ev) return 50;
  if (ev.mate !== undefined) return ev.mate > 0 ? 100 : ev.mate < 0 ? 0 : 50;
  if (ev.cp === undefined) return 50;
  return 50 + 50 * (2 / (1 + Math.exp(-0.004 * ev.cp)) - 1);
}
