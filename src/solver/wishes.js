/*
 * File: wishes.js
 * Purpose: Score how pleasant a timetable is. Lower is better; 0 means every wish is met.
 * Author: Colile
 */
import { dayLength } from '../model/week.js';

export const WEIGHTS = { gap: 1, sameDay: 3, late: 0.5, run: 2 };

/** Lessons a teacher can give in a row before each further one counts as tiring. */
export const LONGEST_RUN = 5;

/** Purpose: free periods between a teacher's lessons on one day. */
function gapsInDay(row, from, periods) {
  let [first, last, busy] = [-1, -1, 0];
  for (let p = 0; p < periods; p++) if (row[from + p]) { if (first < 0) first = p; last = p; busy++; }
  return busy ? last - first + 1 - busy : 0;
}

/** Purpose: lessons beyond the longest comfortable run on one day. */
function tiringInDay(row, from, periods) {
  let [run, tiring] = [0, 0];
  for (let p = 0; p < periods; p++) { run = row[from + p] ? run + 1 : 0; if (run > LONGEST_RUN) tiring++; }
  return tiring;
}

/** Purpose: cost of one teacher's week: gaps, and too many lessons in a row. */
export function teacherCost(board, teacher, weights = WEIGHTS) {
  const { days, periods } = board.school;
  const row = board.teachers.get(teacher);
  let cost = 0;
  for (let d = 0; d < days; d++) cost += gapsInDay(row, d * periods, periods) * weights.gap + tiringInDay(row, d * periods, periods) * (weights.run ?? 0);
  return cost;
}

/** Purpose: cost of one class's week: a subject twice in a day, or a demanding subject in the last period. */
export function classCost(board, name, weights = WEIGHTS) {
  const { days, periods, early = [] } = board.school;
  const row = board.classes.get(name);
  let cost = 0;
  for (let d = 0; d < days; d++) {
    const seen = new Map();
    for (let p = 0; p < periods; p++) {
      const id = row[d * periods + p];
      if (!id) continue;
      const { subject } = board.byId.get(id);
      if (!seen.has(subject)) seen.set(subject, new Set());
      seen.get(subject).add(id);
      if (p === dayLength(board.school, d) - 1 && early.includes(subject)) cost += weights.late;
    }
    for (const ids of seen.values()) cost += (ids.size - 1) * weights.sameDay;
  }
  return cost;
}

/** Purpose: cost of the whole timetable. Output: number. */
export function totalCost(board, weights = WEIGHTS) {
  const add = (sum, v) => sum + v;
  return board.school.teachers.map((t) => teacherCost(board, t.id, weights)).reduce(add, 0) + board.school.classes.map((c) => classCost(board, c, weights)).reduce(add, 0);
}
