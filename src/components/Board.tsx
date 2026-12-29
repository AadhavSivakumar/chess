import { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import type { Api } from 'chessground/api';
import type { DrawShape } from 'chessground/draw';
import type { Key } from 'chessground/types';
import 'chessground/assets/chessground.base.css';
import 'chessground/assets/chessground.brown.css';
import 'chessground/assets/chessground.cburnett.css';
import { colorOf, isPromotion, legalDests, type Color } from '../lib/chess';

export interface Arrow {
  from: string;
  /** Omit to draw a circle on `from` instead of an arrow. */
  to?: string;
  color?: 'green' | 'red' | 'blue' | 'yellow' | 'paleBlue';
  /** A small badge in the corner of `from`, drawn instead of an arrow or circle. */
  label?: { text: string; fill: string };
}

interface Props {
  fen: string;
  orientation?: Color;
  /** Which side the user may move. Omit for a read-only board. */
  movable?: Color | 'both' | null;
  /** Return false to reject the move; the piece snaps back. */
  onMove?: (from: string, to: string, promotion?: string) => boolean;
  lastMove?: [string, string] | null;
  arrows?: Arrow[];
  /** Called when the user selects a piece, or with null when the selection is cleared. */
  onSelect?: (square: string | null) => void;
  /** Square to select from outside the board. */
  selected?: string | null;
}

const PROMOTION_PIECES = [
  ['q', '♛'],
  ['r', '♜'],
  ['b', '♝'],
  ['n', '♞'],
] as const;

export function Board(props: Props) {
  const el = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const shownFen = useRef(props.fen);
  const [promotion, setPromotion] = useState<{ from: string; to: string } | null>(null);

  const sync = () => {
    const p = latest.current;
    if (!api.current) return;
    const chess = new Chess(p.fen);
    const turn = colorOf(chess.turn());
    const canMove = !!p.movable && !chess.isGameOver() && (p.movable === 'both' || p.movable === turn);
    // The selected piece may be gone after a move is taken back.
    if (p.fen !== shownFen.current && p.selected === undefined) api.current.selectSquare(null);
    shownFen.current = p.fen;
    api.current.set({
      fen: p.fen,
      orientation: p.orientation ?? 'white',
      turnColor: turn,
      check: chess.inCheck(),
      lastMove: p.lastMove ? (p.lastMove as Key[]) : undefined,
      movable: {
        color: canMove ? turn : undefined,
        dests: canMove ? (legalDests(chess) as Map<Key, Key[]>) : new Map(),
      },
    });
    syncOverlay();
  };

  /** Arrows and selection, which can change without touching the pieces or a promotion in progress. */
  const syncOverlay = () => {
    const p = latest.current;
    if (!api.current) return;
    const shapes: DrawShape[] = (p.arrows ?? []).map((a) => ({
      orig: a.from as Key,
      dest: a.to as Key | undefined,
      brush: a.label ? undefined : (a.color ?? 'green'),
      label: a.label && { ...a.label },
    }));
    api.current.setAutoShapes(shapes);
    if (p.selected !== undefined && (api.current.state.selected ?? null) !== p.selected) {
      // Clear first so selecting a square is never read as a move to it.
      api.current.selectSquare(null);
      if (p.selected) api.current.selectSquare(p.selected as Key);
    }
  };

  const submit = (from: string, to: string, promo?: string) => {
    const accepted = latest.current.onMove?.(from, to, promo) ?? false;
    if (!accepted) sync();
  };

  useEffect(() => {
    api.current = Chessground(el.current!, {
      movable: {
        free: false,
        showDests: true,
        events: {
          after: (from, to) => {
            if (isPromotion(latest.current.fen, from, to)) setPromotion({ from, to });
            else submit(from, to);
          },
        },
      },
      premovable: { enabled: false },
      events: {
        // Chessground calls this before it updates the selection, and asynchronously.
        select: () => latest.current.onSelect?.(api.current?.state.selected ?? null),
      },
      animation: { duration: 180 },
      highlight: { lastMove: true, check: true },
    });
    sync();
    // Chessground reports a piece being picked up but not being put back down.
    const report = () => setTimeout(() => latest.current.onSelect?.(api.current?.state.selected ?? null));
    document.addEventListener('mouseup', report);
    document.addEventListener('touchend', report);
    return () => {
      document.removeEventListener('mouseup', report);
      document.removeEventListener('touchend', report);
      api.current?.destroy();
      api.current = null;
    };
    // The board is created once; later prop changes go through sync().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const arrowKey = JSON.stringify(props.arrows ?? []);
  const lastKey = props.lastMove?.join('') ?? '';
  useEffect(() => {
    setPromotion(null);
    sync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.fen, props.orientation, props.movable, lastKey]);

  useEffect(() => {
    syncOverlay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrowKey, props.selected]);

  return (
    <div className="board-frame">
      <div ref={el} className="board" />
      {promotion && (
        <div
          className="promotion"
          onClick={() => {
            setPromotion(null);
            sync();
          }}
        >
          <div className="promotion-choices" onClick={(e) => e.stopPropagation()}>
            <span>Promote to</span>
            {PROMOTION_PIECES.map(([piece, glyph]) => (
              <button
                key={piece}
                aria-label={`Promote to ${piece}`}
                onClick={() => {
                  const { from, to } = promotion;
                  setPromotion(null);
                  submit(from, to, piece);
                }}
              >
                {glyph}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
