import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move } from 'chess.js';
import { Board, type Arrow } from '../components/Board';
import { EvalBar } from '../components/EvalBar';
import { MoveList } from '../components/MoveList';
import { colorOf, gameResult, parseUci, replay, type Color } from '../lib/chess';
import { analyse, type Evaluation } from '../lib/engine';
import {
  GRADES,
  PIECE_NAMES,
  classify,
  evalFor,
  moveAccuracy,
  whiteWinChance,
  winLoss,
  type Grade,
} from '../lib/grading';
import { LEVELS, engineMove, saveLevel, savedLevel } from '../lib/levels';
import { continuations, identifyOpening, loadBook, useBook } from '../lib/openings';
import { explorerLink, mapLink } from '../lib/router';
import { logActivity, update } from '../lib/store';

/** Search depth for grading. Deep enough to see simple tactics, quick in the browser. */
const DEPTH = 13;
const PAUSE_KEY = 'chess-trainer:coach-pause';

interface PlannedMove {
  san: string;
  uci: string;
  from: string;
  to: string;
}

interface Review {
  ply: number;
  san: string;
  uci: string;
  grade: Grade;
  /** Drop in the mover's winning chances, percentage points. */
  loss: number;
  evalBefore: string;
  evalAfter: string;
  opening?: string;
  /** The engine's preferred move and line, when it differs from the move played. */
  best?: PlannedMove & { line: string[]; captured?: string; mateIn?: number };
  /** The opponent's strongest answer to the move played. */
  reply?: PlannedMove & { captured?: string; mateIn?: number };
}

function parseStart(param: string | null): string[] {
  if (!param) return [];
  try {
    return replay(param.split(/\s+/).filter(Boolean)).history();
  } catch {
    return [];
  }
}

function moveFrom(fen: string, uci: string | undefined): Move | undefined {
  if (!uci) return undefined;
  try {
    return new Chess(fen).move(parseUci(uci));
  } catch {
    return undefined;
  }
}

function lineSans(fen: string, pv: string[]): string[] {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (const uci of pv) {
    try {
      out.push(chess.move(parseUci(uci)).san);
    } catch {
      break;
    }
  }
  return out;
}

/** Mate in N for `side`, from an evaluation in White's terms. */
function mateFor(ev: Evaluation | null, side: 'w' | 'b'): number | undefined {
  if (ev?.mate === undefined) return undefined;
  const m = side === 'w' ? ev.mate : -ev.mate;
  return m > 0 ? m : undefined;
}

async function reviewMove(fenBefore: string, move: Move, ply: number, played: string[]): Promise<Review> {
  const [book, before] = await Promise.all([loadBook(), analyse(fenBefore, DEPTH)]);
  const after = await analyse(move.after, DEPTH);
  const mover = move.color;
  const them = mover === 'w' ? 'b' : 'w';
  const loss = winLoss(whiteWinChance(fenBefore, before), whiteWinChance(move.after, after), mover);
  const isBest = !!before?.best && before.best === move.lan;
  const isBook = continuations(book, fenBefore).some((c) => c.san === move.san);
  const grade = classify(loss, isBest, isBook);

  const review: Review = {
    ply,
    san: move.san,
    uci: move.lan,
    grade,
    loss,
    evalBefore: evalFor(before, fenBefore, mover),
    evalAfter: evalFor(after, move.after, mover),
    opening: identifyOpening(book, [...played, move.san])?.name,
  };

  const best = moveFrom(fenBefore, before?.best);
  if (best && !isBest) {
    review.best = {
      san: best.san,
      uci: best.lan,
      from: best.from,
      to: best.to,
      line: lineSans(fenBefore, before!.pv.slice(0, 6)),
      captured: best.captured ? PIECE_NAMES[best.captured] : undefined,
      mateIn: mateFor(before, mover),
    };
  }
  const reply = moveFrom(move.after, after?.best);
  if (reply) {
    review.reply = {
      san: reply.san,
      uci: reply.lan,
      from: reply.from,
      to: reply.to,
      captured: reply.captured ? PIECE_NAMES[reply.captured] : undefined,
      mateIn: mateFor(after, them),
    };
  }
  return review;
}

function explain(r: Review, them: string): string[] {
  const out: string[] = [];
  const bad = GRADES[r.grade].tone !== 'good' && r.grade !== 'good';
  switch (r.grade) {
    case 'book':
      out.push(r.opening ? `A known opening move. You are in the ${r.opening}.` : 'A known opening move.');
      break;
    case 'best':
      out.push("That is the engine's top choice.");
      break;
    case 'excellent':
      out.push(`Very close to the best move${r.best ? ` (${r.best.san})` : ''}.`);
      break;
    case 'good':
      out.push(`A reasonable move${r.best ? `, but ${r.best.san} was a little stronger` : ''}.`);
      break;
    default:
      if (r.best) out.push(`${r.best.san} was better.`);
  }
  if (bad && r.best?.mateIn) {
    out.push(`You had a forced mate in ${r.best.mateIn}, starting with ${r.best.san}.`);
  } else if (bad && r.best?.captured) {
    out.push(`${r.best.san} would have won a ${r.best.captured}.`);
  }
  if (bad && r.reply) {
    if (r.reply.mateIn) {
      out.push(`Now ${them} has a forced mate in ${r.reply.mateIn}, starting with ${r.reply.san}.`);
    } else if (r.reply.captured) {
      out.push(`It lets ${them} play ${r.reply.san}, taking your ${r.reply.captured}.`);
    } else {
      out.push(`${them}'s strongest answer is ${r.reply.san}.`);
    }
  }
  return out;
}

export function Coach({ params }: { params: URLSearchParams }) {
  const book = useBook();
  const movesParam = params.get('moves');
  const sideParam = params.get('side');
  const start = useMemo(() => parseStart(movesParam), [movesParam]);

  const [moves, setMoves] = useState<string[]>(start);
  const [side, setSide] = useState<Color>(sideParam === 'black' ? 'black' : 'white');
  const [level, setLevel] = useState(savedLevel);
  const [reviews, setReviews] = useState<Record<number, Review>>({});
  const [grading, setGrading] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [pauseOnMistakes, setPauseOnMistakes] = useState(() => localStorage.getItem(PAUSE_KEY) !== 'off');
  const [view, setView] = useState<number | null>(null);
  const [hint, setHint] = useState<Evaluation | null>(null);
  const [hintAsked, setHintAsked] = useState(false);
  const [showEval, setShowEval] = useState(false);
  const [evalNow, setEvalNow] = useState<{ fen: string; ev: Evaluation } | null>(null);
  const [thinking, setThinking] = useState(false);
  const generation = useRef(0);
  const logged = useRef(false);

  const reset = (nextSide: Color = side) => {
    generation.current++;
    logged.current = false;
    setSide(nextSide);
    setMoves(start);
    setReviews({});
    setGrading(null);
    setPaused(false);
    setView(null);
    setHintAsked(false);
  };

  useEffect(() => {
    reset(sideParam === 'black' ? 'black' : sideParam === 'white' ? 'white' : side);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, sideParam]);

  const live = view === null || view >= moves.length;
  const shown = useMemo(() => (live ? moves : moves.slice(0, view!)), [live, moves, view]);
  const game = useMemo(() => replay(moves), [moves]);
  const chess = useMemo(() => replay(shown), [shown]);
  const fen = chess.fen();
  const liveFen = game.fen();
  const history = chess.history({ verbose: true });
  const last = history[history.length - 1];
  const turn = colorOf(game.turn());
  const result = gameResult(game);
  const over = !!result;
  const userTurn = live && !over && turn === side && grading === null;
  const them = side === 'white' ? 'Black' : 'White';
  const mover = (ply: number): Color => (ply % 2 === 0 ? 'white' : 'black');

  // Analyse the position while the user thinks, so grading is quick.
  useEffect(() => {
    if (userTurn) analyse(liveFen, DEPTH);
  }, [userTurn, liveFen]);

  // The opponent replies once the user's move has been graded.
  useEffect(() => {
    if (over || turn === side || grading !== null || paused) return;
    const id = generation.current;
    const started = Date.now();
    let cancelled = false;
    setThinking(true);
    engineMove(liveFen, level).then((san) => {
      const wait = Math.max(0, 500 - (Date.now() - started));
      setTimeout(() => {
        if (cancelled || id !== generation.current || !san) return;
        setThinking(false);
        setMoves((m) => [...m, san]);
      }, wait);
    });
    return () => {
      cancelled = true;
      setThinking(false);
    };
  }, [liveFen, turn, side, over, grading, paused, level]);

  // Hint: the best move in the current position.
  useEffect(() => {
    setHint(null);
    if (!hintAsked || !userTurn) return;
    let current = true;
    analyse(liveFen, DEPTH).then((ev) => current && setHint(ev));
    return () => {
      current = false;
    };
  }, [hintAsked, userTurn, liveFen]);

  useEffect(() => {
    if (!showEval) return;
    let current = true;
    analyse(fen, DEPTH).then((ev) => current && ev && setEvalNow({ fen, ev }));
    return () => {
      current = false;
    };
  }, [showEval, fen]);

  useEffect(() => {
    if (over && !logged.current && Object.keys(reviews).length > 0) {
      logged.current = true;
      update(logActivity);
    }
  }, [over, reviews]);

  const onMove = (from: string, to: string, promotion?: string) => {
    if (!userTurn) return false;
    let move: Move;
    try {
      move = new Chess(liveFen).move({ from, to, promotion });
    } catch {
      return false;
    }
    const ply = moves.length;
    const id = generation.current;
    setMoves([...moves, move.san]);
    setGrading(ply);
    setHintAsked(false);
    reviewMove(liveFen, move, ply, moves).then((r) => {
      if (id !== generation.current) return;
      setReviews((rs) => ({ ...rs, [ply]: r }));
      setGrading(null);
      if (pauseOnMistakes && (r.grade === 'mistake' || r.grade === 'blunder')) setPaused(true);
    });
    return true;
  };

  /** Rewind to just before the user's move at `ply` so it can be played again. */
  const retry = (ply: number) => {
    generation.current++;
    logged.current = false;
    setMoves(moves.slice(0, ply));
    setReviews((rs) => Object.fromEntries(Object.entries(rs).filter(([k]) => Number(k) < ply)));
    setGrading(null);
    setPaused(false);
    setView(null);
    setHintAsked(false);
  };

  // The last of the user's moves, for "Take back".
  let lastMine = -1;
  for (let i = moves.length - 1; i >= start.length; i--) {
    if (mover(i) === side) {
      lastMine = i;
      break;
    }
  }

  // The review to show: the move just viewed, or the latest one in the live game.
  const focusPly = live ? lastMine : view! - 1;
  const focus = focusPly >= 0 ? reviews[focusPly] : undefined;
  const focusIsMine = focusPly >= 0 && mover(focusPly) === side;
  const boardAfterFocus = shown.length === focusPly + 1;

  const arrows: Arrow[] = [];
  if (focus && boardAfterFocus && GRADES[focus.grade].tone !== 'good') {
    if (focus.best) arrows.push({ from: focus.best.from, to: focus.best.to, color: 'green' });
    if (focus.reply) arrows.push({ from: focus.reply.from, to: focus.reply.to, color: 'red' });
  }
  const hintMove = hint && userTurn ? moveFrom(liveFen, hint.best) : undefined;
  if (hintMove) arrows.push({ from: hintMove.from, to: hintMove.to, color: 'blue' });

  const mine = Object.values(reviews);
  const accuracy = mine.length ? Math.round(mine.reduce((a, r) => a + moveAccuracy(r.loss), 0) / mine.length) : null;
  const counts = mine.reduce<Partial<Record<Grade, number>>>((c, r) => ({ ...c, [r.grade]: (c[r.grade] ?? 0) + 1 }), {});

  const marks = Object.fromEntries(
    mine.map((r) => [r.ply, { text: GRADES[r.grade].symbol, tone: GRADES[r.grade].tone, title: GRADES[r.grade].label }]),
  );

  const opening = useMemo(() => (book ? identifyOpening(book, shown) : undefined), [book, shown]);
  const ev = showEval && evalNow?.fen === fen ? evalNow.ev : null;

  let status: string;
  if (result) status = result;
  else if (!live) status = `Reviewing move ${Math.floor((view! - 1) / 2) + 1}. Click the last move or "Back to the game" to return.`;
  else if (grading !== null) status = 'The coach is looking at your move…';
  else if (paused) status = 'Paused so you can try that move again, or carry on.';
  else if (turn === side) status = 'Your move.';
  else status = thinking ? `${them} is thinking…` : '…';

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
          <h2>Coach</h2>
          <p className="muted">
            {opening ? `${opening.eco} · ${opening.name}` : start.length ? 'Custom starting position' : 'New game'}
          </p>

          <div className="comment">{status}</div>

          {focus && focusIsMine && (
            <div className={`review ${GRADES[focus.grade].tone}`}>
              <div className="review-head">
                <span className={`grade ${GRADES[focus.grade].tone}`}>{GRADES[focus.grade].symbol}</span>
                <div>
                  <strong>
                    {Math.floor(focus.ply / 2) + 1}
                    {focus.ply % 2 ? '…' : '.'} {focus.san}: {GRADES[focus.grade].label}
                  </strong>
                  <span className="small muted">
                    Evaluation for you {focus.evalBefore} → {focus.evalAfter}
                  </span>
                </div>
              </div>
              {explain(focus, them).map((t) => (
                <p key={t}>{t}</p>
              ))}
              {focus.best && GRADES[focus.grade].tone !== 'good' && (
                <p className="small muted">
                  Best line: <span className="text">{focus.best.line.join(' ')}</span>
                </p>
              )}
              {GRADES[focus.grade].tone !== 'good' && boardAfterFocus && (
                <p className="small muted">Green arrow: the better move. Red arrow: {them}'s best answer to yours.</p>
              )}
              <div className="row">
                {(paused || !live || GRADES[focus.grade].tone !== 'good') && (
                  <button className="primary" onClick={() => retry(focus.ply)}>
                    ↶ Try this move again
                  </button>
                )}
                {paused && live && <button onClick={() => setPaused(false)}>Carry on</button>}
              </div>
            </div>
          )}
          {grading !== null && <p className="muted">Grading {moves[grading]}…</p>}

          <div className="row">
            <button className="primary" onClick={() => reset()}>
              New game
            </button>
            <button onClick={() => lastMine >= 0 && retry(lastMine)} disabled={lastMine < 0}>
              Take back
            </button>
            <button onClick={() => setHintAsked(true)} disabled={!userTurn || hintAsked}>
              Hint
            </button>
            {!live && <button onClick={() => setView(null)}>Back to the game</button>}
          </div>
          {hintAsked && userTurn && (
            <p className="engine-line">
              {hintMove ? `The blue arrow shows the best move: ${hintMove.san}.` : 'Looking for the best move…'}
            </p>
          )}

          <div className="form">
            <label>
              Opponent
              <select
                value={level}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setLevel(v);
                  saveLevel(v);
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
              <select value={side} onChange={(e) => reset(e.target.value as Color)}>
                <option value="white">White</option>
                <option value="black">Black</option>
              </select>
            </label>
          </div>
          <div className="row">
            <label className="toggle">
              <input
                type="checkbox"
                checked={pauseOnMistakes}
                onChange={(e) => {
                  setPauseOnMistakes(e.target.checked);
                  localStorage.setItem(PAUSE_KEY, e.target.checked ? 'on' : 'off');
                  if (!e.target.checked) setPaused(false);
                }}
              />
              Stop after mistakes so I can retry
            </label>
            <label className="toggle">
              <input type="checkbox" checked={showEval} onChange={(e) => setShowEval(e.target.checked)} />
              Evaluation bar
            </label>
          </div>

          <MoveList
            moves={moves}
            cursor={live ? moves.length : view!}
            onSelect={(c) => setView(c >= moves.length ? null : c)}
            marks={marks}
          />

          {accuracy !== null && (
            <div className="scorecard">
              <div>
                <strong>{accuracy}%</strong>
                <span>Accuracy</span>
              </div>
              {(Object.keys(GRADES) as Grade[])
                .filter((g) => counts[g])
                .map((g) => (
                  <div key={g} className={GRADES[g].tone}>
                    <strong>{counts[g]}</strong>
                    <span>{GRADES[g].label}</span>
                  </div>
                ))}
            </div>
          )}

          <p className="small muted">
            Every move you make is checked by Stockfish at depth {DEPTH} and graded by how much it changed your winning
            chances. Click any move in the list to look back at it.
          </p>

          <div className="row links">
            <a href={explorerLink(moves)}>Review in the explorer</a>
            <a href={mapLink(shown)}>Open this position in the move map</a>
          </div>
        </div>
      </div>
    </div>
  );
}
