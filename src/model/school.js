/*
 * File: school.js
 * Purpose: Describe a school week and turn its lessons into blocks that need a place.
 *          A slot is one period of the week: day * periods + period, counting from 0.
 * Author: Colile
 */
import { asList, mistakes } from './validate.js';
import { fitsWeek, openSlots } from './week.js';

export class SchoolError extends Error {
  /** Input: every mistake that was found. */
  constructor(list) {
    super(list.join(' '));
    this.mistakes = list;
  }
}

/**
 * Purpose: check and prepare a school description.
 * Input: { days, periods, dayPeriods?, breaks?, teachers: [{ id, off? }], classes: [id], rooms: { kind: count },
 *          lessons: [{ id, class, teacher, subject, count, doubles?, room? }], pins?: [{ lesson, start, length }], early? }.
 *        "periods" is the longest day and "dayPeriods" the length of each day. "breaks" lists periods followed by a break.
 *        "off" lists slots a teacher cannot teach; "doubles" is how many of the periods come in pairs of two.
 *        class, teacher and room may each be a list, for lessons that share a period.
 * Output: the same description with blocks: [{ id, lesson, classes, teachers, subject, length, rooms: [[kind, count]], fixed }].
 */
export function prepare(school) {
  const found = mistakes(school);
  if (found.length) throw new SchoolError(found);
  const pins = (school.pins ?? []).map((pin) => ({ ...pin }));
  const takePin = (lesson, length) => {
    const at = pins.findIndex((p) => p.lesson === lesson && p.length === length);
    return at < 0 ? null : pins.splice(at, 1)[0].start;
  };
  const blocks = school.lessons.flatMap((lesson) => {
    const { id, subject, count, doubles = 0 } = lesson;
    const [classes, teachers, needs] = [asList(lesson.class), asList(lesson.teacher), asList(lesson.room)];
    const rooms = [...new Set(needs)].map((kind) => [kind, needs.filter((k) => k === kind).length]);
    const lengths = [...Array(doubles).fill(2), ...Array(count - doubles * 2).fill(1)];
    return lengths.map((length, i) => ({ id: `${id}#${i + 1}`, lesson: id, classes, teachers, subject, length, rooms, fixed: takePin(id, length) }));
  });
  return { rooms: {}, ...school, slots: school.days * school.periods, open: openSlots(school), blocks };
}

/** Purpose: slots where a block may start, before looking at other blocks. Output: number array. */
export function possibleStarts(school, block) {
  const off = new Set(school.teachers.filter((t) => block.teachers.includes(t.id)).flatMap((t) => t.off ?? []));
  const starts = [];
  for (let slot = 0; slot < school.slots; slot++) {
    if (block.fixed !== null && slot !== block.fixed) continue;
    const free = Array.from({ length: block.length }, (_, k) => slot + k).every((s) => !off.has(s));
    if (free && fitsWeek(school, slot, block.length)) starts.push(slot);
  }
  return starts;
}
