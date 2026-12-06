import { useState } from 'react';
import { Trainer } from '../components/Trainer';
import { allLines, courses, findLine, type Course } from '../data/courses';
import { describeDue, isDue } from '../lib/srs';
import { useStore } from '../lib/store';
import { navigate } from '../lib/router';

const REFERENCES: [string, string][] = [
  ['Encyclopaedia of Chess Openings', '(Chess Informant, five volumes A to E). The source of the ECO codes.'],
  ['Fundamental Chess Openings', 'by Paul van der Sterren (Gambit, 2009). One volume that explains the ideas; the best fit for a beginner.'],
  ['Modern Chess Openings, 15th edition', 'by Nick de Firmian (2008). The classic one-volume reference, known as MCO.'],
  ["Nunn's Chess Openings", 'by John Nunn, Graham Burgess, John Emms and Joe Gallagher (1999). Dense tables of lines, known as NCO.'],
  ['The Oxford Companion to Chess', 'by David Hooper and Kenneth Whyld (2nd edition, 1992). Has an index of named openings and variations.'],
];

export function dueLines(cards: ReturnType<typeof useStore>['cards']) {
  return allLines.filter((l) => isDue(cards[l.id])).sort((a, b) => cards[a.id].due - cards[b.id].due);
}

function CourseCard({ course }: { course: Course }) {
  const { cards } = useStore();
  const learned = course.lines.filter((l) => cards[l.id]).length;
  const due = course.lines.filter((l) => isDue(cards[l.id])).length;
  return (
    <a className="card" href={`#/learn/${course.id}`}>
      <div className="card-head">
        <h3>{course.name}</h3>
        <span className={`badge side-${course.side}`}>
          {course.side === 'both' ? 'Both sides' : `As ${course.side}`}
        </span>
      </div>
      <p>{course.blurb}</p>
      <div className="card-foot">
        <span>
          {learned}/{course.lines.length} lines learned
        </span>
        {due > 0 && <span className="badge due">{due} due</span>}
      </div>
      <div className="progress">
        <div style={{ width: `${(learned / course.lines.length) * 100}%` }} />
      </div>
    </a>
  );
}

function CourseView({ course }: { course: Course }) {
  const { cards } = useStore();
  return (
    <div className="page narrow">
      <a href="#/learn" className="back">
        ← All openings
      </a>
      <h1>{course.name}</h1>
      <p>{course.blurb}</p>
      <div className="box">
        <h3>Key ideas</h3>
        <ul>
          {course.ideas.map((idea) => (
            <li key={idea}>{idea}</li>
          ))}
        </ul>
      </div>
      <h3>Lines</h3>
      <div className="line-list">
        {course.lines.map((line) => {
          const card = cards[line.id];
          return (
            <a key={line.id} className="line-row" href={`#/learn/${course.id}/${line.id}`}>
              <div>
                <strong>{line.name}</strong>
                <span className="badge eco-code">{line.eco}</span>
                {course.side === 'both' && <span className={`badge side-${line.side}`}>As {line.side}</span>}
                {line.aka && <p className="muted small">Also known as: {line.aka}</p>}
                <p className="muted">{line.summary}</p>
              </div>
              <span className={`badge ${isDue(card) ? 'due' : card ? 'ok' : ''}`}>{describeDue(card)}</span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

function ReviewSession() {
  const { cards } = useStore();
  // Freeze the queue when the session starts so finishing a card does not reshuffle it.
  const [queue] = useState(() => dueLines(cards).map((l) => l.id));
  const [index, setIndex] = useState(0);
  const entry = queue[index] ? findLine(queue[index]) : undefined;

  if (!entry) {
    return (
      <div className="page narrow">
        <h1>{queue.length ? 'Review complete' : 'Nothing to review'}</h1>
        <p>
          {queue.length
            ? `You reviewed ${queue.length} line${queue.length === 1 ? '' : 's'}. Lines you missed will be due again in a few minutes.`
            : 'No lines are due right now. Learn a new line, or come back later.'}
        </p>
        <a className="button primary" href="#/learn">
          Browse openings
        </a>
      </div>
    );
  }
  const last = index === queue.length - 1;
  return (
    <div className="page">
      <p className="muted">
        Review {index + 1} of {queue.length} · {entry.course.name}
      </p>
      <Trainer
        key={`${entry.line.id}:${index}`}
        line={entry.line}
        drillFirst
        nextLabel={last ? 'Finish review' : 'Next review'}
        onNext={() => setIndex(index + 1)}
      />
    </div>
  );
}

export function Learn({ path }: { path: string[] }) {
  const { cards } = useStore();
  const [, courseId, lineId] = path;

  if (path[0] === 'review') return <ReviewSession />;

  const course = courses.find((c) => c.id === courseId);
  if (course && lineId) {
    const i = course.lines.findIndex((l) => l.id === lineId);
    const line = course.lines[i];
    if (line) {
      const nextLine = course.lines[i + 1];
      return (
        <div className="page">
          <a href={`#/learn/${course.id}`} className="back">
            ← {course.name}
          </a>
          <Trainer
            key={line.id}
            line={line}
            nextLabel={nextLine ? 'Next line' : 'Back to course'}
            onNext={() => navigate(nextLine ? `#/learn/${course.id}/${nextLine.id}` : `#/learn/${course.id}`)}
          />
        </div>
      );
    }
  }
  if (course) return <CourseView course={course} />;

  const due = dueLines(cards).length;
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Openings</h1>
          <p className="muted">
            Study a line move by move, then practise it from memory. Lines you get right come back less often; lines
            you miss come back sooner.
          </p>
        </div>
        {due > 0 && (
          <a className="button primary" href="#/review">
            Review {due} due line{due === 1 ? '' : 's'}
          </a>
        )}
      </div>
      <div className="grid">
        {courses.map((c) => (
          <CourseCard key={c.id} course={c} />
        ))}
      </div>

      <p className="muted">
        These courses are a starting selection. The <a href="#/catalogue">catalogue</a> lists every named opening and
        variation in the book.
      </p>

      <h3>Names and further reading</h3>
      <p className="muted">
        Each line carries its standard name and its code from the Encyclopaedia of Chess Openings (ECO), the A00 to E99
        classification used by databases and opening books. Names differ a little between authors, so common
        alternatives are listed as "also known as". These are the standard references if you want to study a line in
        depth:
      </p>
      <ul className="references">
        {REFERENCES.map(([title, detail]) => (
          <li key={title}>
            <strong>{title}</strong> {detail}
          </li>
        ))}
      </ul>
    </div>
  );
}
