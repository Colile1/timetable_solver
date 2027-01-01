/*
 * File: conflict.js
 * Purpose: When no timetable is possible, find a small set of rules that cannot all be kept.
 *          Rules are dropped one at a time; a rule whose absence makes things possible must be part of the cause.
 * Author: Colile
 */
import { prepare } from '../model/school.js';
import { prove } from './exact.js';
import { onlyLessons, rulesOf } from './rules.js';

const SIZES = [2, 4, 8, 16, 32];

/**
 * Purpose: find a part of the school that is already impossible. If a few lessons cannot be placed, all of them cannot either.
 * Inputs: school, lesson ids with the most troublesome first, test(school). Output: the smaller school, or null.
 */
function impossiblePart(school, suspects, test) {
  for (const size of SIZES.filter((n) => n < school.lessons.length && n < 2 * suspects.length)) {
    const chosen = new Set(suspects.slice(0, size));
    const part = onlyLessons(school, (l) => chosen.has(l.id));
    if (test(part) === 'impossible') return part;
  }
  return null;
}

/**
 * Purpose: explain why a school cannot be timetabled.
 * Inputs: school as given; options { limit on steps per test, suspects: lesson ids in order of trouble, seconds allowed, now() in milliseconds }.
 * Output: { result, rules } where result is 'possible', 'impossible' or 'unknown', and rules is a set that conflicts
 *         and stops conflicting if any one is dropped (as far as the limits allowed checking).
 */
export function explain(school, { limit = 4000, suspects = [], seconds = 15, now = () => performance.now() } = {}) {
  const end = now() + seconds * 1000;
  const test = (s) => prove(prepareAny(s), limit, () => now() > end);
  let current = impossiblePart(school, suspects, test);
  if (!current) {
    const result = test(school);
    if (result !== 'impossible') return { result, rules: [] };
    current = school;
  }
  const kept = [];
  for (const rule of rulesOf(current)) {
    const without = rule.drop(current);
    if (test(without) === 'impossible') current = without; else kept.push(rule.text);
  }
  return { result: 'impossible', rules: kept };
}

/** Purpose: prepare a school that may have no lessons left. */
const prepareAny = (school) => (school.lessons.length ? prepare(school) : { ...school, slots: 0, open: 0, blocks: [] });
