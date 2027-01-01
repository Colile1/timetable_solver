/*
 * File: checker.js
 * Purpose: Check a finished timetable from scratch. Shares no code with the solver, so it can catch the solver's mistakes.
 * Author: Colile
 */

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Purpose: name a day. Input: day from 0. */
export const dayName = (day) => DAYS[day] ?? `Day ${day + 1}`;

/** Purpose: name a slot. Output: for example "Tuesday period 3". */
export const slotName = (school, slot) => `${dayName(Math.floor(slot / school.periods))} period ${(slot % school.periods) + 1}`;

const many = (value) => (value === undefined || value === null || value === '' ? [] : [value].flat());

/** Purpose: what is wrong with the place of one entry, looking only at the week and the rooms. Output: messages. */
function placeProblems(school, lesson, { start, length, rooms }) {
  const found = [];
  const [day, period] = [Math.floor(start / school.periods), start % school.periods];
  const last = school.dayPeriods ? school.dayPeriods[day] : school.periods;
  if (!(day >= 0 && day < school.days) || period + length > last) found.push(`${lesson.id} runs past the end of a day.`);
  if (length === 2 && school.breaks?.includes(period + 1)) found.push(`${lesson.id} has a double period with a break in the middle.`);
  for (const kind of new Set(many(lesson.room))) {
    const given = rooms.filter((r) => r.kind === kind && r.number >= 1 && r.number <= school.rooms[kind]);
    if (given.length !== many(lesson.room).filter((k) => k === kind).length) found.push(`${lesson.id} has no ${kind}.`);
  }
  return found;
}

/** Purpose: lessons that do not have the periods, doubles or pins they should have. Output: messages. */
function countProblems(school, timetable) {
  const found = [];
  for (const l of school.lessons) {
    const own = timetable.filter((e) => e.lesson === l.id);
    const [hours, pairs] = [own.reduce((sum, e) => sum + e.length, 0), own.filter((e) => e.length === 2).length];
    if (hours !== l.count) found.push(`${l.id} has ${hours} of its ${l.count} periods.`);
    if (pairs !== (l.doubles ?? 0)) found.push(`${l.id} has ${pairs} of its ${l.doubles ?? 0} double periods.`);
  }
  for (const pin of school.pins ?? []) {
    if (!timetable.some((e) => e.lesson === pin.lesson && e.start === pin.start && e.length === pin.length)) found.push(`${pin.lesson} is pinned to ${slotName(school, pin.start)}, but is not there.`);
  }
  return found;
}

/**
 * Purpose: list everything wrong with a timetable.
 * Inputs: school as given by the user; timetable [{ lesson, start, length, rooms: [{ kind, number }] }] with room numbers from 1.
 * Output: messages; an empty list means every firm rule holds.
 */
export function problems(school, timetable) {
  const found = [];
  const lessons = new Map(school.lessons.map((l) => [l.id, l]));
  const away = new Map(school.teachers.map((t) => [t.id, new Set(t.off)]));
  const taken = new Map();
  const claim = (who, slot, lesson) => {
    const key = `${who} at ${slotName(school, slot)}`;
    if (taken.has(key)) found.push(`${who} has two lessons at ${slotName(school, slot)}: ${taken.get(key)} and ${lesson}.`);
    taken.set(key, lesson);
  };
  for (const entry of timetable) {
    const lesson = lessons.get(entry.lesson);
    if (!lesson) { found.push(`${entry.lesson} is not one of the school's lessons.`); continue; }
    found.push(...placeProblems(school, lesson, entry));
    for (let slot = entry.start; slot < entry.start + entry.length; slot++) {
      for (const c of many(lesson.class)) claim(`Class ${c}`, slot, lesson.id);
      for (const t of many(lesson.teacher)) {
        claim(`Teacher ${t}`, slot, lesson.id);
        if (away.get(t)?.has(slot)) found.push(`Teacher ${t} is not available at ${slotName(school, slot)}, but has ${lesson.id}.`);
      }
      for (const { kind, number } of entry.rooms) claim(`${kind} ${number}`, slot, lesson.id);
    }
  }
  return [...found, ...countProblems(school, timetable)];
}
