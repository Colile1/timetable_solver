/*
 * File: early-checks.js
 * Purpose: Find simple reasons a timetable cannot exist, by counting, before any search.
 * Author: Colile
 */
import { possibleStarts } from '../model/school.js';

/** Purpose: count impossible demands. Input: prepared school. Output: messages. */
export function countingProblems(school) {
  const found = [];
  const need = (blocks) => blocks.reduce((sum, b) => sum + b.length, 0);
  for (const { id, off = [] } of school.teachers) {
    const [asked, free] = [need(school.blocks.filter((b) => b.teacher === id)), school.slots - new Set(off).size];
    if (asked > free) found.push(`Teacher ${id} has ${asked} periods to teach but is only available for ${free}.`);
  }
  for (const id of school.classes) {
    const asked = need(school.blocks.filter((b) => b.class === id));
    if (asked > school.slots) found.push(`Class ${id} has ${asked} periods of lessons, but the week has ${school.slots}.`);
  }
  for (const [kind, count] of Object.entries(school.rooms)) {
    const asked = need(school.blocks.filter((b) => b.room === kind));
    if (asked > count * school.slots) found.push(`The ${kind} is needed for ${asked} periods, but there is only room for ${count * school.slots}.`);
  }
  for (const b of school.blocks) if (!possibleStarts(school, b).length) found.push(`${b.lesson} needs ${b.length === 2 ? 'a double period' : 'a period'} when teacher ${b.teacher} is available, and there is none.`);
  return [...new Set(found)];
}
