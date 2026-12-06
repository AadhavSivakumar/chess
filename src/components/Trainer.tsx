import { useEffect, useRef, useState } from 'react';
import { Board, type Arrow } from './Board';
import { MoveList } from './MoveList';
import type { Line } from '../data/courses';
import { START_FEN } from '../data/courses';
import { describeDue, review } from '../lib/srs';
import { getState, logActivity, update } from '../lib/store';
import { explorerLink, playLink } from '../lib/router';

interface Props {
  line: Line;
  /** Start in drill mode even if the line has never been studied. */
  drillFirst?: boolean;
  nextLabel?: string;
  onNext?: () => void;
}

type Mode = 'study' | 'drill';

export function Trainer({ line, drillFirst, nextLabel, onNext }: Props) {
  const known = !!getState().cards[line.id];
  const [mode, setMode] = useState<Mode>(known || drillFirst ? 'drill' : 'study');
  const [ply, setPly] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const recorded = useRef(false);

  const total = line.moves.length;
  const finished = ply >= total;
  const next = line.moves[ply];
  const prev = line.moves[ply - 1];
  const fen = prev ? prev.fenAfter : START_FEN;
  const userToMove = !finished && (ply % 2 === 0 ? 'white' : 'black') === line.side;

  const restart = (m: Mode) => {
    setMode(m);
    setPly(0);
    setMistakes(0);
    setAttempts(0);
    setRevealed(false);
    setWrong(false);
    setResult(null);
    recorded.current = false;
  };

  // Drill: the opponent's moves play themselves.
  useEffect(() => {
    if (mode !== 'drill' || finished || userToMove) return;
    const t = setTimeout(() => setPly((p) => p + 1), ply === 0 ? 400 : 650);
    return () => clearTimeout(t);
  }, [mode, ply, finished, userToMove]);

  // Drill: record the result once the line is complete.
  useEffect(() => {
    if (mode !== 'drill' || !finished || recorded.current) return;
    recorded.current = true;
    const clean = mistakes === 0;
    update((s) => logActivity({ ...s, cards: { ...s.cards, [line.id]: review(s.cards[line.id], clean) } }));
    const card = getState().cards[line.id];
    setResult(
      clean
        ? `Perfect! ${describeDue(card).replace('Due in', 'You will see this line again in')}.`
        : `Done, with ${mistakes} mistake${mistakes === 1 ? '' : 's'}. It will come back in a few minutes for another try.`,
    );
  }, [mode, finished, mistakes, line.id]);

  // Study: arrow keys step through the line.
  useEffect(() => {
    if (mode !== 'study') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setPly((p) => Math.min(total, p + 1));
      if (e.key === 'ArrowLeft') setPly((p) => Math.max(0, p - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, total]);

  const onMove = (from: string, to: string, promotion?: string) => {
    if (mode === 'study') {
      // In study mode, playing the right move also advances.
      if (next && from === next.from && to === next.to) {
        setPly(ply + 1);
        return true;
      }
      return false;
    }
    if (!next || !userToMove) return false;
    if (from === next.from && to === next.to && (promotion ?? undefined) === (next.promotion ?? undefined)) {
      setPly(ply + 1);
      setAttempts(0);
      setRevealed(false);
      setWrong(false);
      return true;
    }
    setMistakes((m) => m + (attempts === 0 && !revealed ? 1 : 0));
    setAttempts((a) => a + 1);
    setWrong(true);
    return false;
  };

  const reveal = () => {
    if (!revealed && attempts === 0) setMistakes((m) => m + 1);
    setRevealed(true);
  };

  const showHint = mode === 'drill' && userToMove && (revealed || attempts >= 2);
  const arrows: Arrow[] = [];
  if (showHint && next) arrows.push({ from: next.from, to: next.to, color: 'green' });
  if (mode === 'study' && next) arrows.push({ from: next.from, to: next.to, color: 'blue' });

  const comment = prev?.comment ?? (mode === 'drill' ? line.moves[ply - 2]?.comment : undefined);
  const sans = line.moves.map((m) => m.san);
  const shown = mode === 'study' ? sans : sans.slice(0, ply);

  return (
    <div className="layout">
      <div className="board-col">
        <Board
          fen={fen}
          orientation={line.side}
          movable={mode === 'study' ? (finished ? null : 'both') : userToMove ? line.side : null}
          onMove={onMove}
          lastMove={prev ? [prev.from, prev.to] : null}
          arrows={arrows}
        />
      </div>
      <div className="panel">
        <div className="tabs">
          <button className={mode === 'study' ? 'active' : ''} onClick={() => restart('study')}>
            Study
          </button>
          <button className={mode === 'drill' ? 'active' : ''} onClick={() => restart('drill')}>
            Practise
          </button>
        </div>
        <h2>
          {line.name} <span className="badge eco-code">{line.eco}</span>
        </h2>
        {line.aka && <p className="muted small">Also known as: {line.aka}</p>}
        <p className="muted">
          You play {line.side}. {line.summary}
        </p>

        <div className="progress" aria-label="Progress through the line">
          <div style={{ width: `${(ply / total) * 100}%` }} />
        </div>

        {mode === 'study' && (
          <>
            <div className="comment">
              {prev ? (
                <>
                  <strong>
                    {Math.ceil(ply / 2)}
                    {ply % 2 === 1 ? '.' : '…'} {prev.san}
                  </strong>{' '}
                  {prev.comment ?? ''}
                </>
              ) : (
                'Step through the moves with the buttons or the arrow keys. The blue arrow shows the next move.'
              )}
            </div>
            <div className="row">
              <button onClick={() => setPly(Math.max(0, ply - 1))} disabled={ply === 0}>
                ← Back
              </button>
              {finished ? (
                <button className="primary" onClick={() => restart('drill')}>
                  Now practise it
                </button>
              ) : (
                <button className="primary" onClick={() => setPly(ply + 1)}>
                  Next →
                </button>
              )}
            </div>
          </>
        )}

        {mode === 'drill' && (
          <>
            <div className={`comment ${wrong && !finished ? 'bad' : ''} ${finished ? 'good' : ''}`}>
              {finished ? (
                result
              ) : wrong && userToMove ? (
                attempts >= 2 ? (
                  'Not that one. Follow the green arrow.'
                ) : (
                  'Not the move in this line. Try again.'
                )
              ) : (
                (comment ?? (userToMove ? 'Your move.' : '…'))
              )}
            </div>
            {!finished && comment && wrong && <p className="muted">Previous move: {comment}</p>}
            <div className="row">
              {!finished && (
                <button onClick={reveal} disabled={!userToMove || showHint}>
                  Show the move
                </button>
              )}
              {finished && <button onClick={() => restart('drill')}>Practise again</button>}
              {finished && onNext && (
                <button className="primary" onClick={onNext}>
                  {nextLabel ?? 'Next line'}
                </button>
              )}
            </div>
          </>
        )}

        <MoveList moves={shown} cursor={ply} onSelect={mode === 'study' ? setPly : undefined} />

        <div className="row links">
          <a href={playLink(sans, line.side)}>Play on from here against the engine</a>
          <a href={explorerLink(sans)}>Open in explorer</a>
        </div>
      </div>
    </div>
  );
}
