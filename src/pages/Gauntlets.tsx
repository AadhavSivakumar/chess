import { useEffect, useMemo, useState } from 'react';
import { Chess, type Move } from 'chess.js';
import { Board, type Arrow } from '../components/Board';
import { findGauntlet, gauntlets, type Gauntlet } from '../data/gauntlets';
import { parseUci } from '../lib/chess';
import { analyse } from '../lib/engine';
import { PIECE_NAMES, whiteWinChance, winLoss } from '../lib/grading';
import { identifyOpening, useBook } from '../lib/openings';
import { logActivity, update, useStore } from '../lib/store';

const LIVES = 3;
const DEPTH = 12;

export function Gauntlets({ path }: { path: string[] }) {
  const g = path[1] ? findGauntlet(path[1]) : undefined;
  if (g) return <Run key={g.id} g={g} />;
  return <List />;
}

function List() {
  const { gauntlets: records } = useStore();
  return (
    <div className="page">
      <h1>Gauntlets</h1>
      <p className="muted">
        Each gauntlet is a run of challenges. Your opponent plays a known opening or trap, and you have to find the
        standard defense at every turn. You have {LIVES} lives per run: a wrong move costs one. Moves that the engine
        rates as just as good are accepted too, and you are shown the usual move.
      </p>
      <div className="grid">
        {gauntlets.map((g) => {
          const r = records[g.id];
          return (
            <a key={g.id} className="card" href={`#/gauntlets/${g.id}`}>
              <h3>{g.name}</h3>
              <p>{g.blurb}</p>
              <div className="card-foot">
                <span className={`badge side-${g.side}`}>You play {g.side}</span>
                <span className="small muted">{g.challenges.length} challenges</span>
                {r?.completedLosing !== undefined ? (
                  <span className="badge ok">
                    {r.completedLosing === 0
                      ? 'Flawless'
                      : `Cleared, ${r.completedLosing} ${r.completedLosing === 1 ? 'life' : 'lives'} lost`}
                  </span>
                ) : r ? (
                  <span className="small muted">
                    Best: {r.best}/{g.challenges.length}
                  </span>
                ) : null}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}

type Phase = 'play' | 'checking' | 'wrong' | 'alternative' | 'cleared' | 'failed' | 'done';

interface Trial {
  move: Move;
  reply?: Move;
  mateIn?: number;
}

function moveFrom(fen: string, uci?: string): Move | undefined {
  if (!uci) return undefined;
  try {
    return new Chess(fen).move(parseUci(uci));
  } catch {
    return undefined;
  }
}

function Run({ g }: { g: Gauntlet }) {
  const book = useBook();
  const [ci, setCi] = useState(0);
  const [si, setSi] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [phase, setPhase] = useState<Phase>('play');
  const [trial, setTrial] = useState<Trial | null>(null);
  const [message, setMessage] = useState<string>('');
  const [hint, setHint] = useState(false);

  const challenge = g.challenges[ci];
  const steps = challenge.steps;
  const step = steps[si];
  const mainLine = useMemo(() => {
    const chess = new Chess();
    const fens = [chess.fen()];
    const moves: Move[] = [];
    for (const s of steps) {
      moves.push(chess.move(s.sans[0]));
      fens.push(chess.fen());
    }
    return { fens, moves };
  }, [steps]);

  const fen = trial ? trial.move.after : mainLine.fens[si];
  const lastMove = trial ? trial.move : mainLine.moves[si - 1];
  const playedSans = mainLine.moves.slice(0, si).map((m) => m.san);
  const opening = book ? identifyOpening(book, trial ? [...playedSans, trial.move.san] : playedSans) : undefined;
  const them = g.side === 'white' ? 'Black' : 'White';

  const startChallenge = (index: number) => {
    setCi(index);
    setSi(0);
    setPhase('play');
    setTrial(null);
    setHint(false);
    setMessage('');
  };

  const restart = () => {
    setLives(LIVES);
    startChallenge(0);
  };

  const record = (cleared: number, livesLeft: number) => {
    update((s) => {
      const prev = s.gauntlets[g.id] ?? { best: 0 };
      const completed = cleared === g.challenges.length;
      const losing = LIVES - livesLeft;
      return logActivity({
        ...s,
        gauntlets: {
          ...s.gauntlets,
          [g.id]: {
            best: Math.max(prev.best, cleared),
            completedLosing: completed
              ? Math.min(prev.completedLosing ?? Infinity, losing)
              : prev.completedLosing,
          },
        },
      });
    });
  };

  const advance = (next: number) => {
    setTrial(null);
    setHint(false);
    if (next >= steps.length) {
      if (ci + 1 >= g.challenges.length) {
        setPhase('done');
        record(g.challenges.length, lives);
      } else setPhase('cleared');
    } else {
      setPhase('play');
    }
    setSi(next);
  };

  // The opponent plays its scripted move.
  useEffect(() => {
    if (phase !== 'play' || !step || step.yours) return;
    const t = setTimeout(() => {
      const m = mainLine.moves[si];
      setMessage(`${them} plays ${m.san}.${step.comment ? ` ${step.comment}` : ''}`);
      advance(si + 1);
    }, 650);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, si, ci]);

  const onMove = (from: string, to: string, promotion?: string) => {
    if (phase !== 'play' || !step?.yours) return false;
    let move: Move;
    try {
      move = new Chess(step.fenBefore).move({ from, to, promotion });
    } catch {
      return false;
    }
    const main = step.sans[0];
    if (step.sans.includes(move.san)) {
      const alt = move.san !== main ? ` ${move.san} works too; the main line continues with ${main}.` : '';
      setMessage(`✓ ${move.san}.${step.comment ? ` ${step.comment}` : ''}${alt}`);
      advance(si + 1);
      return true;
    }
    // Not the book move: ask the engine whether it holds up.
    setTrial({ move });
    setPhase('checking');
    setMessage(`Checking ${move.san}…`);
    const fenBefore = step.fenBefore;
    Promise.all([analyse(fenBefore, DEPTH), analyse(move.after, DEPTH)]).then(([before, after]) => {
      const loss = winLoss(whiteWinChance(fenBefore, before), whiteWinChance(move.after, after), move.color);
      if (loss < 5) {
        setPhase('alternative');
        setMessage(
          `${move.san} is a good move too: the engine rates it about as highly. The standard defense here is ${main}, so the challenge continues with that.`,
        );
        return;
      }
      const reply = moveFrom(move.after, after?.best);
      const mate = after?.mate !== undefined ? (move.color === 'w' ? -after.mate : after.mate) : undefined;
      setTrial({ move, reply, mateIn: mate && mate > 0 ? mate : undefined });
      const left = lives - 1;
      setLives(left);
      let why = '';
      if (reply?.san.endsWith('#')) why = `${them} plays ${reply.san}: checkmate.`;
      else if (reply && mate && mate > 0) why = `${them} answers ${reply.san} with a forced mate in ${mate}.`;
      else if (reply?.captured) why = `${them} answers ${reply.san}, winning your ${PIECE_NAMES[reply.captured]}.`;
      else if (reply) why = `${them}'s best answer is ${reply.san} (red arrow), and your position gets worse.`;
      setMessage(`✗ ${move.san} does not hold up. ${why}`);
      if (left <= 0) {
        setPhase('failed');
        record(ci, 0);
      } else setPhase('wrong');
    });
    return true;
  };

  const arrows: Arrow[] = [];
  if (trial?.reply && (phase === 'wrong' || phase === 'failed')) {
    arrows.push({ from: trial.reply.from, to: trial.reply.to, color: 'red' });
  }
  if (hint && step?.yours && !trial) {
    const m = mainLine.moves[si];
    arrows.push({ from: m.from, to: m.to, color: 'green' });
  }

  const tone =
    phase === 'wrong' || phase === 'failed' ? 'bad' : message.startsWith('✓') || phase === 'cleared' || phase === 'done' ? 'good' : '';

  return (
    <div className="page">
      <a className="back" href="#/gauntlets">
        ← All gauntlets
      </a>
      <div className="layout">
        <div className="board-col">
          <Board
            fen={fen}
            orientation={g.side}
            movable={phase === 'play' && step?.yours ? g.side : null}
            onMove={onMove}
            lastMove={lastMove ? [lastMove.from, lastMove.to] : null}
            arrows={arrows}
          />
        </div>
        <div className="panel">
          <h2>{g.name}</h2>
          <div className="gauntlet-status">
            <div className="challenge-dots">
              {g.challenges.map((c, i) => (
                <span
                  key={c.id}
                  title={c.title}
                  className={i < ci || (i === ci && (phase === 'cleared' || phase === 'done')) ? 'done' : i === ci ? 'current' : ''}
                />
              ))}
            </div>
            <span className="lives" title={`${lives} of ${LIVES} lives left`}>
              {'♥'.repeat(lives)}
              <span className="lost">{'♥'.repeat(LIVES - lives)}</span>
            </span>
          </div>

          <h3>
            Challenge {ci + 1} of {g.challenges.length}: {challenge.title}
          </h3>
          <p className="muted">{challenge.brief}</p>
          {opening && (
            <p className="small">
              <span className="badge eco-code">{opening.eco}</span> {opening.name}
            </p>
          )}

          <div className={`comment ${tone}`}>
            {message ||
              (step?.yours ? `Your move as ${g.side}.` : `${them} is about to play.`)}
            {phase === 'play' && step?.yours && message && <div className="small muted">Your move.</div>}
          </div>

          <div className="row">
            {phase === 'play' && step?.yours && (
              <button onClick={() => setHint(true)} disabled={hint}>
                Hint
              </button>
            )}
            {phase === 'wrong' && (
              <>
                <button
                  className="primary"
                  onClick={() => {
                    setTrial(null);
                    setPhase('play');
                    setMessage('Try again.');
                  }}
                >
                  Try again
                </button>
                <button
                  onClick={() => {
                    setTrial(null);
                    setPhase('play');
                    setHint(true);
                    setMessage(`The standard defense is shown by the green arrow.`);
                  }}
                >
                  Show the answer
                </button>
              </>
            )}
            {phase === 'alternative' && (
              <button className="primary" onClick={() => advance(si + 1)}>
                Continue with {step?.sans[0]}
              </button>
            )}
            {phase === 'cleared' && (
              <button className="primary" onClick={() => startChallenge(ci + 1)}>
                Next challenge →
              </button>
            )}
            {(phase === 'failed' || phase === 'done') && (
              <button className="primary" onClick={restart}>
                Run the gauntlet again
              </button>
            )}
          </div>

          {phase === 'cleared' && <p className="muted">Challenge cleared.</p>}
          {phase === 'failed' && (
            <p className="muted">
              Out of lives. You cleared {ci} of {g.challenges.length} challenges.
            </p>
          )}
          {phase === 'done' && (
            <p>
              <strong>Gauntlet complete!</strong>{' '}
              {lives === LIVES ? 'Flawless: no lives lost.' : `You lost ${LIVES - lives} ${LIVES - lives === 1 ? 'life' : 'lives'}.`}
            </p>
          )}

          <div className="move-list">
            {mainLine.moves.slice(0, si).map((m, i) => (
              <span key={i} className="move-item">
                {i % 2 === 0 && <span className="move-number">{i / 2 + 1}.</span>}
                <span className="move-text">{m.san}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
