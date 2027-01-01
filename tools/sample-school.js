/*
 * File: sample-school.js
 * Purpose: An invented high school of any size, for the demo and tests.
 * Author: Colile
 */
import { seeded } from '../src/solver/random.js';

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
