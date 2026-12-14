import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import puzzles from './puzzles.json';
import { courses } from './courses';
import { drills, findDrill } from './drills';
import { findGauntlet } from './gauntlets';
import { PATH, SOURCES, allLessons } from './path';

describe('drills', () => {
  it('start from legal positions with the trainee to move', () => {
    for (const d of drills) {
      const chess = new Chess(d.fen);
      expect(chess.turn(), d.id).toBe(d.side[0]);
      expect(chess.isGameOver(), d.id).toBe(false);
    }
  });

  it('have unique ids', () => {
    expect(new Set(drills.map((d) => d.id)).size).toBe(drills.length);
  });
});

describe('learning path', () => {
  const themes = new Set((puzzles as unknown as [string, string, string, number, string][]).flatMap((p) => p[4].split(' ')));

  it('only points at things that exist', () => {
    for (const lesson of allLessons) {
      for (const t of lesson.tasks) {
        if (t.kind === 'drill') expect(findDrill(t.id), t.id).toBeDefined();
        if (t.kind === 'gauntlet') expect(findGauntlet(t.id), t.id).toBeDefined();
        if (t.kind === 'course') {
          const c = courses.find((x) => x.id === t.id);
          expect(c, t.id).toBeDefined();
          expect(t.count ?? 0, t.id).toBeLessThanOrEqual(c!.lines.length);
        }
        if (t.kind === 'puzzles' && t.theme) expect(themes.has(t.theme), t.theme).toBe(true);
      }
      for (const s of lesson.sources) expect(SOURCES.some((x) => x.id === s), s).toBe(true);
    }
  });

  it('has unique lesson and checklist ids', () => {
    const ids = allLessons.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    const checks = allLessons.flatMap((l) => l.tasks.flatMap((t) => (t.kind === 'check' ? [t.id] : [])));
    expect(new Set(checks).size).toBe(checks.length);
    expect(PATH.every((u) => u.lessons.length > 0)).toBe(true);
  });

  it('uses every drill somewhere', () => {
    const used = new Set(allLessons.flatMap((l) => l.tasks.flatMap((t) => (t.kind === 'drill' ? [t.id] : []))));
    for (const d of drills) expect(used.has(d.id), d.id).toBe(true);
  });
});
