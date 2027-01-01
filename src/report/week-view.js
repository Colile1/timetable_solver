/*
 * File: week-view.js
 * Purpose: The timetable as people read it: one week for a class, teacher or room, and one long list.
 * Author: Colile
 */
import { dayName } from '../model/checker.js';
import { asList } from '../model/validate.js';
import { dayLength, isOpen } from '../model/week.js';

/** Purpose: a room in words; the number is left out when there is only one. */
export const roomText = (school, { kind, number }) => (school.rooms[kind] > 1 ? `${kind} ${number}` : kind);

/** Purpose: everyone who has a week. Output: { class: [], teacher: [], room: [] } of names. */
export function namesOf(school) {
  const rooms = Object.entries(school.rooms).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => roomText(school, { kind, number: i + 1 })));
  return { class: school.classes, teacher: school.teachers.map((t) => t.id), room: rooms };
}

/** Purpose: does this entry belong to this class, teacher or room? */
function belongs(school, lesson, entry, view, name) {
  if (view === 'room') return entry.rooms.some((r) => roomText(school, r) === name);
  return asList(view === 'teacher' ? lesson.teacher : lesson.class).includes(name);
}

/**
 * Purpose: one week as a grid.
 * Inputs: school, timetable, view 'class' | 'teacher' | 'room', name.
 * Output: rows per period, each a list per day of { slot, state: 'closed' | 'away' | 'free' | 'busy', index, entry, lesson, second }.
 *         "index" is the place in the timetable and "second" is true for the second half of a double period.
 */
export function weekOf(school, timetable, view, name) {
  const lessons = new Map(school.lessons.map((l) => [l.id, l]));
  const off = new Set(view === 'teacher' ? school.teachers.find((t) => t.id === name)?.off : []);
  const at = new Map();
  timetable.forEach((entry, index) => {
    const lesson = lessons.get(entry.lesson);
    if (!lesson || !belongs(school, lesson, entry, view, name)) return;
    for (let k = 0; k < entry.length; k++) at.set(entry.start + k, { state: 'busy', index, entry, lesson, second: k > 0 });
  });
  const empty = (slot) => ({ state: !isOpen(school, slot) ? 'closed' : off.has(slot) ? 'away' : 'free' });
  return Array.from({ length: school.periods }, (_, period) => Array.from({ length: school.days }, (_, day) => {
    const slot = day * school.periods + period;
    return { slot, ...(at.get(slot) ?? empty(slot)) };
  }));
}

/** Purpose: the whole timetable as rows for a spreadsheet, one row per period. Output: values[][] with a heading row. */
export function longList(school, timetable) {
  const lessons = new Map(school.lessons.map((l) => [l.id, l]));
  const rows = timetable.flatMap((entry) => Array.from({ length: entry.length }, (_, k) => ({ slot: entry.start + k, entry }))).sort((a, b) => a.slot - b.slot);
  return [['Day', 'Period', 'Class', 'Subject', 'Teacher', 'Room'], ...rows.map(({ slot, entry }) => {
    const l = lessons.get(entry.lesson);
    const join = (v) => asList(v).join(' + ');
    return [dayName(Math.floor(slot / school.periods)), (slot % school.periods) + 1, join(l.class), l.subject, join(l.teacher), entry.rooms.map((r) => roomText(school, r)).join(' + ')];
  })];
}

/** Purpose: headings for the days, with the number of periods when days differ. */
export const dayTitles = (school) => Array.from({ length: school.days }, (_, d) => ({ name: dayName(d), length: dayLength(school, d) }));
