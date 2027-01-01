/*
 * File: timetable.js
 * Purpose: Public API: give it a school, get a timetable or the reasons there is none.
 * Author: Colile
 */
import { explain } from './explain/conflict.js';
import { countingProblems } from './explain/early-checks.js';
import { giveRooms } from './model/rooms.js';
import { prepare } from './model/school.js';
import { build } from './solver/build.js';
import { improve } from './solver/improve.js';
import { seeded } from './solver/random.js';

/** Steps allowed in each try. A short first try finds most timetables, or the lessons to suspect when there is none. */
const TRIES = [10000, 60000, 60000];

const NOT_FOUND = 'No timetable was found in the time allowed. One may still exist. Try relaxing teacher availability or double periods.';

/** Purpose: lesson ids, the most troublesome first. Input: Map of block id to weight, prepared school. */
function suspectsOf(weight, school) {
  const blocks = [...school.blocks].sort((a, b) => weight.get(b.id) - weight.get(a.id));
  return [...new Set(blocks.filter((b) => weight.get(b.id) > 1).map((b) => b.lesson))];
}

/**
 * Purpose: make a timetable.
 * Inputs: school; options { seed, steps for improving, weights of the wishes, from: an earlier timetable to change as
 *         little as possible, onProgress({ phase, ... }) }.
 * Output: { timetable, cost, before } when one is found, or { timetable: null, reasons, certain }.
 * Raises: SchoolError with every mistake in the description.
 */
export function makeTimetable(school, { seed = 1, steps, weights, from, onProgress = () => {} } = {}) {
  const prepared = prepare(school);
  const simple = countingProblems(prepared);
  if (simple.length) return { timetable: null, reasons: simple, certain: true };
  const random = seeded(seed);
  for (const limit of TRIES) {
    onProgress({ phase: 'placing' });
    const { board, weight } = build(prepared, random, { limit, from });
    if (board) {
      const report = (p) => onProgress({ phase: 'improving', ...p });
      const { before, after } = improve(board, random, { steps: from ? 0 : steps, weights, onProgress: report });
      return { timetable: giveRooms(prepared.rooms, board.placed()), cost: after, before };
    }
    onProgress({ phase: 'explaining' });
    const { result, rules } = explain(school, { suspects: suspectsOf(weight, prepared), seconds: 10 });
    if (result === 'impossible') return { timetable: null, reasons: ['These rules cannot all be kept:', ...rules], certain: true };
  }
  return { timetable: null, reasons: [NOT_FOUND], certain: false };
}
