/*
 * File: checker.test.js
 * Purpose: Check the checker with planted mistakes, and the messages about mistakes in a school.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problems } from '../src/model/checker.js';
import { prepare, SchoolError } from '../src/model/school.js';
import { lab, tiny } from './help/schools.js';

const good = [{ lesson: 'A-Sci', start: 0, length: 2, rooms: lab() }, { lesson: 'A-Sci', start: 3, length: 1, rooms: lab() }, { lesson: 'B-Sci', start: 2, length: 1, rooms: lab() }, { lesson: 'B-Sci', start: 4, length: 1, rooms: lab() }];

test('the checker catches every kind of planted mistake', () => {
  const school = tiny();
  assert.deepEqual(problems(school, good), []);
  const change = (i, c) => problems(school, good.map((x, k) => (k === i ? { ...x, ...c } : x))).join(' ');
  assert.match(change(2, { start: 1 }), /laboratory 1 has two lessons at Monday period 2/);
  assert.match(change(1, { start: 0 }), /Class A has two lessons.*Teacher Naidoo has two lessons/);
  assert.match(change(0, { start: 2 }), /past the end of a day/);
  assert.match(change(0, { length: 1 }), /2 of its 3 periods.*0 of its 1 double/);
  assert.match(change(3, { rooms: lab(2) }), /has no laboratory/);
  assert.match(change(3, { rooms: [] }), /has no laboratory/);
  assert.match(change(3, { lesson: 'X' }), /not one of the school's lessons/);
  assert.match(problems(tiny({ teachers: [{ id: 'Naidoo', off: [0] }, { id: 'Botha' }] }), good).join(' '), /not available at Monday period 1/);
});

test('the checker knows short days, breaks, pins and shared lessons', () => {
  const wrong = (changes, timetable = good) => problems(tiny(changes), timetable).join(' ');
  assert.match(wrong({ dayPeriods: [2, 3] }), /B-Sci runs past the end of a day/);
  assert.match(wrong({ breaks: [1] }), /double period with a break in the middle/);
  assert.match(wrong({ pins: [{ lesson: 'B-Sci', start: 5, length: 1 }] }), /pinned to Tuesday period 3, but is not there/);
  const shared = { lessons: [{ id: 'Line', class: ['A', 'B'], teacher: ['Naidoo', 'Botha'], subject: 'Line', count: 1 }, { id: 'B-Eng', class: 'B', teacher: 'Botha', subject: 'English', count: 1 }] };
  const both = [{ lesson: 'Line', start: 0, length: 1, rooms: [] }, { lesson: 'B-Eng', start: 0, length: 1, rooms: [] }];
  assert.match(wrong(shared, both), /Class B has two lessons.*Teacher Botha has two lessons/);
});

test('mistakes in the description are explained, all at once', () => {
  assert.throws(() => prepare(tiny({ rooms: {} })), /needs a laboratory, but the school has none/);
  assert.throws(() => prepare(tiny({ classes: ['A'] })), /class that is not listed: B/);
  assert.throws(() => prepare(tiny({ lessons: [] })), /no lessons yet/);
  assert.throws(() => prepare(tiny({ days: 0 })), /1 to 7 days/);
  assert.throws(() => prepare(tiny({ dayPeriods: [3, 4] })), /between 0 and 3 periods/);
  assert.throws(() => prepare(tiny({ classes: ['A', 'B', 'A'] })), /Class A is listed more than once/);
  const lesson = (changes) => tiny({ lessons: [{ ...tiny().lessons[0], ...changes }] });
  assert.throws(() => prepare(lesson({ count: 1.5, teacher: 'Nobody' })), (e) => e instanceof SchoolError && e.mistakes.length === 2);
  assert.throws(() => prepare(lesson({ count: 1 })), /too few for 1 double/);
  assert.throws(() => prepare(lesson({ room: ['laboratory', 'laboratory'] })), /needs 2 of laboratory at once/);
  assert.throws(() => prepare(tiny({ pins: [{ lesson: 'B-Sci', start: 0, length: 2 }] })), /more pinned double periods/);
  assert.throws(() => prepare({ ...tiny(), lessons: [tiny().lessons[0], tiny().lessons[0]] }), /Two lessons have the same name/);
});
