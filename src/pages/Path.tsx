import { useEffect, useState } from 'react';
import { courses } from '../data/courses';
import { findDrill } from '../data/drills';
import { findGauntlet } from '../data/gauntlets';
import { PATH, SOURCES, allLessons, type Lesson, type Task } from '../data/path';
import { loadPuzzles } from '../lib/puzzles';
import { update, useStore, type AppState } from '../lib/store';

interface TaskState {
  label: string;
  href?: string;
  done: number;
  total: number;
}

/** Puzzle id -> themes, once the puzzle set has loaded. */
function usePuzzleThemes(): Map<string, string[]> | null {
  const [themes, setThemes] = useState<Map<string, string[]> | null>(null);
  useEffect(() => {
    let live = true;
    loadPuzzles().then((list) => live && setThemes(new Map(list.map((p) => [p.id, p.themes]))));
    return () => {
      live = false;
    };
  }, []);
  return themes;
}

function taskState(task: Task, s: AppState, themes: Map<string, string[]> | null): TaskState {
  switch (task.kind) {
    case 'puzzles': {
      const solved = themes
        ? Object.entries(s.puzzles).filter(([id, ok]) => ok && (!task.theme || themes.get(id)?.includes(task.theme))).length
        : 0;
      return {
        label: `Solve ${task.count} puzzles: ${task.label}`,
        href: `#/puzzles${task.theme ? `?theme=${task.theme}` : ''}`,
        done: Math.min(solved, task.count),
        total: task.count,
      };
    }
    case 'drill': {
      const d = findDrill(task.id);
      return { label: `Drill: ${d?.title ?? task.id}`, href: `#/drills/${task.id}`, done: s.drills[task.id] !== undefined ? 1 : 0, total: 1 };
    }
    case 'course': {
      const c = courses.find((x) => x.id === task.id);
      const total = Math.min(task.count ?? c?.lines.length ?? 1, c?.lines.length ?? 1);
      const learned = c ? c.lines.filter((l) => s.cards[l.id]).length : 0;
      return {
        label: task.count ? `Learn ${total} lines of ${c?.name}` : `Learn every line of ${c?.name}`,
        href: `#/learn/${task.id}`,
        done: Math.min(learned, total),
        total,
      };
    }
    case 'gauntlet': {
      const g = findGauntlet(task.id);
      return {
        label: `Gauntlet: ${g?.name ?? task.id}`,
        href: `#/gauntlets/${task.id}`,
        done: s.gauntlets[task.id]?.completedLosing !== undefined ? 1 : 0,
        total: 1,
      };
    }
    case 'check':
      return { label: task.label, href: task.href, done: s.checks[task.id] ? 1 : 0, total: 1 };
  }
}

const lessonDone = (lesson: Lesson, s: AppState, themes: Map<string, string[]> | null) =>
  lesson.tasks.every((t) => {
    const st = taskState(t, s, themes);
    return st.done >= st.total;
  });

/** The first lesson not yet finished, for the "continue" links. */
export function useNextLesson(): { lesson: Lesson; index: number; done: number } | null {
  const s = useStore();
  const themes = usePuzzleThemes();
  if (!themes) return null;
  const done = allLessons.filter((l) => lessonDone(l, s, themes)).length;
  const index = allLessons.findIndex((l) => !lessonDone(l, s, themes));
  return index < 0 ? null : { lesson: allLessons[index], index, done };
}

export function Path() {
  const s = useStore();
  const themes = usePuzzleThemes();
  const doneIds = new Set(allLessons.filter((l) => lessonDone(l, s, themes)).map((l) => l.id));
  const next = allLessons.find((l) => !doneIds.has(l.id));
  const pct = Math.round((100 * doneIds.size) / allLessons.length);
  let n = 0;

  useEffect(() => {
    // Land on the lesson in progress the first time the page opens.
    if (!themes || !next || window.scrollY > 0) return;
    document.getElementById(`lesson-${next.id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themes]);

  return (
    <div className="page path-page">
      <h1>Learning path</h1>
      <p className="muted">
        A step-by-step route from the rules to your first repertoire. The order follows what classic books and coaches
        agree on: safety and the basic mates first, then opening principles and tactics, endgames, and only then
        memorised openings. Each lesson has a short explanation and a few tasks in the app; they tick themselves off
        as you complete them.
      </p>

      <div className="path-progress">
        <div className="meter" aria-label={`${pct}% complete`}>
          <span style={{ width: `${pct}%` }} />
        </div>
        <span className="small muted">
          {doneIds.size} of {allLessons.length} lessons complete
        </span>
        {next && themes && (
          <a className="button primary" href={`#lesson-${next.id}`} onClick={(e) => {
            e.preventDefault();
            document.getElementById(`lesson-${next.id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
          }}>
            Continue: {next.title}
          </a>
        )}
      </div>

      <ol className="units">
        {PATH.map((unit, ui) => {
          const unitDone = unit.lessons.every((l) => doneIds.has(l.id));
          return (
            <li key={unit.id} className={`unit ${unitDone ? 'done' : ''}`}>
              <div className="unit-head">
                <span className="unit-num">{unitDone ? '✓' : ui + 1}</span>
                <div>
                  <h2>{unit.title}</h2>
                  <p className="muted small">{unit.goal}</p>
                </div>
              </div>
              {unit.lessons.map((lesson) => {
                n++;
                const done = doneIds.has(lesson.id);
                const current = next?.id === lesson.id;
                return (
                  <details
                    key={lesson.id}
                    id={`lesson-${lesson.id}`}
                    className={`lesson ${done ? 'done' : ''} ${current ? 'current' : ''}`}
                    open={current || undefined}
                  >
                    <summary>
                      <span className="lesson-num">{done ? '✓' : n}</span>
                      <span className="lesson-title">{lesson.title}</span>
                      {current && <span className="badge due">Next</span>}
                    </summary>
                    <div className="lesson-body">
                      {lesson.text.map((t) => (
                        <p key={t}>{t}</p>
                      ))}
                      <div className="keys">
                        <strong>Remember</strong>
                        <ul>
                          {lesson.keys.map((k) => (
                            <li key={k}>{k}</li>
                          ))}
                        </ul>
                      </div>
                      <ul className="tasks">
                        {lesson.tasks.map((task, i) => {
                          const st = taskState(task, s, themes);
                          const complete = st.done >= st.total;
                          return (
                            <li key={i} className={complete ? 'complete' : ''}>
                              {task.kind === 'check' ? (
                                <input
                                  type="checkbox"
                                  checked={complete}
                                  aria-label="Mark as done"
                                  onChange={(e) =>
                                    update((x) => ({ ...x, checks: { ...x.checks, [task.id]: e.target.checked } }))
                                  }
                                />
                              ) : (
                                <span className="tick">{complete ? '✓' : ''}</span>
                              )}
                              <span className="task-label">
                                {st.label}
                                {st.total > 1 && (
                                  <span className="small muted">
                                    {' '}
                                    ({st.done}/{st.total})
                                  </span>
                                )}
                              </span>
                              {st.href && (
                                <a className="button" href={st.href}>
                                  {complete ? 'Again' : 'Go'}
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      <p className="small muted">
                        From:{' '}
                        {lesson.sources
                          .map((id) => SOURCES.find((x) => x.id === id)?.title)
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </details>
                );
              })}
            </li>
          );
        })}
      </ol>

      <h2>Where this path comes from</h2>
      <p className="muted">
        These are worth reading alongside the app. The books are the classic recommendations for players starting
        out; the online guides are free.
      </p>
      <div className="sources">
        {SOURCES.map((src) => (
          <div key={src.id} className="source">
            <strong>{src.url ? <a href={src.url} target="_blank" rel="noreferrer">{src.title}</a> : src.title}</strong>
            <span className="small muted">{src.author}</span>
            <p className="small">{src.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
