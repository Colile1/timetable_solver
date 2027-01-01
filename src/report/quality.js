/*
 * File: quality.js
 * Purpose: Say in numbers how pleasant a timetable is, for the school and for each teacher.
 * Author: Colile
 */
import { weekOf } from './week-view.js';
import { dayLength } from '../model/week.js';
import { LONGEST_RUN } from '../solver/wishes.js';

/** Purpose: free periods between lessons, the longest run of lessons, and lessons beyond a comfortable run, in one day. Input: booleans. */
export function dayShape(busy) {
  const [first, last] = [busy.indexOf(true), busy.lastIndexOf(true)];
  let [gaps, run, longest, tiring] = [0, 0, 0, 0];
  for (let p = Math.max(first, 0); p <= last; p++) {
    run = busy[p] ? run + 1 : 0;
    longest = Math.max(longest, run);
    if (!busy[p]) gaps++;
    if (run > LONGEST_RUN) tiring++;
  }
  return { gaps, longest, tiring };
}

const sum = (list, key) => list.reduce((n, x) => n + x[key], 0);
const columns = (week) => week[0].map((_, day) => week.map((row) => row[day]));

/** Purpose: subjects a class has in two separate blocks on one day, and demanding subjects in the last period. */
function classFaults(school, timetable, name) {
  let [repeats, late] = [0, 0];
  columns(weekOf(school, timetable, 'class', name)).forEach((cells, day) => {
    const subjects = cells.filter((c) => c.state === 'busy' && !c.second).map((c) => c.lesson.subject);
    repeats += subjects.length - new Set(subjects).size;
    const last = cells[dayLength(school, day) - 1];
    if (last?.state === 'busy' && (school.early ?? []).includes(last.lesson.subject)) late++;
  });
  return { repeats, late };
}

/**
 * Purpose: measure a timetable.
 * Inputs: school, timetable. Output: { gaps, repeats, late, tiring, teachers: [{ name, periods, gaps, longest, tiring }] }.
 */
export function quality(school, timetable) {
  const teachers = school.teachers.map(({ id }) => {
    const days = columns(weekOf(school, timetable, 'teacher', id)).map((cells) => cells.map((c) => c.state === 'busy'));
    const shapes = days.map(dayShape);
    return { name: id, periods: days.flat().filter(Boolean).length, gaps: sum(shapes, 'gaps'), tiring: sum(shapes, 'tiring'), longest: Math.max(...shapes.map((s) => s.longest)) };
  });
  const faults = school.classes.map((c) => classFaults(school, timetable, c));
  return { gaps: sum(teachers, 'gaps'), repeats: sum(faults, 'repeats'), late: sum(faults, 'late'), tiring: sum(teachers, 'tiring'), teachers };
}

/** Purpose: one number for a timetable, lower is better. The same score as the solver uses. Inputs: result of quality, weights. */
export const scoreOf = ({ gaps, repeats, late, tiring }, weights) => gaps * weights.gap + tiring * weights.run + repeats * weights.sameDay + late * weights.late;
