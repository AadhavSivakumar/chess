import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { Board, type Arrow } from '../components/Board';
import { EvalBar } from '../components/EvalBar';
import { MoveList } from '../components/MoveList';
import { MoveMap, useMoveMap } from '../components/MoveMap';
import { parseUci, replay, sanOf, type Color } from '../lib/chess';
import { formatEval, useEvaluation } from '../lib/engine';
import { continuations, identifyOpening, searchOpenings, useBook } from '../lib/openings';
import { coachLink, playLink } from '../lib/router';

type View = 'book' | 'map';
const VIEW_KEY = 'chess-trainer:explorer-view';
const ENGINE_KEY = 'chess-trainer:explorer-engine';

function parseMoves(param: string | null): string[] {
  if (!param) return [];
  const sans = param.split(/\s+/).filter(Boolean);
  try {
    return replay(sans).history();
  } catch {
    return [];
  }
}

/**
 * One board with two ways to look at a position: every book move in a list, or
 * the move map, which follows one piece at a time.
 */
export function Explorer({ params }: { params: URLSearchParams }) {
  const book = useBook();
  const initial = params.get('moves');
  // A link can ask for a view; otherwise use the one last chosen here.
  const linkedView = params.get('view');
  const [view, setView] = useState<View>(() => ((linkedView ?? localStorage.getItem(VIEW_KEY)) === 'map' ? 'map' : 'book'));
  const [selected, setSelected] = useState<string | null>(null);
  const [moves, setMoves] = useState<string[]>(() => parseMoves(initial));
  const [cursor, setCursor] = useState(moves.length);
  const [orientation, setOrientation] = useState<Color>('white');
  const [engineOn, setEngineOn] = useState(() => localStorage.getItem(ENGINE_KEY) !== 'off');
  const [query, setQuery] = useState('');

  // Follow links that point at a different line while the page is open.
  useEffect(() => {
    const next = parseMoves(initial);
    setMoves(next);
    setCursor(next.length);
  }, [initial]);

  useEffect(() => {
    if (linkedView) setView(linkedView === 'map' ? 'map' : 'book');
  }, [linkedView]);

  const chooseView = (next: View) => {
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
    // A view named in the address would win again on Back or reload.
    if (linkedView) {
      const rest = new URLSearchParams(params);
      rest.delete('view');
      const query = rest.toString();
      window.location.replace(`#/explorer${query && `?${query}`}`);
    }
  };

  const played = useMemo(() => moves.slice(0, cursor), [moves, cursor]);
  const chess = useMemo(() => replay(played), [played]);
  const fen = chess.fen();
  const history = chess.history({ verbose: true });
  const last = history[history.length - 1];
  const side = chess.turn() === 'w' ? 'White' : 'Black';

  useEffect(() => setSelected(null), [fen]);

  const opening = useMemo(() => (book ? identifyOpening(book, played) : undefined), [book, played]);
  const nextMoves = useMemo(() => (book ? continuations(book, fen) : []), [book, fen]);
  const results = useMemo(() => (book ? searchOpenings(book, query) : []), [book, query]);
  const ev = useEvaluation(fen, engineOn);
  const map = useMoveMap(view === 'map' ? book : null, played, fen, selected, engineOn);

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

  // On the map, a selected piece's own arrows take over from the engine's.
  const arrows: Arrow[] = view === 'map' ? [...map.arrows] : [];
  if (engineOn && ev?.best && !(view === 'map' && selected)) arrows.push({ ...parseUci(ev.best), color: 'blue' });
  const bestSan = sanOf(fen, ev?.best);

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
            onSelect={setSelected}
            selected={selected}
            lastMove={last ? [last.from, last.to] : null}
            arrows={arrows}
          />
        </div>
        <div className="panel">
          <h2>{opening ? opening.name : 'Starting position'}</h2>
          <p className="muted">
            {opening && <span className="badge eco-code">{opening.eco}</span>} {side} to move.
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
              <input
                type="checkbox"
                checked={engineOn}
                onChange={(e) => {
                  setEngineOn(e.target.checked);
                  localStorage.setItem(ENGINE_KEY, e.target.checked ? 'on' : 'off');
                }}
              />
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

          <div className="segmented" role="group" aria-label="View">
            <button aria-pressed={view === 'book'} onClick={() => chooseView('book')}>
              Book moves
            </button>
            <button aria-pressed={view === 'map'} onClick={() => chooseView('map')}>
              Move map
            </button>
          </div>

          {!book && <p className="muted">Loading the opening book…</p>}
          {book && view === 'map' && (
            <MoveMap
              map={map}
              fen={fen}
              selected={selected}
              onSelect={setSelected}
              onPlay={play}
              engineOn={engineOn}
            />
          )}
          {book && view === 'book' && (
            <>
              {nextMoves.length === 0 && (
                <p className="muted">
                  You have left the opening book. The engine can still suggest a move, or you can play the position out.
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
            </>
          )}

          <div className="row links">
            <a href={coachLink(played)}>Play on from here with the coach</a>
            <a href={playLink(played)}>Play against the engine</a>
          </div>
        </div>
      </div>
    </div>
  );
}
