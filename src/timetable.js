/*
 * File: timetable.js
 * Purpose: Public API: give it a school, get a timetable or the reasons there is none.
 * Author: Colile
 */
import { countingProblems } from './explain/early-checks.js';
import { explain } from './explain/conflict.js';
import { giveRooms } from './model/rooms.js';
import { prepare } from './model/school.js';
import { build } from './solver/build.js';
import { improve } from './solver/improve.js';
import { seeded } from './solver/random.js';

const TRIES = 4;

/**
 * Purpose: make a timetable.
 * Inputs: school; options { seed, steps for improving }.
 * Output: { timetable, cost, before } when one is found, or { timetable: null, reasons, certain }.
 */
export function makeTimetable(school, { seed = 1, steps } = {}) {
  const prepared = prepare(school);
  const simple = countingProblems(prepared);
  if (simple.length) return { timetable: null, reasons: simple, certain: true };
  const random = seeded(seed);
  for (let i = 0; i < TRIES; i++) {
    const board = build(prepared, random);
    if (!board) continue;
    const { before, after } = improve(board, random, { steps });
    return { timetable: giveRooms(prepared, board.starts), cost: after, before };
  }
  const { result, rules } = explain(school);
  if (result === 'impossible') return { timetable: null, reasons: ['These rules cannot all be kept:', ...rules], certain: true };
  return { timetable: null, reasons: ['No timetable was found in the time allowed. One may still exist. Try relaxing teacher availability or double periods.'], certain: false };
}
