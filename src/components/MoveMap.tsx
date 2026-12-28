import { useEffect, useMemo, useState } from 'react';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import { colorOf, sanOf, sansOf } from '../lib/chess';
import { analyse, type Evaluation } from '../lib/engine';
import { PIECE_NAMES, evalFor } from '../lib/grading';
import {
  continuations,
  familiesAfter,
  linesThrough,
  nameAt,
  type Book,
  type Continuation,
  type OpeningName,
} from '../lib/openings';
import type { Arrow } from './Board';

const DEPTH = 11;

const GLYPHS: Record<'w' | 'b', Record<PieceSymbol, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

interface Option {
  move: Move;
  fen: string;
  /** Named lines that pass through the position after this move. */
  lines: number;
  /** The opening named at exactly this position. */
  opening?: OpeningName;
  families: { family: string; lines: number }[];
  replies: Continuation[];
}

function optionsFor(book: Book, played: string[], fen: string, square: string): Option[] {
  const chess = new Chess(fen);
  return chess
    .moves({ square: square as Square, verbose: true })
    .map((move) => {
      const after = move.after;
      const lines = linesThrough(book, after);
      return {
        move,
        fen: after,
        lines,
        opening: nameAt(book, after),
        families: lines ? familiesAfter(book, [...played, move.san]) : [],
        replies: continuations(book, after),
      };
    })
    .sort((a, b) => b.lines - a.lines);
}

/** Squares of the side to move's pieces that have at least one book move. */
function bookPieces(book: Book, fen: string) {
  const chess = new Chess(fen);
  const bySquare = new Map<string, { square: string; piece: PieceSymbol; moves: string[] }>();
  for (const c of continuations(book, fen)) {
    const m = chess.moves({ verbose: true }).find((x) => x.san === c.san);
    if (!m) continue;
    const entry = bySquare.get(m.from) ?? { square: m.from, piece: m.piece, moves: [] };
    entry.moves.push(m.san);
    bySquare.set(m.from, entry);
  }
  return [...bySquare.values()];
}

/** A plain-language note on what a move does, for beginners. */
function describe(move: Move, fenAfter: string): string[] {
  const notes: string[] = [];
  if (move.captured) notes.push(`captures a ${PIECE_NAMES[move.captured]}`);
  if (move.isKingsideCastle() || move.isQueensideCastle()) notes.push('castles the king to safety');
  if (move.promotion) notes.push(`promotes to a ${PIECE_NAMES[move.promotion]}`);
  const after = new Chess(fenAfter);
  if (after.isCheckmate()) notes.push('checkmate');
  else if (after.inCheck()) notes.push('gives check');
  // Is the moved piece now attacked and not defended?
  const square = move.to as Square;
  const attackers = after.attackers(square, after.turn());
  const defenders = after.attackers(square, move.color);
  if (attackers.length && !defenders.length && move.piece !== 'k') {
    notes.push(`leaves the ${PIECE_NAMES[move.promotion ?? move.piece]} undefended where it can be taken`);
  }
  if (move.piece === 'p' && ['d', 'e'].includes(move.to[0]) && ['4', '5'].includes(move.to[1])) {
    notes.push('claims the centre');
  }
  return notes;
}

/**
 * What the move map knows about a position. The board needs the arrows and the
 * panel the rest, so the page calls this once and hands the result to both.
 * Pass a null book while the map is hidden or the book is loading.
 */
export function useMoveMap(book: Book | null, moves: string[], fen: string, selected: string | null, engineOn: boolean) {
  const [hover, setHover] = useState<string | null>(null);
  const [evals, setEvals] = useState<Record<string, Evaluation>>({});

  useEffect(() => setHover(null), [fen]);

  const pieces = useMemo(() => (book ? bookPieces(book, fen) : []), [book, fen]);
  const options = useMemo(
    () => (book && selected ? optionsFor(book, moves, fen, selected) : []),
    [book, moves, fen, selected],
  );

  // Ask the engine about every move of the selected piece, one at a time.
  useEffect(() => {
    if (!engineOn || !options.length) return;
    let live = true;
    (async () => {
      for (const o of options) {
        const ev = await analyse(o.fen, DEPTH, () => live);
        if (!live) return;
        if (ev) setEvals((e) => ({ ...e, [o.fen]: ev }));
      }
    })();
    return () => {
      live = false;
    };
  }, [options, engineOn]);

  const arrows: Arrow[] = [];
  if (selected) {
    for (const o of options) if (o.lines) arrows.push({ from: o.move.from, to: o.move.to, color: 'green' });
    const h = options.find((o) => o.move.lan === hover);
    if (h) {
      arrows.push({ from: h.move.from, to: h.move.to, color: 'blue' });
      const reply = h.replies[0]?.san ?? sanOf(h.fen, evals[h.fen]?.best);
      if (reply) {
        const r = new Chess(h.fen).move(reply);
        arrows.push({ from: r.from, to: r.to, color: 'red' });
      }
    }
  } else {
    for (const p of pieces) arrows.push({ from: p.square, color: 'green' });
  }

  return { pieces, options, evals, hover, setHover, arrows };
}

interface Props {
  map: ReturnType<typeof useMoveMap>;
  fen: string;
  selected: string | null;
  onSelect: (square: string | null) => void;
  onPlay: (san: string) => void;
  engineOn: boolean;
}

/** Where each move of the selected piece leads, or the pieces to choose from. */
export function MoveMap({ map, fen, selected, onSelect, onPlay, engineOn }: Props) {
  const { pieces, options, evals, hover, setHover } = map;
  const chess = new Chess(fen);
  const turn = chess.turn();
  const piece = selected ? chess.get(selected as Square) : undefined;
  const inBook = options.filter((o) => o.lines > 0);
  const outOfBook = options.filter((o) => o.lines === 0);
  const side = turn === 'w' ? 'White' : 'Black';
  const them = turn === 'w' ? 'Black' : 'White';

  const renderOption = (o: Option) => {
    const ev = evals[o.fen];
    const engineReply = sanOf(o.fen, ev?.best);
    const notes = describe(o.move, o.fen);
    return (
      <div
        key={o.move.lan}
        className={`option ${hover === o.move.lan ? 'hovered' : ''}`}
        onMouseEnter={() => setHover(o.move.lan)}
        onMouseLeave={() => setHover(null)}
      >
        <div className="option-head">
          <button className="primary san" onClick={() => onPlay(o.move.san)} title="Play this move">
            {o.move.san}
          </button>
          <div className="option-title">
            {o.opening ? (
              <strong>
                <span className="eco">{o.opening.eco}</span>
                {o.opening.name}
              </strong>
            ) : o.lines ? (
              <strong>Leads into {o.lines} named line{o.lines === 1 ? '' : 's'}</strong>
            ) : (
              <strong className="muted">Leaves the opening book</strong>
            )}
            {notes.length > 0 && <span className="small muted">{notes.join(', ')}</span>}
          </div>
          {engineOn && (
            <span className="option-eval" title={`Engine evaluation for ${side}`}>
              {ev ? evalFor(ev, o.fen, turn) : '…'}
            </span>
          )}
        </div>
        {o.families.length > 0 && (
          <p className="small">
            <span className="muted">Openings down this road: </span>
            {o.families.slice(0, 5).map((f, i) => (
              <span key={f.family}>
                {i > 0 && ', '}
                {f.family} <span className="muted">({f.lines})</span>
              </span>
            ))}
            {o.families.length > 5 && <span className="muted"> and {o.families.length - 5} more</span>}
          </p>
        )}
        {o.replies.length > 0 && (
          <div className="replies">
            <span className="muted small">{them} usually answers:</span>
            {o.replies.slice(0, 4).map((r) => (
              <span key={r.san} className="reply" title={`${r.lines} named line${r.lines === 1 ? '' : 's'}`}>
                <strong>{r.san}</strong> {r.opening ? r.opening.name : ''}
              </span>
            ))}
          </div>
        )}
        {engineOn && engineReply && (
          <p className="small muted">
            Engine's reply for {them}: <strong className="text">{engineReply}</strong>
            {ev && ev.pv.length > 1 && ` (line: ${sansOf(o.fen, ev.pv.slice(0, 4)).join(' ')})`}
          </p>
        )}
      </div>
    );
  };

  return (
    <>
      {!selected && (
        <>
          <p className="small muted">
            Click one of {side}'s pieces, here or on the board, to see where each of its moves leads.
          </p>
          {pieces.length === 0 ? (
            <p className="muted">
              No named opening continues from here, but the engine can still rate any piece's moves.
            </p>
          ) : (
            <div className="piece-picker">
              {pieces.map((p) => (
                <button key={p.square} onClick={() => onSelect(p.square)}>
                  <span className="glyph">{GLYPHS[turn][p.piece]}</span>
                  <span>
                    <strong>
                      {PIECE_NAMES[p.piece]} on {p.square}
                    </strong>
                    <span className="small muted">{p.moves.join(', ')}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {selected && piece && (
        <>
          <h3>
            {GLYPHS[piece.color][piece.type]} {colorOf(piece.color) === 'white' ? 'White' : 'Black'}{' '}
            {PIECE_NAMES[piece.type]} on {selected}{' '}
            <button className="link" onClick={() => onSelect(null)}>
              clear
            </button>
          </h3>
          {piece.color !== turn && <p className="muted">It is {side}'s turn. Pick one of {side}'s pieces.</p>}
          {piece.color === turn && options.length === 0 && <p className="muted">This piece has no legal moves.</p>}
          {inBook.length > 0 && <div className="options">{inBook.map(renderOption)}</div>}
          {outOfBook.length > 0 && (
            <>
              <h3 className="muted">Moves that leave the book</h3>
              <div className="options">{outOfBook.map(renderOption)}</div>
            </>
          )}
          <p className="small muted">
            Green arrows are book moves. Hover a move to see it in blue and {them}'s most likely answer in red.
          </p>
        </>
      )}
    </>
  );
}
