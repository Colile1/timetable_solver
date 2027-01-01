/*
 * File: timetable.test.js
 * Purpose: Check the checker with planted mistakes, the solver with invented schools, and the explanations.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { explain } from '../src/explain/conflict.js';
import { prove } from '../src/explain/exact.js';
import { problems } from '../src/model/checker.js';
import { prepare } from '../src/model/school.js';
import { build } from '../src/solver/build.js';
import { seeded } from '../src/solver/random.js';
import { makeTimetable } from '../src/timetable.js';
import { sampleSchool } from '../tools/sample-school.js';

/** Purpose: a tiny school of 2 days with 3 periods. Input: changes. */
const tiny = (changes = {}) => ({
  days: 2, periods: 3, classes: ['A', 'B'], teachers: [{ id: 'Naidoo' }, { id: 'Botha' }], rooms: { laboratory: 1 },
  lessons: [{ id: 'A-Sci', class: 'A', teacher: 'Naidoo', subject: 'Science', count: 3, doubles: 1, room: 'laboratory' }, { id: 'B-Sci', class: 'B', teacher: 'Botha', subject: 'Science', count: 2, room: 'laboratory' }],
  ...changes,
});

test('the checker catches every kind of planted mistake', () => {
  const school = tiny();
  const good = [{ lesson: 'A-Sci', start: 0, length: 2, room: 1 }, { lesson: 'A-Sci', start: 3, length: 1, room: 1 }, { lesson: 'B-Sci', start: 2, length: 1, room: 1 }, { lesson: 'B-Sci', start: 4, length: 1, room: 1 }];
  assert.deepEqual(problems(school, good), []);
  const change = (i, c) => problems(school, good.map((x, k) => (k === i ? { ...x, ...c } : x))).join(' ');
  assert.match(change(2, { start: 1 }), /laboratory 1 has two lessons at Monday period 2/);
  assert.match(change(1, { start: 0 }), /Class A has two lessons.*Teacher Naidoo has two lessons/);
  assert.match(change(0, { start: 2 }), /past the end of a day/);
  assert.match(change(0, { length: 1 }), /2 of its 3 periods.*0 of its 1 double/);
  assert.match(change(3, { room: 2 }), /has no laboratory/);
  assert.match(change(3, { lesson: 'X' }), /not one of the school's lessons/);
  assert.match(problems(tiny({ teachers: [{ id: 'Naidoo', off: [0] }, { id: 'Botha' }] }), good).join(' '), /not available at Monday period 1/);
});

test('20 invented schools are solved with no firm rule broken, and improving helps', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const school = sampleSchool(5 + seed, seed);
    const { timetable, before, cost } = makeTimetable(school, { seed, steps: 4000 });
    assert.ok(timetable, `seed ${seed}`);
    assert.deepEqual(problems(school, timetable), [], `seed ${seed}`);
    assert.ok(cost <= before);
  }
});

test('the same seed gives the same timetable', () => {
  const run = () => JSON.stringify(makeTimetable(sampleSchool(8, 3), { seed: 5, steps: 2000 }));
  assert.equal(run(), run());
});

test('too many periods are explained by counting', () => {
  const school = tiny({ teachers: [{ id: 'Naidoo', off: [0, 1, 2, 3] }, { id: 'Botha' }] });
  assert.match(makeTimetable(school).reasons.join(' '), /Naidoo has 3 periods to teach but is only available for 2/);
});

/** Two teachers can each only teach on Monday, their classes share one laboratory, and unrelated lessons add noise. */
const clash = () => tiny({
  teachers: [{ id: 'Naidoo', off: [3, 4, 5] }, { id: 'Botha', off: [3, 4, 5] }, { id: 'Khumalo' }],
  lessons: [{ id: 'A-Sci', class: 'A', teacher: 'Naidoo', subject: 'Science', count: 2, room: 'laboratory' }, { id: 'B-Sci', class: 'B', teacher: 'Botha', subject: 'Science', count: 2, room: 'laboratory' },
    { id: 'A-Eng', class: 'A', teacher: 'Khumalo', subject: 'English', count: 1 }],
});

test('a hidden conflict is narrowed to the rules that cause it', () => {
  const { timetable, reasons, certain } = makeTimetable(clash());
  assert.equal(timetable, null);
  assert.equal(certain, true);
  assert.equal(reasons.length, 6);
  assert.match(reasons.join('\n'), /class A with teacher Naidoo[^]*class B with teacher Botha[^]*Naidoo is not available[^]*Botha is not available[^]*laboratory/);
  assert.doesNotMatch(reasons.join('\n'), /English/);
});

test('dropping any one named rule makes the school possible', () => {
  const school = clash();
  assert.equal(explain(school).rules.length, 5);
  assert.equal(prove(prepare({ ...school, rooms: { laboratory: 2 } })), 'possible');
  assert.equal(prove(prepare({ ...school, teachers: [{ id: 'Naidoo' }, ...school.teachers.slice(1)] })), 'possible');
  assert.equal(prove(prepare({ ...school, lessons: school.lessons.slice(1) })), 'possible');
});

test('the fast solver and the complete search agree on 300 tiny random schools', () => {
  const random = seeded(9);
  const count = { possible: 0, impossible: 0 };
  for (let i = 0; i < 300; i++) {
    const off = () => [0, 1, 2, 3, 4, 5].filter(() => random.next() < 0.35);
    const lesson = (n) => ({ id: `L${n}`, class: random.pick(['A', 'B']), teacher: random.pick(['Naidoo', 'Botha']), subject: `S${n}`, count: 1 + random.below(3), doubles: 0, room: random.pick([null, 'laboratory']) });
    const school = prepare(tiny({ teachers: [{ id: 'Naidoo', off: off() }, { id: 'Botha', off: off() }], lessons: [lesson(1), lesson(2), lesson(3)].map((l) => ({ ...l, doubles: l.count > 1 && random.next() < 0.4 ? 1 : 0 })) }));
    const truth = prove(school);
    count[truth]++;
    assert.equal(!!build(school, seeded(i), 3000), truth === 'possible', JSON.stringify(school.lessons));
  }
  assert.ok(count.possible > 50 && count.impossible > 50, JSON.stringify(count));
});

test('mistakes in the description are explained', () => {
  assert.throws(() => prepare(tiny({ rooms: {} })), /needs a laboratory, but the school has none/);
  assert.throws(() => prepare(tiny({ classes: ['A'] })), /class that is not listed: B/);
});
