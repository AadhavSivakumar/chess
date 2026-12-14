import { useEffect, useRef, useState } from 'react';
import { Chess, type Move } from 'chess.js';
import { Board, type Arrow } from '../components/Board';
import { drills, findDrill, type Drill } from '../data/drills';
import { parseUci } from '../lib/chess';
import { analyse, getEngine, type Evaluation } from '../lib/engine';
import { logActivity, update, useStore } from '../lib/store';

const DEPTH = 14;

const GOALS: Record<Drill['goal'], string> = {
  mate: 'Checkmate',
  promote: 'Make a queen',
  draw: 'Hold the draw',
};

export function Drills({ path }: { path: string[] }) {
  const d = path[1] ? findDrill(path[1]) : undefined;
  if (d) return <Run key={d.id} d={d} />;
  return <List />;
}

function List() {
  const { drills: records } = useStore();
  return (
    <div className="page">
      <h1>Endgame drills</h1>
      <p className="muted">
        The checkmates and endgames every beginner course teaches first. You play them out against the engine at full
        strength. It defends as stubbornly as it can, so if you win, you know the technique.
      </p>
      <div className="grid">
        {drills.map((d) => {
          const best = records[d.id];
          return (
            <a key={d.id} className="card" href={`#/drills/${d.id}`}>
              <h3>{d.title}</h3>
              <p>{d.brief}</p>
              <div className="card-foot">
                <span className={`badge side-${d.side}`}>{GOALS[d.goal]}</span>
                {best !== undefined ? (
                  <span className="badge ok">Done{d.goal !== 'draw' ? ` in ${best}` : ''}</span>
                ) : (
                  <span className="small muted">{d.goal === 'draw' ? `Survive ${d.moves} moves` : `Target: ${d.moves} moves`}</span>
                )}
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}

type Phase = 'play' | 'thinking' | 'failed' | 'won';

interface Ply {
  fen: string;
  move?: Move;
}

/** Score in centipawns for `side` (mates count as ±100000). */
function scoreFor(ev: Evaluation | null, side: 'w' | 'b'): number {
  if (!ev) return 0;
  const white = ev.mate !== undefined ? (ev.mate > 0 ? 100000 : ev.mate < 0 ? -100000 : 0) : (ev.cp ?? 0);
  return side === 'w' ? white : -white;
}

function sanOf(fen: string, uci?: string): string | undefined {
  if (!uci) return undefined;
  try {
    return new Chess(fen).move(parseUci(uci)).san;
  } catch {
    return undefined;
  }
}

function Run({ d }: { d: Drill }) {
  const me = d.side === 'white' ? 'w' : 'b';
  const [plies, setPlies] = useState<Ply[]>([{ fen: d.fen }]);
  const [phase, setPhase] = useState<Phase>('play');
  const [message, setMessage] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const live = useRef(0);

  const current = plies[plies.length - 1];
  const fen = current.fen;
  const used = plies.filter((p) => p.move && p.move.color === me).length;
  const turn = new Chess(fen).turn();

  useEffect(() => () => void live.current++, []);

  const reset = () => {
    live.current++;
    setPlies([{ fen: d.fen }]);
    setPhase('play');
    setMessage('');
    setHint(null);
  };

  /** Back to the position before your last move. */
  const takeBack = () => {
    live.current++;
    let i = plies.length - 1;
    while (i > 0 && plies[i].move?.color !== me) i--;
    setPlies(plies.slice(0, Math.max(1, i)));
    setPhase('play');
    setMessage('Taken back. Try another move.');
    setHint(null);
  };

  const win = (text: string, moves: number) => {
    setPhase('won');
    setMessage(text);
    update((s) =>
      logActivity({ ...s, drills: { ...s.drills, [d.id]: Math.min(s.drills[d.id] ?? Infinity, moves) } }),
    );
  };

  const fail = (text: string) => {
    setPhase('failed');
    setMessage(text);
  };

  const enginePlays = async (history: Ply[], token: number, moves: number) => {
    const before = history[history.length - 1].fen;
    const ev = await getEngine('play').search(before, { skill: 20, movetime: 500 });
    if (token !== live.current) return;
    const chess = new Chess(before);
    let move: Move;
    try {
      move = chess.move(parseUci(ev.best ?? ''));
    } catch {
      move = chess.move(new Chess(before).moves()[0]);
    }
    const next = [...history, { fen: chess.fen(), move }];
    setPlies(next);
    if (chess.isCheckmate()) return fail(`${move.san}: checkmate. The defense broke down earlier; take back and try again.`);
    if (chess.isDraw()) {
      if (d.goal === 'draw') return win(`${move.san}, and the game is a draw. Well held!`, moves);
      return fail(`${move.san}, and the game is drawn.`);
    }
    setPhase('play');
    setMessage(`${move.san}. Your move.`);
  };

  const onMove = (from: string, to: string, promotion?: string) => {
    if (phase !== 'play' || turn !== me) return false;
    const chess = new Chess(fen);
    let move: Move;
    try {
      move = chess.move({ from, to, promotion });
    } catch {
      return false;
    }
    const history = [...plies, { fen: chess.fen(), move }];
    const moves = used + 1;
    setPlies(history);
    setHint(null);
    const token = ++live.current;

    if (chess.isCheckmate()) {
      const par = d.goal === 'mate' ? (moves <= d.moves ? ' Right on target.' : ` The target was ${d.moves}; try again for a faster mate.`) : '';
      win(`${move.san}: checkmate in ${moves} moves!${par}`, moves);
      return true;
    }
    if (chess.isStalemate()) {
      if (d.goal === 'draw') win(`${move.san}: stalemate, and a draw. Held!`, moves);
      else fail(`${move.san} is stalemate: your opponent has no legal move but is not in check, so the game is a draw. Always leave the king a square until you can mate.`);
      return true;
    }
    if (chess.isDraw()) {
      if (d.goal === 'draw') win(`${move.san}, and there is nothing left to win with: a draw. Held!`, moves);
      else fail(`${move.san} leaves a draw.`);
      return true;
    }

    setPhase('thinking');
    setMessage(`${move.san}. Checking…`);
    Promise.all([analyse(fen, DEPTH), analyse(chess.fen(), DEPTH)]).then(([before, after]) => {
      if (token !== live.current) return;
      const score = scoreFor(after, me);
      const best = sanOf(fen, before?.best);
      const better = best && best !== move.san ? ` ${best} was better.` : '';
      if (d.goal === 'draw') {
        if (score <= -300) return fail(`${move.san} loses: the engine now finds a win for your opponent.${better}`);
        if (moves >= d.moves) return win(`You held for ${moves} moves. The engine still sees no win: drawn.`, moves);
      } else {
        if (score < 300) {
          const why = scoreFor(before, me) >= 300 ? 'lets the win slip: the engine now calls it a draw.' : 'does not win.';
          return fail(`${move.san} ${why}${better}`);
        }
        if (d.goal === 'promote' && move.promotion) return win(`${move.san}: a new queen, and it is safe. Won!`, moves);
      }
      setMessage(`${move.san}. Your opponent is thinking…`);
      enginePlays(history, token, moves);
    });
    return true;
  };

  const showHint = () => {
    analyse(fen, DEPTH).then((ev) => {
      if (ev?.best) setHint(ev.best);
    });
  };

  const arrows: Arrow[] = [];
  if (hint && phase === 'play') arrows.push({ ...parseUci(hint), color: 'blue' });
  const last = current.move;
  const tone = phase === 'won' ? 'good' : phase === 'failed' ? 'bad' : '';

  return (
    <div className="page">
      <a className="back" href="#/drills">
        ← All drills
      </a>
      <div className="layout">
        <div className="board-col">
          <Board
            fen={fen}
            orientation={d.side}
            movable={phase === 'play' && turn === me ? d.side : null}
            onMove={onMove}
            lastMove={last ? [last.from, last.to] : null}
            arrows={arrows}
          />
        </div>
        <div className="panel">
          <h2>{d.title}</h2>
          <p className="muted">{d.brief}</p>
          <p className="small">
            <span className={`badge side-${d.side}`}>You play {d.side}</span>{' '}
            <strong>{GOALS[d.goal]}</strong>
            {d.goal === 'draw' ? ` for ${d.moves} moves` : `, ideally within ${d.moves} moves`} · moves used: {used}
          </p>

          <div className={`comment ${tone}`}>{message || `Your move as ${d.side}.`}</div>

          <div className="row">
            {phase === 'play' && (
              <button onClick={showHint} disabled={!!hint}>
                Hint
              </button>
            )}
            {phase === 'failed' && (
              <button className="primary" onClick={takeBack}>
                Take back
              </button>
            )}
            <button className={phase === 'won' ? 'primary' : ''} onClick={reset}>
              {phase === 'won' ? 'Play it again' : 'Start over'}
            </button>
          </div>

          <h3>Technique</h3>
          <ol className="tips">
            {d.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
