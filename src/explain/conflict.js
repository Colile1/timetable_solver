/*
 * File: conflict.js
 * Purpose: When no timetable is possible, find a small set of rules that cannot all be kept.
 *          Rules are dropped one at a time; a rule whose absence makes things possible must be part of the cause.
 * Author: Colile
 */
import { prepare } from '../model/school.js';
import { slotName } from '../model/checker.js';
import { prove } from './exact.js';

/** Purpose: list the rules that can be dropped. Output: [{ text, drop(school) }]. */
function rulesOf(school) {
  const lessons = school.lessons.map((l) => ({
    text: `${l.subject} for class ${l.class} with teacher ${l.teacher}: ${l.count} period(s)${l.doubles ? `, ${l.doubles} as double(s)` : ''}${l.room ? `, in a ${l.room}` : ''}`,
    drop: (s) => ({ ...s, lessons: s.lessons.filter((x) => x.id !== l.id) }),
  }));
  const away = school.teachers.filter((t) => t.off?.length).map((t) => ({
    text: `Teacher ${t.id} is not available: ${describe(school, t.off)}`,
    drop: (s) => ({ ...s, teachers: s.teachers.map((x) => (x.id === t.id ? { ...x, off: [] } : x)) }),
  }));
  const rooms = Object.entries(school.rooms ?? {}).map(([kind, count]) => ({
    text: `The school has ${count} of this room: ${kind}`,
    drop: (s) => ({ ...s, rooms: { ...s.rooms, [kind]: s.lessons.length + 1 } }),
  }));
  return [...lessons, ...away, ...rooms];
}

const describe = (school, off) => (off.length <= 4 ? off.map((s) => slotName(school, s)).join(', ') : `${off.length} periods of the week`);

/**
 * Purpose: explain why a school cannot be timetabled.
 * Inputs: school as given, limit on steps per test. Output: { result, rules } where result is 'possible', 'impossible' or 'unknown'
 *         and rules is a set that conflicts and stops conflicting if any one is dropped (as far as the limit allowed checking).
 */
export function explain(school, limit = 4000) {
  const test = (s) => prove(prepare(s), limit);
  const result = test(school);
  if (result !== 'impossible') return { result, rules: [] };
  let current = school;
  let kept = [];
  for (const rule of rulesOf(school)) {
    const without = rule.drop(current);
    if (test(without) === 'impossible') current = without; else kept = [...kept, rule.text];
  }
  return { result, rules: kept };
}
