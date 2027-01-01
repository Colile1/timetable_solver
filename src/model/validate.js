/*
 * File: validate.js
 * Purpose: Find mistakes in a school description and say how to fix them, all at once.
 * Author: Colile
 */

export const LIMITS = { days: 7, periods: 16, lessons: 3000, rooms: 200 };

/** Purpose: treat one value or a list the same way. Output: array without empty values. */
export const asList = (value) => (Array.isArray(value) ? value : [value]).filter((v) => v !== null && v !== undefined && v !== '');

const whole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
const repeated = (list) => [...new Set(list.filter((v, i) => list.indexOf(v) !== i))];

/** Purpose: mistakes in the week, or an empty list. */
function weekMistakes({ days, periods, dayPeriods, breaks = [] }) {
  const found = [];
  if (!whole(days, 1, LIMITS.days)) found.push(`The week needs 1 to ${LIMITS.days} days.`);
  if (!whole(periods, 1, LIMITS.periods)) found.push(`A day needs 1 to ${LIMITS.periods} periods.`);
  if (dayPeriods && (dayPeriods.length !== days || dayPeriods.some((n) => !whole(n, 0, periods)))) found.push(`Give each of the ${days} days between 0 and ${periods} periods.`);
  if (breaks.some((b) => !whole(b, 1, periods))) found.push('A break must come after one of the periods of the day.');
  return found;
}

/** Purpose: mistakes in one lesson. Inputs: lesson, known { teachers, classes, rooms, periods }. */
function lessonMistakes(lesson, { teachers, classes, rooms, periods }) {
  const { id, count, doubles = 0 } = lesson;
  const found = [];
  const [who, groups, needs] = [asList(lesson.teacher), asList(lesson.class), asList(lesson.room)];
  if (!who.length) found.push(`Lesson ${id} has no teacher.`);
  if (!groups.length) found.push(`Lesson ${id} has no class.`);
  for (const t of who) if (!teachers.has(t)) found.push(`Lesson ${id} names a teacher who is not listed: ${t}.`);
  for (const c of groups) if (!classes.has(c)) found.push(`Lesson ${id} names a class that is not listed: ${c}.`);
  for (const t of [...repeated(who), ...repeated(groups)]) found.push(`Lesson ${id} names ${t} more than once.`);
  for (const kind of new Set(needs)) {
    const [asked, have] = [needs.filter((k) => k === kind).length, rooms[kind] ?? 0];
    if (!have) found.push(`Lesson ${id} needs a ${kind}, but the school has none.`);
    else if (asked > have) found.push(`Lesson ${id} needs ${asked} of ${kind} at once, but the school has ${have}.`);
  }
  if (!whole(count, 1, LIMITS.days * LIMITS.periods)) found.push(`Lesson ${id} needs a whole number of periods, 1 or more.`);
  else if (!whole(doubles, 0, count)) found.push(`Lesson ${id} needs a whole number of double periods, 0 or more.`);
  else if (doubles * 2 > count) found.push(`Lesson ${id} has ${count} periods, which is too few for ${doubles} double(s).`);
  else if (doubles && periods < 2) found.push(`Lesson ${id} asks for a double period, but a day has one period.`);
  return found;
}

/** Purpose: mistakes in the pins: unknown lessons, or more pins than the lesson has periods or doubles. */
function pinMistakes({ pins = [], lessons, days, periods }) {
  const found = [];
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const used = new Map();
  for (const { lesson, start, length } of pins) {
    const l = byId.get(lesson);
    if (!l) { found.push(`A pin names a lesson that is not listed: ${lesson}.`); continue; }
    if (!whole(start, 0, days * periods - 1)) found.push(`The pin of ${lesson} is outside the week.`);
    const key = `${lesson}#${length}`;
    used.set(key, (used.get(key) ?? 0) + 1);
    const allowed = length === 2 ? l.doubles ?? 0 : length === 1 ? l.count - 2 * (l.doubles ?? 0) : 0;
    if (used.get(key) > allowed) found.push(`${lesson} has more pinned ${length === 2 ? 'double' : 'single'} periods than it has in the week.`);
  }
  return found;
}

/**
 * Purpose: list every mistake in a school description.
 * Input: school as given by the user. Output: messages; an empty list means it can be used.
 */
export function mistakes(school) {
  const { teachers = [], classes = [], lessons = [], rooms = {}, days, periods } = school;
  const found = weekMistakes(school);
  if (!lessons.length) found.push('There are no lessons yet.');
  if (lessons.length > LIMITS.lessons) return [...found, `At most ${LIMITS.lessons} lessons can be planned at once.`];
  for (const t of repeated(teachers.map((x) => x.id))) found.push(`Teacher ${t} is listed more than once.`);
  for (const c of repeated(classes)) found.push(`Class ${c} is listed more than once.`);
  for (const id of repeated(lessons.map((l) => l.id))) found.push(`Two lessons have the same name: ${id}.`);
  for (const { id, off = [] } of teachers) if (off.some((s) => !whole(s, 0, days * periods - 1))) found.push(`Teacher ${id} has an unavailable period outside the week.`);
  for (const [kind, n] of Object.entries(rooms)) if (!whole(n, 0, LIMITS.rooms)) found.push(`The number of ${kind} must be a whole number from 0 to ${LIMITS.rooms}.`);
  const known = { teachers: new Set(teachers.map((t) => t.id)), classes: new Set(classes), rooms, periods };
  return [...found, ...lessons.flatMap((l) => lessonMistakes(l, known)), ...pinMistakes({ ...school, lessons })];
}
