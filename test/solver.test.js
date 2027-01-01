/*
 * File: solver.test.js
 * Purpose: The public function: same seed same result, pins, small changes, shared lessons and progress.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countMoved } from '../src/edit/moves.js';
import { problems } from '../src/model/checker.js';
import { quality, scoreOf } from '../src/report/quality.js';
import { emptyProject, toSchool, withIds } from '../src/project/project.js';
import { sampleProject, sampleSchool } from '../src/project/sample-school.js';
import { makeTimetable } from '../src/timetable.js';
import { tiny } from './help/schools.js';

const sample = () => { const p = sampleProject(); return toSchool({ ...emptyProject(), ...p, lessons: withIds(p.lessons) }); };

test('the same seed gives the same timetable', () => {
  const run = () => JSON.stringify(makeTimetable(sampleSchool(8, 3), { seed: 5, steps: 2000 }));
  assert.equal(run(), run());
});

test('the sample on the site has shared lessons, a short Friday and breaks, and is solved', () => {
  const school = sample();
  const { timetable, cost } = makeTimetable(school);
  assert.equal(scoreOf(quality(school, timetable), emptyProject().weights), cost, 'the page and the solver give the same score');
  assert.deepEqual(problems(school, timetable), []);
  assert.ok(school.lessons.some((l) => Array.isArray(l.teacher)));
  assert.ok(timetable.every((e) => e.start < 4 * 8 + 6));
});

test('pinned lessons stay where they are', () => {
  const pins = [{ lesson: 'A-Sci', start: 4, length: 2 }, { lesson: 'B-Sci', start: 1, length: 1 }];
  const { timetable } = makeTimetable(tiny({ pins }));
  for (const pin of pins) assert.ok(timetable.some((e) => e.lesson === pin.lesson && e.start === pin.start && e.length === pin.length));
});

test('a pin in an impossible place is named', () => {
  const school = tiny({ teachers: [{ id: 'Naidoo' }, { id: 'Botha', off: [0] }], pins: [{ lesson: 'B-Sci', start: 0, length: 1 }] });
  assert.match(makeTimetable(school).reasons.join(' '), /B-Sci is pinned to Monday period 1, but it cannot be taught there/);
});

test('a small change to the school moves few lessons', () => {
  const school = sample();
  const first = makeTimetable(school).timetable;
  const entry = first.find((e) => e.lesson === '8A English');
  const id = school.lessons.find((l) => l.id === entry.lesson).teacher;
  const changed = { ...school, teachers: school.teachers.map((t) => (t.id === id ? { ...t, off: [...t.off, entry.start] } : t)) };
  const second = makeTimetable(changed, { from: first }).timetable;
  assert.deepEqual(problems(changed, second), []);
  const moved = countMoved(first, second);
  assert.ok(moved >= 1 && moved <= 12, `${moved} of ${first.length} moved`);
});

test('progress is reported in order', () => {
  const seen = [];
  makeTimetable(sampleSchool(6, 2), { steps: 5000, onProgress: (p) => seen.push(p) });
  assert.equal(seen[0].phase, 'placing');
  assert.ok(seen.filter((p) => p.phase === 'improving').every((p, i, all) => i === 0 || (p.done > all[i - 1].done && p.cost <= all[i - 1].cost)));
});
