/*
 * File: sample-school.js
 * Purpose: An invented high school of any size, for the demo, the site and the tests.
 * Author: Colile
 */
import { seeded } from '../solver/random.js';

const SUBJECTS = [['Mathematics', 5, 1], ['English', 5, 1], ['isiZulu', 4, 0], ['Physical Sciences', 4, 1, 'laboratory'], ['Life Sciences', 4, 1, 'laboratory'],
  ['Geography', 4, 0], ['Accounting', 4, 0], ['Life Orientation', 2, 0], ['Computer Studies', 3, 0, 'computer room']];

/** Purpose: invent a school. Inputs: number of classes, seed. Output: school description. */
export function sampleSchool(count, seed = 1) {
  const random = seeded(seed);
  const classes = Array.from({ length: count }, (_, i) => `${8 + (i % 5)}${'ABCDEFGH'[Math.floor(i / 5)]}`);
  const lessons = [];
  const teachers = [];
  for (const [subject, periods, doubles, room] of SUBJECTS) {
    const each = Math.floor(28 / periods);
    classes.forEach((name, i) => {
      const id = `${subject.split(' ').map((w) => w.slice(0, 3)).join('')}-${Math.floor(i / each) + 1}`;
      if (!teachers.some((t) => t.id === id)) teachers.push({ id, off: random.next() < 0.25 ? Array.from({ length: 4 }, () => random.below(40)) : [] });
      lessons.push({ id: `${name}-${subject}`, class: name, teacher: id, subject, count: periods, doubles, room });
    });
  }
  return { days: 5, periods: 8, classes, teachers, lessons, rooms: { laboratory: Math.ceil(count / 4) + 1, 'computer room': Math.ceil(count / 10) + 1 }, early: ['Mathematics', 'Physical Sciences'] };
}

const SURNAMES = ['Naidoo', 'Botha', 'Khumalo', 'Dlamini', 'Jacobs', 'Mokoena', 'Pillay', 'Van Wyk', 'Nkosi', 'Adams', 'Mahlangu', 'Smith', 'Sithole', 'Govender', 'Molefe', 'Fourie', 'Zulu', 'Petersen', 'Baloyi', 'Meyer'];

/**
 * Purpose: an invented school as a project for the site: a shorter Friday, two breaks, and subject lines in Grade 10 where
 *          three teachers share three classes. Output: the parts of a project that differ from an empty one.
 */
export function sampleProject() {
  const school = sampleSchool(8, 4);
  const names = new Map(school.teachers.map((t, i) => [t.id, SURNAMES[i % SURNAMES.length]]));
  const rename = (name) => `${8 + Math.floor(school.classes.indexOf(name) / 4)}${'ABCD'[school.classes.indexOf(name) % 4]}`;
  const lessons = school.lessons.map(({ subject, count, doubles, room, ...l }) => ({ class: rename(l.class), subject, teacher: names.get(l.teacher), count, doubles, room: room ?? null }));
  const line = (subject, teacher, count, room) => ({ class: ['10A', '10B', '10C'], subject, teacher, count, doubles: 1, room });
  lessons.push(line('Elective line 1', ['Zulu', 'Petersen', 'Baloyi'], 4, ['laboratory', 'computer room']), line('Elective line 2', ['Zulu', 'Petersen', 'Baloyi'], 4, 'laboratory'));
  for (const c of ['10A', '10B', '10C']) lessons.push({ class: c, subject: 'Mathematics', teacher: 'Meyer', count: 5, doubles: 1, room: null }, { class: c, subject: 'English', teacher: 'Adendorff', count: 5, doubles: 0, room: null });
  return { name: 'Sample High School', dayPeriods: [8, 8, 8, 8, 6], breaks: [3, 6], early: ['Mathematics', 'Physical Sciences'], lessons, rooms: { laboratory: 3, 'computer room': 2 }, off: { Meyer: [0, 1], Zulu: [32, 33, 34, 35, 36, 37] } };
}
