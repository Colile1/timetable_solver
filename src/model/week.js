/*
 * File: week.js
 * Purpose: The shape of a school week: days of different lengths, and breaks that a double period may not cross.
 * Author: Colile
 */

/** Purpose: number of periods on a day. Inputs: school, day from 0. Output: number. */
export const dayLength = (school, day) => school.dayPeriods?.[day] ?? school.periods;

/** Purpose: is this slot part of the school week? Output: boolean. */
export const isOpen = (school, slot) => slot % school.periods < dayLength(school, Math.floor(slot / school.periods));

/** Purpose: number of slots in which lessons can be taught. Output: number. */
export const openSlots = (school) => Array.from({ length: school.days }, (_, day) => dayLength(school, day)).reduce((a, b) => a + b, 0);

/** Purpose: may a block of this length start here, looking only at the week? Output: boolean. */
export function fitsWeek(school, start, length) {
  const period = start % school.periods;
  if (period + length > dayLength(school, Math.floor(start / school.periods))) return false;
  return !(school.breaks ?? []).some((after) => after > period && after < period + length);
}
