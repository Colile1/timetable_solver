/*
 * File: rules.js
 * Purpose: The rules of a school in words, each with a way to leave it out.
 * Author: Colile
 */
import { slotName } from '../model/checker.js';
import { asList } from '../model/validate.js';

const describe = (school, off) => (off.length <= 4 ? off.map((s) => slotName(school, s)).join(', ') : `${off.length} periods of the week`);
const plural = (list, word) => `${word}${list.length > 1 ? 's' : ''} ${list.join(' and ')}`;

/** Purpose: keep only some lessons, with their pins. Inputs: school, keep(lesson). Output: school. */
export function onlyLessons(school, keep) {
  const lessons = school.lessons.filter(keep);
  const ids = new Set(lessons.map((l) => l.id));
  return { ...school, lessons, pins: (school.pins ?? []).filter((p) => ids.has(p.lesson)) };
}

/** Purpose: one lesson in words. Output: text. */
function lessonText(l) {
  const [classes, teachers, rooms] = [asList(l.class), asList(l.teacher), asList(l.room)];
  return `${l.subject} for ${classes.length > 1 ? 'classes' : 'class'} ${classes.join(' and ')} with ${plural(teachers, 'teacher')}: ${l.count} period(s)${l.doubles ? `, ${l.doubles} as double(s)` : ''}${rooms.length ? `, in a ${rooms.join(' and a ')}` : ''}`;
}

/** Purpose: list the rules that can be left out and matter to these lessons. Output: [{ text, drop(school) }]. */
export function rulesOf(school) {
  const teachers = new Set(school.lessons.flatMap((l) => asList(l.teacher)));
  const kinds = new Set(school.lessons.flatMap((l) => asList(l.room)));
  const lessons = school.lessons.map((l) => ({ text: lessonText(l), drop: (s) => onlyLessons(s, (x) => x.id !== l.id) }));
  const pins = (school.pins ?? []).map((pin) => ({
    text: `${pin.lesson} is pinned to ${slotName(school, pin.start)}`,
    drop: (s) => ({ ...s, pins: s.pins.filter((p) => p !== pin) }),
  }));
  const away = school.teachers.filter((t) => t.off?.length && teachers.has(t.id)).map((t) => ({
    text: `Teacher ${t.id} is not available: ${describe(school, t.off)}`,
    drop: (s) => ({ ...s, teachers: s.teachers.map((x) => (x.id === t.id ? { ...x, off: [] } : x)) }),
  }));
  const rooms = Object.entries(school.rooms ?? {}).filter(([kind]) => kinds.has(kind)).map(([kind, count]) => ({
    text: `The school has ${count} of this room: ${kind}`,
    drop: (s) => ({ ...s, rooms: { ...s.rooms, [kind]: enough(s, kind) } }),
  }));
  return [...lessons, ...pins, ...away, ...rooms];
}

/** Purpose: so many rooms of a kind that they can never run out. */
const enough = (school, kind) => Math.max(1, school.lessons.reduce((sum, l) => sum + asList(l.room).filter((k) => k === kind).length, 0));
