/*
 * File: explain.test.js
 * Purpose: Reasons why no timetable is possible.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { explain } from '../src/explain/conflict.js';
import { prove } from '../src/explain/exact.js';
import { prepare } from '../src/model/school.js';
import { sampleSchool } from '../src/project/sample-school.js';
import { makeTimetable } from '../src/timetable.js';
import { clash, tiny } from './help/schools.js';

test('too many periods are explained by counting', () => {
  const school = tiny({ teachers: [{ id: 'Naidoo', off: [0, 1, 2, 3] }, { id: 'Botha' }] });
  assert.match(makeTimetable(school).reasons.join(' '), /Naidoo has 3 periods to teach but is only available for 2/);
});

test('counting leaves out closed periods', () => {
  const school = tiny({ dayPeriods: [3, 0], teachers: [{ id: 'Naidoo', off: [0, 4] }, { id: 'Botha' }] });
  assert.match(makeTimetable(school).reasons.join(' '), /Naidoo has 3 periods to teach but is only available for 2/);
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

test('two pins that clash are both named', () => {
  const pins = [{ lesson: 'A-Sci', start: 0, length: 2 }, { lesson: 'B-Sci', start: 1, length: 1 }];
  const { reasons, certain } = makeTimetable(tiny({ pins }));
  assert.equal(certain, true);
  assert.match(reasons.join('\n'), /A-Sci is pinned to Monday period 1[^]*B-Sci is pinned to Monday period 2/);
});

test('a conflict hidden in a school of 20 classes is found from the troublesome lessons', () => {
  const school = sampleSchool(20, 1);
  school.rooms.kiln = 1;
  for (const k of [0, 1]) {
    school.teachers.push({ id: `Potter ${k}`, off: Array.from({ length: 36 }, (_, i) => i + 4) });
    school.lessons.push({ id: `Pottery ${k}`, class: school.classes[k], teacher: `Potter ${k}`, subject: 'Pottery', count: 3, room: 'kiln' });
  }
  const { reasons, certain } = makeTimetable(school);
  assert.equal(certain, true);
  assert.equal(reasons.length, 6);
});

test('the explanation stops when its time is up', () => {
  let time = 0;
  assert.equal(explain(clash(), { seconds: 1, now: () => (time += 2000) }).result, 'unknown');
});
