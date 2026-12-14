import { useEffect, useMemo, useRef, useState } from 'react';
import { Board, type Arrow } from '../components/Board';
import { colorOf, opposite, parseUci } from '../lib/chess';
import {
  THEMES,
  loadPuzzles,
  pickPuzzle,
  positionAfter,
  themeLabel,
  updateRating,
  type Puzzle,
} from '../lib/puzzles';
import { getState, logActivity, update, useStore } from '../lib/store';

type Status = 'solving' | 'solved';

export function Puzzles({ params }: { params?: URLSearchParams }) {
  const store = useStore();
  const linkedTheme = params?.get('theme') ?? '';
  const [all, setAll] = useState<Puzzle[] | null>(null);
  const [theme, setTheme] = useState(linkedTheme);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [played, setPlayed] = useState(0);
  const [status, setStatus] = useState<Status>('solving');
  const [failed, setFailed] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [hint, setHint] = useState(0);
  const [delta, setDelta] = useState<number | null>(null);
  const recorded = useRef(false);

  const load = (list: Puzzle[], nextTheme: string, avoid?: string) => {
    const s = getState();
    setPuzzle(pickPuzzle(list, s.puzzleRating, nextTheme, s.puzzles, avoid) ?? null);
    setPlayed(0);
    setStatus('solving');
    setFailed(false);
    setWrong(false);
    setHint(0);
    setDelta(null);
    recorded.current = false;
  };

  useEffect(() => {
    let live = true;
    loadPuzzles().then((list) => {
      if (!live) return;
      setAll(list);
      setTheme(linkedTheme);
      load(list, linkedTheme);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedTheme]);

  const chess = useMemo(() => (puzzle ? positionAfter(puzzle, played) : null), [puzzle, played]);
  const side = puzzle ? opposite(colorOf(puzzle.fen.split(' ')[1] as 'w' | 'b')) : 'white';
  const userTurn = !!puzzle && status === 'solving' && played % 2 === 1;

  // The opponent's moves (even indexes) play themselves.
  useEffect(() => {
    if (!puzzle || status !== 'solving' || played % 2 === 1 || played >= puzzle.moves.length) return;
    const t = setTimeout(() => setPlayed((p) => p + 1), played === 0 ? 700 : 450);
    return () => clearTimeout(t);
  }, [puzzle, played, status]);

  /** Rating changes once per puzzle: on the first mistake or on a clean solve. */
  const record = (solved: boolean) => {
    if (!puzzle || recorded.current) return;
    recorded.current = true;
    const before = getState().puzzleRating;
    const after = updateRating(before, puzzle.rating, solved);
    setDelta(after - before);
    update((s) => ({ ...s, puzzleRating: after, puzzles: { ...s.puzzles, [puzzle.id]: solved } }));
  };

  const fail = () => {
    setFailed(true);
    record(false);
  };

  const onMove = (from: string, to: string, promotion?: string) => {
    if (!puzzle || !chess || !userTurn) return false;
    const expected = parseUci(puzzle.moves[played]);
    let correct = from === expected.from && to === expected.to && (promotion ?? undefined) === expected.promotion;
    if (!correct) {
      // Any checkmate is as good as the listed one.
      try {
        const trial = positionAfter(puzzle, played);
        trial.move({ from, to, promotion });
        correct = trial.isCheckmate();
        if (correct) {
          finish();
          return false;
        }
      } catch {
        return false;
      }
    }
    if (!correct) {
      setWrong(true);
      fail();
      return false;
    }
    setWrong(false);
    setHint(0);
    if (played + 1 >= puzzle.moves.length) finish(played + 1);
    else setPlayed(played + 1);
    return true;
  };

  const finish = (at?: number) => {
    if (!puzzle) return;
    setPlayed(at ?? puzzle.moves.length);
    setStatus('solved');
    setWrong(false);
    record(!failed);
    update(logActivity);
  };

  const showSolution = () => {
    fail();
    finish();
  };

  if (!all) return <div className="page">Loading puzzles…</div>;

  const last = puzzle && played > 0 ? parseUci(puzzle.moves[played - 1]) : null;
  const arrows: Arrow[] = [];
  if (puzzle && userTurn && hint > 0) {
    const next = parseUci(puzzle.moves[played]);
    arrows.push(hint === 1 ? { from: next.from, color: 'green' } : { from: next.from, to: next.to, color: 'green' });
  }
  const solvedCount = Object.values(store.puzzles).filter(Boolean).length;

  return (
    <div className="page">
      <div className="layout">
        <div className="board-col">
          {puzzle && chess ? (
            <Board
              key={puzzle.id}
              fen={chess.fen()}
              orientation={side}
              movable={userTurn ? side : null}
              onMove={onMove}
              lastMove={last ? [last.from, last.to] : null}
              arrows={arrows}
            />
          ) : (
            <div className="box">No puzzles match this theme.</div>
          )}
        </div>
        <div className="panel">
          <h2>Puzzles</h2>
          <div className="stats">
            <div>
              <strong>{store.puzzleRating}</strong>
              <span>Your rating</span>
            </div>
            <div>
              <strong>{solvedCount}</strong>
              <span>Solved</span>
            </div>
            {puzzle && (
              <div>
                <strong>{status === 'solved' ? puzzle.rating : '?'}</strong>
                <span>Puzzle rating</span>
              </div>
            )}
          </div>

          {puzzle && (
            <div className={`comment ${status === 'solved' ? (failed ? '' : 'good') : wrong ? 'bad' : ''}`}>
              {status === 'solved'
                ? failed
                  ? 'Solution shown. Play through it in your head, then try the next one.'
                  : 'Solved!'
                : wrong
                  ? 'That is not the best move. Try again.'
                  : played === 0
                    ? 'Watch the opponent\'s move…'
                    : `Find the best move for ${side}.`}
              {delta !== null && (
                <span className="delta">
                  {' '}
                  Rating {delta >= 0 ? '+' : ''}
                  {delta}
                </span>
              )}
            </div>
          )}

          <div className="row">
            {status === 'solving' && puzzle && (
              <>
                <button
                  onClick={() => {
                    fail();
                    setHint(Math.min(2, hint + 1));
                  }}
                  disabled={!userTurn || hint >= 2}
                >
                  {hint === 0 ? 'Hint' : 'Show the move'}
                </button>
                <button onClick={showSolution} disabled={played === 0}>
                  Give up
                </button>
              </>
            )}
            {(status === 'solved' || !puzzle) && (
              <button className="primary" onClick={() => load(all, theme, puzzle?.id)}>
                Next puzzle
              </button>
            )}
          </div>

          <div className="form">
            <label>
              Theme
              <select
                value={theme}
                onChange={(e) => {
                  setTheme(e.target.value);
                  load(all, e.target.value, puzzle?.id);
                }}
              >
                {THEMES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {puzzle && status === 'solved' && (
            <p className="muted">
              Themes: {puzzle.themes.map(themeLabel).join(', ')}.{' '}
              <a href={`https://lichess.org/training/${puzzle.id}`} target="_blank" rel="noreferrer">
                View on Lichess
              </a>
            </p>
          )}
          <p className="muted small">Puzzles come from the Lichess open puzzle database.</p>
        </div>
      </div>
    </div>
  );
}
