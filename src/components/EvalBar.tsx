import { evalPercent, formatEval, type Evaluation } from '../lib/engine';
import type { Color } from '../lib/chess';

export function EvalBar({ ev, orientation }: { ev: Evaluation | null; orientation: Color }) {
  const white = evalPercent(ev);
  return (
    <div
      className={`eval-bar ${orientation === 'black' ? 'flipped' : ''}`}
      title={ev ? `Evaluation ${formatEval(ev)} at depth ${ev.depth}` : 'Analysing…'}
    >
      <div className="eval-white" style={{ height: `${white}%` }} />
      <span className={white >= 50 ? 'eval-label on-white' : 'eval-label on-black'}>{formatEval(ev)}</span>
    </div>
  );
}
