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

/** When the opponent holds its reply so the feedback can be read. */
const WAITS = {
  always: 'Always wait for me',
  better: 'Wait if there was a better move',
  never: 'Keep the game moving',
};
type Wait = keyof typeof WAITS;
const WAIT_KEY = 'chess-trainer:coach-wait';

function savedWait(): Wait {
  const saved = localStorage.getItem(WAIT_KEY) ?? '';
  return saved in WAITS ? (saved as Wait) : 'better';
}

/** Time to take in the grade when the opponent is not waiting, in ms. */
const READING_TIME = 1800;

/** Colours of the grade on the board, matching .grade in the styles. */
const TONE_FILL = { good: '#5d8a33', ok: '#8a6420', bad: '#9c3426' };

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

/** True when the move gave something up, not merely when another was a little stronger. */
const isPoor = (grade: Grade) => GRADES[grade].tone !== 'good' && grade !== 'good';

/** A different move was better. Book moves are left alone: theory is reason enough. */
const hasBetter = (r: Review) => !!r.best && r.grade !== 'book';

const numbered = (ply: number, san: string) => `${Math.floor(ply / 2) + 1}${ply % 2 ? '…' : '.'} ${san}`;

function explain(r: Review, them: string): string[] {
  const out: string[] = [];
  const bad = isPoor(r.grade);
  switch (r.grade) {
    case 'book':
      out.push(r.opening ? `A known opening move. You are in the ${r.opening}.` : 'A known opening move.');
      break;
    case 'best':
      out.push("That is the engine's top choice.");
      break;
    case 'excellent':
      out.push('Very close to the best move.');
      break;
    case 'good':
      out.push(`A reasonable move${r.best ? `, but ${r.best.san} was a little stronger` : ''}.`);
      break;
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
  const [wait, setWait] = useState(savedWait);
  /** Ply of the last move the user was happy to carry on from. */
  const [continued, setContinued] = useState(-1);
  const [view, setView] = useState<number | null>(null);
  /** Showing the position before the user's move, with the best move drawn in. */
  const [peek, setPeek] = useState(false);
  const [hint, setHint] = useState<Evaluation | null>(null);
  const [hintAsked, setHintAsked] = useState(false);
  const [showEval, setShowEval] = useState(false);
  const [evalNow, setEvalNow] = useState<{ fen: string; ev: Evaluation } | null>(null);
  const generation = useRef(0);
  /** Counts resets, so a fresh game gets a reply even when nothing else about it changed. */
  const [round, setRound] = useState(0);
  /** The opponent's move for the current position, kept while the user reads. */
  const reply = useRef<{ key: string; started: number; san: Promise<string | undefined> } | null>(null);
  const logged = useRef(false);
  const boardCol = useRef<HTMLDivElement>(null);

  const reset = (nextSide: Color = side) => {
    generation.current++;
    setRound((n) => n + 1);
    logged.current = false;
    setSide(nextSide);
    setMoves(start);
    setReviews({});
    setGrading(null);
    setContinued(-1);
    setView(null);
    setPeek(false);
    setHintAsked(false);
  };

  useEffect(() => {
    reset(sideParam === 'black' ? 'black' : sideParam === 'white' ? 'white' : side);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, sideParam]);

  const live = view === null || view >= moves.length;
  const game = useMemo(() => replay(moves), [moves]);
  const mover = (ply: number): Color => (ply % 2 === 0 ? 'white' : 'black');

  // The last of the user's moves, for "Take back".
  let lastMine = -1;
  for (let i = moves.length - 1; i >= start.length; i--) {
    if (mover(i) === side) {
      lastMine = i;
      break;
    }
  }

  // The move the card is about: the one being looked back at, or the user's latest. It stays on
  // screen through the opponent's reply, until the user's next move.
  const focusPly = live ? lastMine : view! - 1;
  const focus = focusPly >= 0 ? reviews[focusPly] : undefined;
  const focusIsMine = focusPly >= start.length && mover(focusPly) === side;
  const peeking = peek && !!focus?.best;

  const shown = useMemo(
    () => (peeking ? moves.slice(0, focusPly) : live ? moves : moves.slice(0, view!)),
    [peeking, focusPly, live, moves, view],
  );
  const chess = useMemo(() => replay(shown), [shown]);
  const fen = chess.fen();
  const liveFen = game.fen();
  const history = chess.history({ verbose: true });
  const last = history[history.length - 1];
  const turn = colorOf(game.turn());
  const result = gameResult(game);
  const over = !!result;
  const userTurn = live && !peeking && !over && turn === side && grading === null;
  const them = side === 'white' ? 'Black' : 'White';

  // The opponent's turn, straight after a graded move: this is when the feedback is read.
  const justGraded = !over && turn !== side && grading === null ? reviews[moves.length - 1] : undefined;
  const readOn = !!justGraded && continued === justGraded.ply;
  const waiting =
    !!justGraded && !readOn && (wait === 'always' || (wait === 'better' && hasBetter(justGraded)));
  const reading = !!justGraded && !readOn;

  // Analyse the position while the user thinks, so grading is quick.
  useEffect(() => {
    if (userTurn) analyse(liveFen, DEPTH);
  }, [userTurn, liveFen]);

  // The opponent replies once the user's move has been graded and there was time to read about it.
  const held = waiting || peeking || !live;
  useEffect(() => {
    if (over || turn === side || grading !== null || held) return;
    const id = generation.current;
    const started = Date.now();
    let cancelled = false;
    const key = `${id} ${level} ${liveFen}`;
    if (reply.current?.key !== key) reply.current = { key, started, san: engineMove(liveFen, level) };
    const search = reply.current;
    search.san.then((san) => {
      const delay = Math.max(0, reading ? READING_TIME - (Date.now() - started) : 500 - (Date.now() - search.started));
      setTimeout(() => {
        if (cancelled || id !== generation.current || !san) return;
        setMoves((m) => [...m, san]);
      }, delay);
    });
    return () => {
      cancelled = true;
    };
  }, [liveFen, turn, side, over, grading, held, reading, level, round]);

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
    setContinued(-1);
    setView(null);
    setPeek(false);
    setHintAsked(false);
  };

  const showBest = () => {
    setPeek(true);
    // On a phone the board may be scrolled away, above the move list.
    if (boardCol.current && boardCol.current.getBoundingClientRect().top < 0) {
      boardCol.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  };

  /** One step back: from the best move to the move being looked at, and from there to the game. */
  const back = () => (peeking ? setPeek(false) : setView(null));

  const boardAfterFocus = shown.length === focusPly + 1;
  const showsReply = !!focus?.reply && boardAfterFocus && isPoor(focus.grade);

  const arrows: Arrow[] = [];
  if (focus && peeking) {
    const played = parseUci(focus.uci);
    arrows.push({ from: played.from, to: played.to, color: 'yellow' });
    arrows.push({ from: focus.best!.from, to: focus.best!.to, color: 'green' });
  } else if (focus && boardAfterFocus) {
    if (hasBetter(focus)) arrows.push({ from: focus.best!.from, to: focus.best!.to, color: 'green' });
    if (showsReply) arrows.push({ from: focus.reply!.from, to: focus.reply!.to, color: 'red' });
    const { symbol, tone } = GRADES[focus.grade];
    arrows.push({ from: parseUci(focus.uci).to, label: { text: symbol, fill: TONE_FILL[tone] } });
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
  if (peeking) status = 'Green: best move. Yellow: yours.';
  else if (!live) status = `Looking back at move ${Math.floor(focusPly / 2) + 1}.`;
  else if (result) status = result;
  else if (grading !== null) status = 'Checking your move…';
  else if (waiting) status = `${them} waits until you press Continue.`;
  else if (turn !== side) status = `${them} is thinking…`;
  else if (hintAsked) status = hintMove ? `Hint: ${hintMove.san}, the blue arrow.` : 'Looking for the best move…';
  else if (last) status = `${them} played ${last.san}. Your move.`;
  else status = 'Your move.';

  const tone = focus && focusIsMine ? GRADES[focus.grade].tone : '';

  return (
    <div className="page coach">
      <div className="layout">
        <div className="board-col with-eval" ref={boardCol}>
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

          {/* Each part keeps its place from move to move, so nothing jumps while it is being read. */}
          <div className={`coach-card ${tone}`}>
            <p className="coach-status" role="status">
              {status}
            </p>
            {focusPly < 0 ? (
              <p className="coach-why">
                After each of your moves you see its grade and the best move here.
                {wait === 'always' && ` ${them} waits for you before replying.`}
                {wait === 'better' && ` When there was a better move, ${them} waits for you before replying.`}
              </p>
            ) : (
              <>
                <div className="review-head">
                  <span className={`grade ${tone}`}>{focus ? GRADES[focus.grade].symbol : '…'}</span>
                  <div>
                    <strong>
                      {numbered(focusPly, moves[focusPly])}
                      {focus && `: ${GRADES[focus.grade].label}`}
                    </strong>
                    <span className="small muted">
                      {focus
                        ? `Evaluation for you ${focus.evalBefore} → ${focus.evalAfter}`
                        : grading === focusPly
                          ? 'Grading…'
                          : 'Only your own moves are graded.'}
                    </span>
                  </div>
                </div>
                <div className="coach-best">
                  {focus?.best ? (
                    <>
                      <span>
                        {focus.grade === 'book' ? "Engine's choice" : 'Best move'} <strong>{focus.best.san}</strong>
                      </span>
                      <button aria-pressed={peeking} onClick={() => (peeking ? setPeek(false) : showBest())}>
                        {peeking ? 'Hide' : 'Show on board'}
                      </button>
                    </>
                  ) : (
                    focus && (
                      <span>
                        Best move <strong>{focus.san}</strong>, and you found it
                      </span>
                    )
                  )}
                </div>
                <div className="coach-why">
                  {focus && explain(focus, them).map((t) => <p key={t}>{t}</p>)}
                  {focus && hasBetter(focus) && (
                    <p className="small muted">
                      Best line: <span className="text">{focus.best!.line.join(' ')}</span>
                    </p>
                  )}
                  {showsReply && <p className="small muted">Red arrow: {them}'s best answer to your move.</p>}
                </div>
              </>
            )}
          </div>

          <div className="coach-bar">
            <button onClick={() => retry(focusPly)} disabled={!focusIsMine}>
              {focusPly < 0 || (live && !boardAfterFocus && !peeking) ? 'Take back' : 'Try again'}
            </button>
            <button onClick={() => setHintAsked(true)} disabled={!userTurn || hintAsked}>
              Hint
            </button>
            {peeking || !live ? (
              <button className="primary" onClick={back}>
                Back
              </button>
            ) : over ? (
              <button className="primary" onClick={() => reset()}>
                New game
              </button>
            ) : (
              <button
                className={reading ? 'primary' : ''}
                onClick={() => setContinued(moves.length - 1)}
                disabled={!reading}
              >
                Continue
              </button>
            )}
          </div>

          <p className="muted coach-opening">
            {opening ? `${opening.eco} · ${opening.name}` : start.length ? 'Custom starting position' : 'New game'}
          </p>
          <MoveList
            moves={moves}
            cursor={shown.length}
            onSelect={(c) => {
              setPeek(false);
              setView(c >= moves.length ? null : c);
            }}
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
            <label>
              After my move
              <select
                value={wait}
                onChange={(e) => {
                  setWait(e.target.value as Wait);
                  localStorage.setItem(WAIT_KEY, e.target.value);
                }}
              >
                {Object.entries(WAITS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="row">
            <button onClick={() => reset()}>New game</button>
            <label className="toggle">
              <input type="checkbox" checked={showEval} onChange={(e) => setShowEval(e.target.checked)} />
              Evaluation bar
            </label>
          </div>

          <p className="small muted">
            Every move you make is checked by Stockfish at depth {DEPTH} and graded by how much it changed your winning
            chances. Pick any move in the list to look back at it.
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
