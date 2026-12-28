import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { sansOf } from '../lib/chess';
import { JUDGE_DEPTH, analyse, type Evaluation } from '../lib/engine';
import { SOUND, evalFor, lineLosses, whiteWinChance, winLoss } from '../lib/grading';

/** A drop in winning chances (percentage points) too small to call one move better. */
const CLOSE = 2;

interface Props {
  fen: string;
  /** The engine's best moves in `fen`, best first; null until it has some. */
  top: { lines: Evaluation[]; done: boolean } | null;
  /** The move that was played here, to compare with the engine's. */
  played?: string;
}

/** The engine's best moves in a position, next to the one that was played. */
export function EngineMoves({ fen, top, played }: Props) {
  const turn = fen.split(' ')[1] as 'w' | 'b';
  const number = fen.split(' ')[5];
  const rows = useMemo(() => {
    const lines = top?.lines ?? [];
    const losses = lineLosses(fen, lines);
    return lines.map((ev, i) => ({ ev, line: sansOf(fen, ev.pv.slice(0, 6)), loss: losses[i] }));
  }, [fen, top]);
  const best = rows[0];
  const listed = rows.find((r) => r.line[0] === played);

  // A move outside the engine's list needs a look of its own.
  const [own, setOwn] = useState<{ fen: string; ev: Evaluation } | null>(null);
  const after = useMemo(() => (played ? new Chess(fen).move(played).after : null), [fen, played]);
  const missing = !!top?.done && !listed && !!after;
  useEffect(() => {
    if (!missing || !after) return;
    let live = true;
    analyse(after, JUDGE_DEPTH, () => live).then((ev) => live && ev && setOwn({ fen: after, ev }));
    return () => {
      live = false;
    };
  }, [missing, after]);
  const ownEv = missing && own?.fen === after ? own.ev : undefined;

  let verdict = '';
  if (played && top?.done && best && (listed || ownEv)) {
    const loss = listed ? listed.loss : winLoss(whiteWinChance(fen, best.ev), whiteWinChance(after!, ownEv!), turn);
    if (listed === best) verdict = `${played} is the engine's first choice too.`;
    else if (loss < CLOSE) verdict = `${played} is about as good as the engine's first choice, ${best.line[0]}.`;
    else verdict = `${played} holds up, but the engine likes ${best.line[0]} ${loss < SOUND ? 'a little ' : ''}more.`;
  }

  return (
    <div className="engine-moves" aria-live="polite">
      <div className="engine-moves-head">
        <strong>Engine's best moves</strong>
        <span className="small muted">
          {played ? `before ${number}${turn === 'w' ? '.' : '…'}${played}` : `at move ${number}`}
        </span>
      </div>
      {!best && <p className="muted">Thinking…</p>}
      {best && (
        <ol>
          {rows.map((r) => {
            const yours = r === listed;
            const weak = r.loss >= SOUND && !yours;
            return (
              <li key={r.line[0]} className={yours ? 'yours' : weak ? 'weak' : ''}>
                <strong>{r.line[0]}</strong>
                <span className="engine-moves-eval">{evalFor(r.ev, fen, turn)}</span>
                <span className="small muted">
                  {yours && <span className="badge ok">Your move</span>} {weak ? 'Does not hold up' : r.line.slice(1).join(' ')}
                </span>
              </li>
            );
          })}
          {ownEv && (
            <li className="yours">
              <strong>{played}</strong>
              <span className="engine-moves-eval">{evalFor(ownEv, after!, turn)}</span>
              <span className="small muted">
                <span className="badge ok">Your move</span> {sansOf(after!, ownEv.pv.slice(0, 5)).join(' ')}
              </span>
            </li>
          )}
        </ol>
      )}
      {verdict && <p>{verdict}</p>}
    </div>
  );
}
