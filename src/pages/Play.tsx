import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from '../components/Board';
import { EvalBar } from '../components/EvalBar';
import { MoveList } from '../components/MoveList';
import { colorOf, gameResult, parseUci, replay, type Color } from '../lib/chess';
import { formatEval, getEngine, useEvaluation } from '../lib/engine';
import { identifyOpening, useBook } from '../lib/openings';
import { explorerLink } from '../lib/router';

interface Level {
  name: string;
  /** Chance of playing a random legal move instead of asking the engine. */
  blunder: number;
  skill: number;
  depth?: number;
  movetime?: number;
}

const LEVELS: Level[] = [
  { name: '1 · First steps', blunder: 0.4, skill: 0, depth: 1 },
  { name: '2 · Beginner', blunder: 0.2, skill: 0, depth: 2 },
  { name: '3 · Casual', blunder: 0.08, skill: 0, depth: 4 },
  { name: '4 · Improving', blunder: 0, skill: 3, depth: 6 },
  { name: '5 · Club player', blunder: 0, skill: 8, depth: 10 },
  { name: '6 · Strong', blunder: 0, skill: 14, movetime: 600 },
  { name: '7 · Full strength', blunder: 0, skill: 20, movetime: 1200 },
];

const LEVEL_KEY = 'chess-trainer:level';

function parseStart(param: string | null): string[] {
  if (!param) return [];
  try {
    return replay(param.split(/\s+/).filter(Boolean)).history();
  } catch {
    return [];
  }
}

export function Play({ params }: { params: URLSearchParams }) {
  const book = useBook();
  const movesParam = params.get('moves');
  const sideParam = params.get('side');
  const start = useMemo(() => parseStart(movesParam), [movesParam]);

  const [moves, setMoves] = useState<string[]>(start);
  const [side, setSide] = useState<Color>(sideParam === 'black' ? 'black' : 'white');
  const [level, setLevel] = useState(() => Number(localStorage.getItem(LEVEL_KEY) ?? 1));
  const [showEval, setShowEval] = useState(false);
  const [hint, setHint] = useState(false);
  const [resigned, setResigned] = useState(false);
  const [thinking, setThinking] = useState(false);
  const gameId = useRef(0);

  const newGame = (nextSide = side) => {
    gameId.current++;
    setSide(nextSide);
    setMoves(start);
    setHint(false);
    setResigned(false);
  };

  // A new link (from a course or the explorer) starts a fresh game.
  useEffect(() => {
    newGame(sideParam === 'black' ? 'black' : sideParam === 'white' ? 'white' : side);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, sideParam]);

  const chess = useMemo(() => replay(moves), [moves]);
  const fen = chess.fen();
  const history = chess.history({ verbose: true });
  const last = history[history.length - 1];
  const turn = colorOf(chess.turn());
  const result = resigned ? 'You resigned.' : gameResult(chess);
  const over = !!result;
  const userTurn = !over && turn === side;

  // The engine replies when it is its turn.
  useEffect(() => {
    if (over || turn === side) return;
    const id = gameId.current;
    const cfg = LEVELS[level] ?? LEVELS[1];
    const started = Date.now();
    let cancelled = false;
    setThinking(true);

    const choose = async (): Promise<string | undefined> => {
      const legal = new Chess(fen).moves();
      if (Math.random() < cfg.blunder) return legal[Math.floor(Math.random() * legal.length)];
      const ev = await getEngine('play').search(fen, {
        skill: cfg.skill,
        depth: cfg.depth,
        movetime: cfg.movetime,
      });
      if (!ev.best) return legal[0];
      return new Chess(fen).move(parseUci(ev.best)).san;
    };

    choose().then((san) => {
      // Keep a natural rhythm: never answer instantly.
      const wait = Math.max(0, 500 - (Date.now() - started));
      setTimeout(() => {
        if (cancelled || id !== gameId.current || !san) return;
        setThinking(false);
        setMoves((m) => [...m, san]);
      }, wait);
    });
    return () => {
      cancelled = true;
      setThinking(false);
    };
  }, [fen, turn, side, over, level]);

  const ev = useEvaluation(fen, (showEval || hint) && !over);
  const opening = useMemo(() => (book ? identifyOpening(book, moves) : undefined), [book, moves]);

  const onMove = (from: string, to: string, promotion?: string) => {
    if (!userTurn) return false;
    try {
      const m = new Chess(fen).move({ from, to, promotion });
      setMoves([...moves, m.san]);
      setHint(false);
      return true;
    } catch {
      return false;
    }
  };

  const takeBack = () => {
    gameId.current++;
    // Undo back to the user's previous turn, but never into the starting line.
    const mover = (plies: number) => (plies % 2 === 0 ? 'white' : 'black');
    let n = Math.max(start.length, moves.length - 1);
    while (n > start.length && mover(n) !== side) n--;
    setMoves(moves.slice(0, n));
    setHint(false);
    setResigned(false);
  };

  const arrows: Arrow[] = [];
  if (hint && userTurn && ev?.best) arrows.push({ ...parseUci(ev.best), color: 'green' });

  return (
    <div className="page">
      <div className="layout">
        <div className="board-col with-eval">
          {showEval && <EvalBar ev={ev} orientation={side} />}
          <Board
            fen={fen}
            orientation={side}
            movable={userTurn ? side : null}
            onMove={onMove}
            lastMove={last ? [last.from, last.to] : null}
            arrows={arrows}
          />
        </div>
        <div className="panel">
          <h2>Play against the engine</h2>
          <p className="muted">
            {opening ? `${opening.eco} · ${opening.name}` : start.length ? 'Custom starting position' : 'New game'}
          </p>

          <div className={`comment ${over ? 'good' : ''}`}>
            {result ?? (userTurn ? 'Your move.' : thinking ? 'The engine is thinking…' : '…')}
          </div>

          <div className="form">
            <label>
              Level
              <select
                value={level}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setLevel(v);
                  localStorage.setItem(LEVEL_KEY, String(v));
                }}
              >
                {LEVELS.map((l, i) => (
                  <option key={l.name} value={i}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              You play
              <select value={side} onChange={(e) => newGame(e.target.value as Color)}>
                <option value="white">White</option>
                <option value="black">Black</option>
              </select>
            </label>
          </div>

          <div className="row">
            <button className="primary" onClick={() => newGame()}>
              New game
            </button>
            <button onClick={takeBack} disabled={moves.length <= start.length}>
              Take back
            </button>
            <button onClick={() => setHint(true)} disabled={!userTurn || hint}>
              Hint
            </button>
            <button onClick={() => setResigned(true)} disabled={over || moves.length === 0}>
              Resign
            </button>
            <label className="toggle">
              <input type="checkbox" checked={showEval} onChange={(e) => setShowEval(e.target.checked)} />
              Evaluation
            </label>
          </div>

          {hint && userTurn && (
            <p className="engine-line">{ev?.best ? 'The green arrow shows the engine\'s suggestion.' : 'Looking for a good move…'}</p>
          )}
          {showEval && !over && (
            <p className="engine-line">
              <strong>{formatEval(ev)}</strong> {ev ? `depth ${ev.depth}` : ''}
            </p>
          )}

          <MoveList moves={moves} cursor={moves.length} />

          <div className="row links">
            <a href={explorerLink(moves)}>Review this game in the explorer</a>
          </div>
        </div>
      </div>
    </div>
  );
}
