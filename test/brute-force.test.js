/*
 * File: brute-force.test.js
 * Purpose: Shared lessons, short days, breaks and pins against a search that knows only the independent checker.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problems } from '../src/model/checker.js';
import { seeded } from '../src/solver/random.js';
import { makeTimetable } from '../src/timetable.js';
import { lab, tiny } from './help/schools.js';

/** Purpose: try every start for every block and ask only the checker. Output: true when some timetable has no problems. */
function anyTimetable(school) {
  const blocks = school.lessons.flatMap((l) => [...Array(l.doubles).fill(2), ...Array(l.count - 2 * l.doubles).fill(1)].map((length) => ({ lesson: l.id, length, rooms: l.room ? lab() : [] })));
  const total = 6 ** blocks.length;
  for (let n = 0; n < total; n++) {
    if (!problems(school, blocks.map((b, i) => ({ ...b, start: Math.floor(n / 6 ** i) % 6 }))).length) return true;
  }
  return false;
}

/** Purpose: a random tiny school that uses the newer rules. */
function randomSchool(random) {
  const pick = (chance, value, other) => (random.next() < chance ? value : other);
  const off = () => [0, 1, 2, 3, 4, 5].filter(() => random.next() < 0.3);
  const lesson = (n) => {
    const count = 1 + random.below(2);
    return { id: `L${n}`, subject: `S${n}`, count, doubles: count === 2 ? random.below(2) : 0, class: pick(0.4, ['A', 'B'], random.pick(['A', 'B'])), teacher: pick(0.4, ['Naidoo', 'Botha'], random.pick(['Naidoo', 'Botha'])), room: pick(0.4, 'laboratory', null) };
  };
  const lessons = [lesson(1), lesson(2), lesson(3)].filter((l, i, all) => all.slice(0, i + 1).reduce((n, x) => n + x.count - x.doubles, 0) <= 4);
  const pins = random.next() < 0.4 ? [{ lesson: 'L1', start: random.below(6), length: lessons[0].doubles ? 2 : 1 }] : [];
  return tiny({ dayPeriods: random.pick([[3, 3], [3, 2], [2, 3]]), breaks: random.pick([[], [1], [2]]), teachers: [{ id: 'Naidoo', off: off() }, { id: 'Botha', off: off() }], lessons, pins });
}

test('the answer matches every possible placement for 150 tiny schools with the newer rules', () => {
  const random = seeded(21);
  const count = { true: 0, false: 0 };
  for (let i = 0; i < 150; i++) {
    const school = randomSchool(random);
    const truth = anyTimetable(school);
    const { timetable, certain } = makeTimetable(school, { steps: 200 });
    count[truth]++;
    assert.equal(!!timetable, truth, JSON.stringify(school));
    if (timetable) assert.deepEqual(problems(school, timetable), []); else assert.equal(certain, true);
  }
  assert.ok(count.true > 30 && count.false > 30, JSON.stringify(count));
});
