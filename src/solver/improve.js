/*
 * File: improve.js
 * Purpose: Make a timetable nicer by small moves that never break a firm rule. Worse moves are
 *          sometimes accepted early on, so it does not get stuck too soon (simulated annealing).
 * Author: Colile
 */
import { classCost, teacherCost, totalCost, WEIGHTS } from './wishes.js';

const HOT = 2;
const COLD = 0.05;
const REPORT_EVERY = 2000;

/**
 * Purpose: improve a board in place.
 * Inputs: board, random source, options { steps, weights, onProgress({ done, steps, cost }) }. Output: { before, after }.
 */
export function improve(board, random, { steps = 30000, weights = WEIGHTS, onProgress = () => {} } = {}) {
  const movable = board.school.blocks.filter((b) => board.domains.get(b.id).length > 1);
  const before = totalCost(board, weights);
  let now = before;
  let best = { cost: now, starts: new Map(board.starts) };
  for (let step = 0; step < steps && movable.length && best.cost > 0; step++) {
    const heat = HOT * (COLD / HOT) ** (step / steps);
    const change = tryMove(board, random.pick(movable), random, heat, weights);
    now += change;
    if (now < best.cost - 1e-9) best = { cost: now, starts: new Map(board.starts) };
    if (step % REPORT_EVERY === 0) onProgress({ done: step, steps, cost: best.cost });
  }
  for (const b of movable) board.remove(b);
  for (const b of movable) board.place(b, best.starts.get(b.id));
  return { before, after: totalCost(board, weights) };
}

/** Purpose: move one block, swapping with whatever is in the way if that fits. Output: change in cost, 0 when undone. */
function tryMove(board, block, random, heat, weights) {
  const from = board.starts.get(block.id);
  const to = random.pick(board.domains.get(block.id));
  if (to === from) return 0;
  const others = [...board.inTheWay(block, to)].map((id) => board.byId.get(id));
  if (others.length > 2) return 0;
  const touched = [block, ...others];
  const teachers = new Set(touched.flatMap((b) => b.teachers));
  const classes = new Set(touched.flatMap((b) => b.classes));
  const cost = () => [...teachers].reduce((s, t) => s + teacherCost(board, t, weights), 0) + [...classes].reduce((s, c) => s + classCost(board, c, weights), 0);
  const old = new Map(touched.map((b) => [b, board.starts.get(b.id)]));
  const before = cost();
  touched.forEach((b) => board.remove(b));
  board.place(block, to);
  const placed = [block];
  const undo = () => { placed.forEach((b) => board.remove(b)); old.forEach((start, b) => board.place(b, start)); return 0; };
  for (const b of others) {
    const start = from + (old.get(b) - to);
    if (!board.domains.get(b.id).includes(start) || !board.isFree(b, start)) return undo();
    board.place(b, start);
    placed.push(b);
  }
  const change = cost() - before;
  return change <= 0 || random.next() < Math.exp(-change / heat) ? change : undo();
}
