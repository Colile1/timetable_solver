/*
 * File: project.test.js
 * Purpose: Saved projects, changes to the lessons and the week, and moving a lesson by hand.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moveTo, placesFor } from '../src/edit/moves.js';
import { problems } from '../src/model/checker.js';
import { readProject, writeProject } from '../src/project/file.js';
import { changeWeek, editLesson, emptyProject, replaceLessons, toSchool, withIds } from '../src/project/project.js';
import { sampleProject } from '../src/project/sample-school.js';
import { makeTimetable } from '../src/timetable.js';
import { lab, tiny } from './help/schools.js';

const project = () => { const p = sampleProject(); return { ...emptyProject(), ...p, lessons: withIds(p.lessons) }; };

test('a project survives being saved, and wrong files are refused', () => {
  const made = { ...project(), timetable: [{ lesson: '8A English', start: 0, length: 1, rooms: [] }] };
  assert.deepEqual(readProject(writeProject(made)), made);
  assert.throws(() => readProject('hello'), /not a saved timetable project/);
  assert.throws(() => readProject('[]'), /not a saved timetable project/);
  assert.throws(() => readProject('{"version":99,"lessons":[]}'), /newer version/);
  assert.throws(() => readProject('{"version":1,"lessons":[{}]}'), /damaged: "lessons"/);
  assert.throws(() => readProject('{"version":1,"lessons":[],"dayPeriods":[999]}'), /damaged: "dayPeriods"/);
});

test('lessons with the same class and subject get different names', () => {
  assert.deepEqual(withIds([{ class: '8A', subject: 'Art' }, { class: '8A', subject: 'Art' }]).map((l) => l.id), ['8A Art', '8A Art (2)']);
});

test('changing a lesson keeps its place in the timetable and its pin', () => {
  const entry = { lesson: '8A Art', start: 3, length: 1 };
  const before = { ...replaceLessons(emptyProject(), [{ class: '8A', subject: 'Art', teacher: 'Smith', count: 1, doubles: 0 }]), pins: [entry], timetable: [{ ...entry, rooms: [] }] };
  const after = editLesson(before, '8A Art', { class: '8A', subject: 'Drawing', teacher: 'Smith', count: 1, doubles: 0 });
  assert.equal(after.timetable[0].lesson, '8A Drawing');
  assert.equal(after.pins[0].lesson, '8A Drawing');
  const removed = editLesson(before, '8A Art', null);
  assert.deepEqual([removed.lessons, removed.pins, removed.timetable], [[], [], []]);
  assert.equal(editLesson(before, null, { class: '8B', subject: 'Art', teacher: 'Smith', count: 1 }).lessons.length, 2);
});

test('absences and pins keep their day and period when days change length', () => {
  const before = { ...emptyProject(), off: { Smith: [7, 8, 9] }, pins: [{ lesson: 'x', start: 17, length: 1 }], breaks: [3, 6] };
  const after = changeWeek(before, [6, 6, 6, 6, 4]);
  assert.deepEqual(after.off.Smith, [6, 7]);
  assert.equal(after.pins[0].start, 13);
  assert.deepEqual(after.breaks, [3]);
});

test('every place offered for a move is right, and every refused place is wrong', () => {
  const school = toSchool(project());
  const { timetable } = makeTimetable(school, { steps: 2000 });
  for (const index of [0, 40, 90, 150]) {
    for (const { start, reasons } of placesFor(school, timetable, index)) {
      const after = reasons.length ? timetable.map((e, i) => (i === index ? { ...e, start } : e)) : moveTo(school, timetable, index, start);
      assert.equal(problems(school, after).length > 0, reasons.length > 0, `${timetable[index].lesson} to ${start}: ${reasons}`);
    }
  }
});

test('a move to a place with a full laboratory says so', () => {
  const timetable = [{ lesson: 'A-Sci', start: 0, length: 2, rooms: lab() }, { lesson: 'A-Sci', start: 3, length: 1, rooms: lab() }, { lesson: 'B-Sci', start: 2, length: 1, rooms: lab() }, { lesson: 'B-Sci', start: 4, length: 1, rooms: lab() }];
  const places = new Map(placesFor(tiny(), timetable, 3).map((p) => [p.start, p.reasons]));
  assert.deepEqual(places.get(3), ['no laboratory is free']);
  assert.deepEqual(places.get(5), []);
});
