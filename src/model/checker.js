/*
 * File: checker.js
 * Purpose: Check a finished timetable from scratch. Shares no code with the solver, so it can catch the solver's mistakes.
 * Author: Colile
 */

/**
 * Purpose: list everything wrong with a timetable.
 * Inputs: school as given by the user; timetable [{ lesson, start, length, room }] with room numbers from 1, or null.
 * Output: messages; an empty list means every firm rule holds.
 */
export function problems(school, timetable) {
  const found = [];
  const lessons = new Map(school.lessons.map((l) => [l.id, l]));
  const taken = new Map();
  const claim = (who, slot, lesson) => {
    const key = `${who} at ${slotName(school, slot)}`;
    if (taken.has(key)) found.push(`${who} has two lessons at ${slotName(school, slot)}: ${taken.get(key)} and ${lesson}.`);
    taken.set(key, lesson);
  };
  const hours = new Map();
  const pairs = new Map();
  for (const { lesson, start, length, room } of timetable) {
    const l = lessons.get(lesson);
    if (!l) { found.push(`${lesson} is not one of the school's lessons.`); continue; }
    hours.set(lesson, (hours.get(lesson) ?? 0) + length);
    if (length === 2) pairs.set(lesson, (pairs.get(lesson) ?? 0) + 1);
    if (start < 0 || start + length > school.days * school.periods || (start % school.periods) + length > school.periods) found.push(`${lesson} runs past the end of a day.`);
    if (l.room && !(room >= 1 && room <= school.rooms[l.room])) found.push(`${lesson} has no ${l.room}.`);
    for (let slot = start; slot < start + length; slot++) {
      claim(`Class ${l.class}`, slot, lesson);
      claim(`Teacher ${l.teacher}`, slot, lesson);
      if (l.room) claim(`${l.room} ${room}`, slot, lesson);
      if (school.teachers.find((t) => t.id === l.teacher).off?.includes(slot)) found.push(`Teacher ${l.teacher} is not available at ${slotName(school, slot)}, but has ${lesson}.`);
    }
  }
  for (const l of school.lessons) {
    if ((hours.get(l.id) ?? 0) !== l.count) found.push(`${l.id} has ${hours.get(l.id) ?? 0} of its ${l.count} periods.`);
    if ((pairs.get(l.id) ?? 0) !== (l.doubles ?? 0)) found.push(`${l.id} has ${pairs.get(l.id) ?? 0} of its ${l.doubles ?? 0} double periods.`);
  }
  return found;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Purpose: name a slot. Output: for example "Tuesday period 3". */
export const slotName = (school, slot) => `${DAYS[Math.floor(slot / school.periods)] ?? `Day ${Math.floor(slot / school.periods) + 1}`} period ${(slot % school.periods) + 1}`;
