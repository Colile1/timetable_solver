/*
 * File: school.js
 * Purpose: Describe a school week and turn its lessons into blocks that need a place.
 *          A slot is one period of the week: day * periods + period, counting from 0.
 * Author: Colile
 */

export class SchoolError extends Error {}

/**
 * Purpose: check and prepare a school description.
 * Input: { days, periods, teachers: [{ id, off? }], classes: [id], rooms: { kind: count },
 *          lessons: [{ id, class, teacher, subject, count, doubles?, room? }] }.
 *        "off" lists slots a teacher cannot teach; "doubles" is how many of the periods come in pairs of two.
 * Output: the same description with blocks: [{ id, lesson, class, teacher, subject, length, room }].
 */
export function prepare(school) {
  const teachers = new Map(school.teachers.map((t) => [t.id, t]));
  const classes = new Set(school.classes);
  const blocks = school.lessons.flatMap((lesson) => {
    const { id, count, doubles = 0, room = null } = lesson;
    if (!teachers.has(lesson.teacher)) throw new SchoolError(`Lesson ${id} names a teacher who is not listed: ${lesson.teacher}.`);
    if (!classes.has(lesson.class)) throw new SchoolError(`Lesson ${id} names a class that is not listed: ${lesson.class}.`);
    if (room && !school.rooms?.[room]) throw new SchoolError(`Lesson ${id} needs a ${room}, but the school has none.`);
    if (!Number.isInteger(count) || count < 1) throw new SchoolError(`Lesson ${id} needs a whole number of periods, 1 or more.`);
    if (doubles * 2 > count) throw new SchoolError(`Lesson ${id} has ${count} periods, which is too few for ${doubles} double(s).`);
    const lengths = [...Array(doubles).fill(2), ...Array(count - doubles * 2).fill(1)];
    return lengths.map((length, i) => ({ id: `${id}#${i + 1}`, lesson: id, class: lesson.class, teacher: lesson.teacher, subject: lesson.subject, length, room }));
  });
  return { rooms: {}, ...school, slots: school.days * school.periods, blocks };
}

/** Purpose: slots where a block may start, before looking at other blocks. Output: number array. */
export function possibleStarts(school, block) {
  const off = new Set(school.teachers.find((t) => t.id === block.teacher).off ?? []);
  const starts = [];
  for (let slot = 0; slot < school.slots; slot++) {
    const fitsDay = (slot % school.periods) + block.length <= school.periods;
    const free = Array.from({ length: block.length }, (_, k) => slot + k).every((s) => !off.has(s));
    if (fitsDay && free) starts.push(slot);
  }
  return starts;
}
