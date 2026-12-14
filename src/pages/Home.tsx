import { useRef, useState } from 'react';
import { allLines, courses } from '../data/courses';
import { exportData, importData, streak, useStore } from '../lib/store';
import { allLessons } from '../data/path';
import { dueLines } from './Learn';
import { useNextLesson } from './Path';

const PRINCIPLES: [string, string][] = [
  ['Control the centre', 'Start with a centre pawn (e4 or d4). Pieces in the centre reach both sides of the board.'],
  ['Develop knights and bishops first', 'Get a new piece out with every move. Knights usually belong on f3/c3 (f6/c6).'],
  ['Castle early', 'Tuck the king away within the first ten moves and connect your rooks.'],
  ['Do not move the same piece twice', 'Unless it wins something or avoids a loss, bring out a new piece instead.'],
  ['Keep the queen at home for now', 'An early queen gets chased around while your opponent develops for free.'],
  ['Before every move, check for threats', 'Ask: what does their last move attack? What is undefended? Any checks or captures?'],
];

export function Home() {
  const { cards, puzzleRating, activity, puzzles } = useStore();
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');

  const due = dueLines(cards);
  const learned = allLines.filter((l) => cards[l.id]).length;
  const nextNew = courses.flatMap((c) => c.lines.map((l) => ({ c, l }))).find(({ l }) => !cards[l.id]);
  const solved = Object.values(puzzles).filter(Boolean).length;
  const nextLesson = useNextLesson();

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chess-trainer-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    try {
      importData(await file.text());
      setMessage('Progress restored.');
    } catch (e) {
      setMessage(`Could not restore: ${e instanceof Error ? e.message : 'invalid file'}`);
    }
  };

  return (
    <div className="page">
      <h1>Chess Trainer</h1>
      <div className="stats big">
        <div>
          <strong>{due.length}</strong>
          <span>Lines due for review</span>
        </div>
        <div>
          <strong>
            {learned}/{allLines.length}
          </strong>
          <span>Opening lines learned</span>
        </div>
        <div>
          <strong>{puzzleRating}</strong>
          <span>Puzzle rating ({solved} solved)</span>
        </div>
        <div>
          <strong>{streak(activity)}</strong>
          <span>Day streak</span>
        </div>
      </div>

      <h3>Today</h3>
      <div className="grid">
        <a className="card accent" href="#/path">
          <h3>{nextLesson ? `Learning path · lesson ${nextLesson.index + 1} of ${allLessons.length}` : 'Learning path'}</h3>
          <p>
            {nextLesson
              ? `Next: ${nextLesson.lesson.title}. ${nextLesson.done} lesson${nextLesson.done === 1 ? '' : 's'} done.`
              : 'A step-by-step route from checkmates and tactics to endgames and your first repertoire.'}
          </p>
        </a>
        {due.length > 0 && (
          <a className="card accent" href="#/review">
            <h3>Review {due.length} opening line{due.length === 1 ? '' : 's'}</h3>
            <p>Replay the lines that are due from memory to lock them in.</p>
          </a>
        )}
        {nextNew && (
          <a className="card" href={`#/learn/${nextNew.c.id}/${nextNew.l.id}`}>
            <h3>Learn a new line</h3>
            <p>
              {nextNew.c.name}: {nextNew.l.name}
            </p>
          </a>
        )}
        <a className="card" href="#/puzzles">
          <h3>Solve puzzles</h3>
          <p>Tactics matched to your rating: forks, pins, mates and more.</p>
        </a>
        <a className="card" href="#/gauntlets">
          <h3>Run a gauntlet</h3>
          <p>Face Scholar's Mate, the Fried Liver, tricky gambits and popular openings. Find the right defense with three lives.</p>
        </a>
        <a className="card" href="#/drills">
          <h3>Endgame drills</h3>
          <p>Mate with queen or rook, win king-and-pawn endings, and hold the Philidor against the full-strength engine.</p>
        </a>
        <a className="card" href="#/coach">
          <h3>Play with a coach</h3>
          <p>Every move gets a grade, with better moves suggested and the chance to rewind and try again.</p>
        </a>
        <a className="card" href="#/map">
          <h3>Move map</h3>
          <p>Click a piece to see which opening each of its moves leads into and how the opponent answers.</p>
        </a>
        <a className="card" href="#/play">
          <h3>Play a game</h3>
          <p>Try your openings against the engine at a level that suits you.</p>
        </a>
        <a className="card" href="#/catalogue">
          <h3>Browse the catalogue</h3>
          <p>Every named opening and variation with its ECO code, grouped by family.</p>
        </a>
        <a className="card" href="#/explorer">
          <h3>Explore openings</h3>
          <p>Look up any opening by name and step through its variations.</p>
        </a>
      </div>

      <h3>Opening principles</h3>
      <div className="principles">
        {PRINCIPLES.map(([title, text], i) => (
          <div key={title} className="principle">
            <span>{i + 1}</span>
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          </div>
        ))}
      </div>

      <h3>Your data</h3>
      <p className="muted">
        Progress is saved in this browser only. Download a backup to keep it safe or move it to another device.
      </p>
      <div className="row">
        <button onClick={download}>Download backup</button>
        <button onClick={() => fileInput.current?.click()}>Restore from backup</button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => {
            restore(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {message && <span className="muted">{message}</span>}
      </div>
    </div>
  );
}
