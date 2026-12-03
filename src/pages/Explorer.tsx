import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from '../components/Board';
import { EvalBar } from '../components/EvalBar';
import { MoveList } from '../components/MoveList';
import { parseUci, replay, type Color } from '../lib/chess';
import { formatEval, useEvaluation } from '../lib/engine';
import { continuations, identifyOpening, searchOpenings, useBook } from '../lib/openings';
import { playLink } from '../lib/router';

function parseMoves(param: string | null): string[] {
  if (!param) return [];
  const sans = param.split(/\s+/).filter(Boolean);
  try {
    return replay(sans).history();
  } catch {
    return [];
  }
}

export function Explorer({ params }: { params: URLSearchParams }) {
  const book = useBook();
  const initial = params.get('moves');
  const [moves, setMoves] = useState<string[]>(() => parseMoves(initial));
  const [cursor, setCursor] = useState(moves.length);
  const [orientation, setOrientation] = useState<Color>('white');
  const [engineOn, setEngineOn] = useState(false);
  const [query, setQuery] = useState('');

  // Follow links that point at a different line while the page is open.
  useEffect(() => {
    const next = parseMoves(initial);
    setMoves(next);
    setCursor(next.length);
  }, [initial]);

  const played = useMemo(() => moves.slice(0, cursor), [moves, cursor]);
  const chess = useMemo(() => replay(played), [played]);
  const fen = chess.fen();
  const history = chess.history({ verbose: true });
  const last = history[history.length - 1];

  const opening = useMemo(() => (book ? identifyOpening(book, played) : undefined), [book, played]);
  const nextMoves = useMemo(() => (book ? continuations(book, fen) : []), [book, fen]);
  const results = useMemo(() => (book ? searchOpenings(book, query) : []), [book, query]);
  const ev = useEvaluation(fen, engineOn);

  const play = (san: string) => {
    const next = [...played, san];
    setMoves(next);
    setCursor(next.length);
  };

  const onMove = (from: string, to: string, promotion?: string) => {
    try {
      const m = new Chess(fen).move({ from, to, promotion });
      play(m.san);
      return true;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowLeft') setCursor((c) => Math.max(0, c - 1));
      if (e.key === 'ArrowRight') setCursor((c) => Math.min(moves.length, c + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moves.length]);

  const arrows: Arrow[] = [];
  if (engineOn && ev?.best) arrows.push({ ...parseUci(ev.best), color: 'blue' });

  let bestSan: string | undefined;
  if (ev?.best) {
    try {
      bestSan = new Chess(fen).move(parseUci(ev.best)).san;
    } catch {
      bestSan = undefined;
    }
  }

  return (
    <div className="page">
      <div className="layout">
        <div className="board-col with-eval">
          {engineOn && <EvalBar ev={ev} orientation={orientation} />}
          <Board
            fen={fen}
            orientation={orientation}
            movable="both"
            onMove={onMove}
            lastMove={last ? [last.from, last.to] : null}
            arrows={arrows}
          />
        </div>
        <div className="panel">
          <h2>{opening ? opening.name : 'Starting position'}</h2>
          <p className="muted">
            {opening ? `ECO ${opening.eco}` : 'Play moves on the board or pick one below to explore the opening tree.'}
          </p>

          <input
            type="search"
            placeholder="Search openings by name or ECO code, e.g. Sicilian Dragon"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <div className="results">
              {results.length === 0 && <p className="muted">{book ? 'No openings match.' : 'Loading…'}</p>}
              {results.map((r) => (
                <button
                  key={`${r.name}:${r.moves.join(' ')}`}
                  onClick={() => {
                    setMoves(r.moves);
                    setCursor(r.moves.length);
                    setQuery('');
                  }}
                >
                  <span className="eco">{r.eco}</span> {r.name}
                </button>
              ))}
            </div>
          )}

          <div className="row">
            <button onClick={() => setCursor(0)} disabled={cursor === 0} title="Back to the start">
              ⏮
            </button>
            <button onClick={() => setCursor(cursor - 1)} disabled={cursor === 0} title="Previous move (←)">
              ←
            </button>
            <button onClick={() => setCursor(cursor + 1)} disabled={cursor >= moves.length} title="Next move (→)">
              →
            </button>
            <button onClick={() => setOrientation(orientation === 'white' ? 'black' : 'white')}>Flip board</button>
            <label className="toggle">
              <input type="checkbox" checked={engineOn} onChange={(e) => setEngineOn(e.target.checked)} />
              Engine
            </label>
          </div>

          <MoveList moves={moves} cursor={cursor} onSelect={setCursor} />

          {engineOn && (
            <p className="engine-line">
              <strong>{formatEval(ev)}</strong>{' '}
              {ev ? `Best move ${bestSan ?? '-'} (depth ${ev.depth})` : chess.isGameOver() ? 'Game over' : 'Thinking…'}
            </p>
          )}

          <h3>Book moves</h3>
          {!book && <p className="muted">Loading the opening book…</p>}
          {book && nextMoves.length === 0 && (
            <p className="muted">
              You have left the opening book. Turn on the engine to see what it recommends, or play the position out.
            </p>
          )}
          <div className="continuations">
            {nextMoves.map((c) => (
              <button key={c.san} onClick={() => play(c.san)}>
                <strong>{c.san}</strong>
                <span>{c.opening ? c.opening.name : 'Continues into named lines'}</span>
                <em title="Named variations that pass through this move">{c.lines}</em>
              </button>
            ))}
          </div>

          <div className="row links">
            <a href={playLink(played)}>Play this position against the engine</a>
          </div>
        </div>
      </div>
    </div>
  );
}
