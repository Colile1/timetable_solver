/*
 * File: tables.test.js
 * Purpose: Reading and writing tables, and the timetable as people read it.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readLessons, writeLessons } from '../src/io/lessons-table.js';
import { parseTable, toCsv } from '../src/io/table-text.js';
import { dayShape, quality } from '../src/report/quality.js';
import { longList, namesOf, weekOf } from '../src/report/week-view.js';
import { lab, tiny } from './help/schools.js';

test('commas, semicolons, tabs, quotes and a byte order mark are read', () => {
  assert.deepEqual(parseTable('\uFEFFa,b\r\n"x, ""y""",2\r\n\r\n'), [['a', 'b'], ['x, "y"', '2']]);
  assert.deepEqual(parseTable('a;b\n1;2'), [['a', 'b'], ['1', '2']]);
  assert.deepEqual(parseTable('a\tb\n1\t'), [['a', 'b'], ['1', '']]);
});

test('cells that a spreadsheet would run are made harmless', () => {
  assert.match(toCsv([['=HYPERLINK("x")', '+1+1', -3]]), /"'=HYPERLINK\(""x""\)",'\+1\+1,-3/);
});

test('lessons survive being written and read again', () => {
  const lessons = [{ class: ['10A', '10B'], subject: 'Line 1', teacher: ['Zulu', 'Meyer'], count: 4, doubles: 1, room: 'laboratory' }, { class: '8A', subject: 'English', teacher: 'Botha', count: 5, doubles: 0, room: null }];
  assert.deepEqual(readLessons(writeLessons(lessons)), { lessons, mistakes: [] });
});

test('other headings are understood and wrong rows are named', () => {
  const { lessons, mistakes } = readLessons('Educator;Grade;Subject;Periods per week\nBotha;8A;English;5\nBotha;8B;English;five\n;8C;English;5');
  assert.equal(lessons.length, 1);
  assert.deepEqual(mistakes, ['Row 3: check periods (a whole number, 1 or more).', 'Row 4: check teacher.']);
  assert.match(readLessons('hello').mistakes[0], /Not found: Class, Subject, Teacher, Periods/);
  assert.match(readLessons('').mistakes[0], /Not found/);
});

const timetable = [{ lesson: 'A-Sci', start: 0, length: 2, rooms: lab() }, { lesson: 'A-Sci', start: 3, length: 1, rooms: lab() }, { lesson: 'B-Sci', start: 2, length: 1, rooms: lab() }, { lesson: 'B-Sci', start: 4, length: 1, rooms: lab() }];

test('a week shows lessons, absences and closed periods', () => {
  const school = tiny({ dayPeriods: [3, 2], teachers: [{ id: 'Naidoo', off: [4] }, { id: 'Botha' }] });
  const states = weekOf(school, timetable, 'teacher', 'Naidoo').map((row) => row.map((c) => c.state));
  assert.deepEqual(states, [['busy', 'busy'], ['busy', 'away'], ['free', 'closed']]);
  assert.equal(weekOf(school, timetable, 'room', 'laboratory').flat().filter((c) => c.state === 'busy').length, 5);
  assert.deepEqual(namesOf(tiny({ rooms: { laboratory: 2 } })).room, ['laboratory 1', 'laboratory 2']);
  assert.deepEqual(longList(school, timetable)[1], ['Monday', 1, 'A', 'Science', 'Naidoo', 'laboratory']);
});

test('gaps, runs, repeated subjects and late subjects are counted', () => {
  assert.deepEqual(dayShape([false, true, false, false, true, true]), { gaps: 2, longest: 2, tiring: 0 });
  assert.deepEqual(dayShape([false, false]), { gaps: 0, longest: 0, tiring: 0 });
  assert.deepEqual(dayShape(Array(8).fill(true)), { gaps: 0, longest: 8, tiring: 3 });
  const school = tiny({ rooms: { laboratory: 2 }, early: ['Science'] });
  const result = quality(school, [{ lesson: 'B-Sci', start: 0, length: 1, rooms: lab() }, { lesson: 'B-Sci', start: 2, length: 1, rooms: lab() }]);
  assert.deepEqual([result.gaps, result.repeats, result.late], [1, 1, 1]);
});
