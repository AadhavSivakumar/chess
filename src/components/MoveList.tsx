interface Props {
  moves: string[];
  /** Number of moves currently shown on the board. */
  cursor?: number;
  onSelect?: (cursor: number) => void;
  /** Ply offset when the list does not begin at move one. */
  startPly?: number;
  /** Annotation shown after a move, keyed by index into `moves`. */
  marks?: Record<number, { text: string; tone: string; title?: string }>;
}

export function MoveList({ moves, cursor, onSelect, startPly = 0, marks }: Props) {
  if (!moves.length) return <p className="muted">No moves yet.</p>;
  return (
    <div className="move-list">
      {moves.map((san, i) => {
        const ply = startPly + i;
        const number = ply % 2 === 0 ? `${ply / 2 + 1}.` : i === 0 ? `${(ply - 1) / 2 + 1}…` : null;
        return (
          <span key={i} className="move-item">
            {number && <span className="move-number">{number}</span>}
            <button
              className={`move ${cursor === i + 1 ? 'current' : ''}`}
              disabled={!onSelect}
              onClick={() => onSelect?.(i + 1)}
            >
              {san}
              {marks?.[i] && (
                <sup className={`mark ${marks[i].tone}`} title={marks[i].title}>
                  {marks[i].text}
                </sup>
              )}
            </button>
          </span>
        );
      })}
    </div>
  );
}
