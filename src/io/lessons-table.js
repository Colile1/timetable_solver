/*
 * File: lessons-table.js
 * Purpose: Turn a table of lessons into the project's lessons and back, and explain rows that cannot be read.
 * Author: Colile
 */
import { asList } from '../model/validate.js';
import { parseTable, toCsv } from './table-text.js';

const NAMES = {
  class: ['class', 'classes', 'grade', 'group', 'klas'],
  subject: ['subject', 'subjects', 'vak'],
  teacher: ['teacher', 'teachers', 'educator', 'educators', 'onderwyser'],
  count: ['periods', 'periods per week', 'periods a week', 'count', 'lessons', 'periodes'],
  doubles: ['doubles', 'double periods', 'double', 'dubbel'],
  room: ['room', 'rooms', 'special room', 'venue', 'lokaal'],
};
const TITLES = ['Class', 'Subject', 'Teacher', 'Periods', 'Doubles', 'Room'];

/** Purpose: read "10A + 10B" as a list, or one name as it is. Output: '' | string | string[]. */
export function readNames(text) {
  const names = String(text ?? '').split('+').map((n) => n.trim()).filter(Boolean);
  return names.length > 1 ? names : names[0] ?? '';
}

/** Purpose: write one name or a list as "10A + 10B". */
export const writeNames = (value) => asList(value).join(' + ');

/** Purpose: find which column holds what. Output: { class: 0, ... } with -1 for a missing column. */
function columnsOf(header) {
  const clean = header.map((h) => h.toLowerCase().replace(/[_\s]+/g, ' ').trim());
  return Object.fromEntries(Object.entries(NAMES).map(([key, names]) => [key, clean.findIndex((h) => names.includes(h))]));
}

/**
 * Purpose: read lessons from CSV text or pasted cells.
 * Input: text with a heading row. Output: { lessons: [{ class, subject, teacher, count, doubles, room }], mistakes }.
 */
export function readLessons(text) {
  const [header = [], ...rows] = parseTable(text);
  const at = columnsOf(header);
  const missing = ['class', 'subject', 'teacher', 'count'].filter((key) => at[key] < 0).map((key) => TITLES[['class', 'subject', 'teacher', 'count'].indexOf(key)]);
  if (missing.length) return { lessons: [], mistakes: [`The first row must name the columns. Not found: ${missing.join(', ')}.`] };
  const found = [];
  const lessons = [];
  rows.forEach((row, i) => {
    const cell = (key) => (at[key] < 0 ? '' : row[at[key]] ?? '');
    const lesson = { class: readNames(cell('class')), subject: cell('subject'), teacher: readNames(cell('teacher')), count: Number(cell('count') || NaN), doubles: Number(cell('doubles') || 0), room: readNames(cell('room')) || null };
    const wrong = [!lesson.class && 'class', !lesson.subject && 'subject', !lesson.teacher && 'teacher',
      !(Number.isInteger(lesson.count) && lesson.count > 0) && 'periods (a whole number, 1 or more)', !(Number.isInteger(lesson.doubles) && lesson.doubles >= 0) && 'doubles (a whole number)'].filter(Boolean);
    if (wrong.length) found.push(`Row ${i + 2}: check ${wrong.join(', ')}.`); else lessons.push(lesson);
  });
  if (!rows.length) found.push('There are no rows below the heading row.');
  return { lessons, mistakes: found };
}

/** Purpose: write lessons as CSV that readLessons can read again. */
export const writeLessons = (lessons) => toCsv([TITLES, ...lessons.map((l) => [writeNames(l.class), l.subject, writeNames(l.teacher), l.count, l.doubles ?? 0, writeNames(l.room)])]);
