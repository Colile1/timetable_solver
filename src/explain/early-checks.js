/*
 * File: early-checks.js
 * Purpose: Find simple reasons a timetable cannot exist, by counting, before any search.
 * Author: Colile
 */
import { slotName } from '../model/checker.js';
import { possibleStarts } from '../model/school.js';
import { isOpen } from '../model/week.js';

/** Purpose: count impossible demands. Input: prepared school. Output: messages. */
export function countingProblems(school) {
  const found = [];
  const need = (blocks) => blocks.reduce((sum, b) => sum + b.length, 0);
  for (const { id, off = [] } of school.teachers) {
    const [asked, free] = [need(school.blocks.filter((b) => b.teachers.includes(id))), school.open - new Set(off.filter((s) => isOpen(school, s))).size];
    if (asked > free) found.push(`Teacher ${id} has ${asked} periods to teach but is only available for ${free}.`);
  }
  for (const id of school.classes) {
    const asked = need(school.blocks.filter((b) => b.classes.includes(id)));
    if (asked > school.open) found.push(`Class ${id} has ${asked} periods of lessons, but the week has ${school.open}.`);
  }
  for (const [kind, count] of Object.entries(school.rooms)) {
    const asked = school.blocks.reduce((sum, b) => sum + b.length * (b.rooms.find(([k]) => k === kind)?.[1] ?? 0), 0);
    if (asked > count * school.open) found.push(`The ${kind} is needed for ${asked} periods, but there is only room for ${count * school.open}.`);
  }
  for (const b of school.blocks) if (!possibleStarts(school, b).length) found.push(noPlace(school, b));
  return [...new Set(found)];
}

/** Purpose: say why a block has no possible place at all. Output: message. */
function noPlace(school, { lesson, teachers, length, fixed }) {
  const what = length === 2 ? 'a double period' : 'a period';
  if (fixed !== null) return `${lesson} is pinned to ${slotName(school, fixed)}, but it cannot be taught there. Remove the pin.`;
  return `${lesson} needs ${what} when ${teachers.length > 1 ? 'teachers' : 'teacher'} ${teachers.join(' and ')} ${teachers.length > 1 ? 'are all' : 'is'} available, and there is none.`;
}
