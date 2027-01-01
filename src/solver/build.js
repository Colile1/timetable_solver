/*
 * File: build.js
 * Purpose: Find a timetable that keeps every firm rule. Places the hardest block first; when it does not fit,
 *          it moves the blocks that are in the way, and remembers which ones keep causing trouble.
 * Author: Colile
 */
import { Board } from './board.js';

/**
 * Purpose: build a timetable.
 * Inputs: prepared school, random source, options { limit on steps, from: an earlier timetable to stay close to }.
 * Output: { board, weight }. board is null when none was found in time; weight says how much trouble each block caused.
 */
export function build(school, random, { limit = 60000, from = [] } = {}) {
  const board = new Board(school);
  const weight = new Map(school.blocks.map((b) => [b.id, 1]));
  const waiting = new Set(placeEarlier(board, from).map((b) => b.id));
  const recent = new Map();
  if ([...board.domains.values()].some((starts) => !starts.length)) return { board: null, weight };

  for (let step = 0; waiting.size; step++) {
    if (step >= limit) return { board: null, weight };
    const block = hardest(board, waiting, weight, random);
    const { start, ids } = cheapest(board, block, weight, recent, step, random);
    for (const id of ids) {
      board.remove(board.byId.get(id));
      waiting.add(id);
      weight.set(id, weight.get(id) + 1);
    }
    board.place(block, start);
    recent.set(`${block.id}@${start}`, step);
    waiting.delete(block.id);
  }
  return { board, weight };
}

/** Purpose: put blocks back where an earlier timetable had them, where that still works. Output: blocks without a place. */
function placeEarlier(board, from) {
  const earlier = [...from];
  const take = (block) => {
    const at = earlier.findIndex((e) => e.lesson === block.lesson && e.length === block.length && (block.fixed === null || e.start === block.fixed));
    return at < 0 ? null : earlier.splice(at, 1)[0].start;
  };
  const pinnedFirst = [...board.school.blocks].sort((a, b) => (a.fixed === null) - (b.fixed === null));
  return pinnedFirst.filter((block) => {
    const start = take(block);
    if (start === null || !board.domains.get(block.id).includes(start) || !board.isFree(block, start)) return true;
    board.place(block, start);
    return false;
  });
}

/** Purpose: the waiting block with the fewest free places for its importance. Looks at a sample when many wait. */
function hardest(board, waiting, weight, random) {
  const all = [...waiting];
  const sample = all.length <= 12 ? all : Array.from({ length: 12 }, () => random.pick(all));
  let best = null;
  for (const id of sample) {
    const block = board.byId.get(id);
    const free = board.domains.get(id).filter((s) => board.isFree(block, s)).length;
    const score = (free + 0.5) / (weight.get(id) * block.length);
    if (!best || score < best.score) best = { block, score };
  }
  return best.block;
}

const MEMORY = 40;

/** Purpose: the start that disturbs the least important blocks, avoiding places tried a moment ago. */
function cheapest(board, block, weight, recent, step, random) {
  let best = null;
  for (const start of board.domains.get(block.id)) {
    const ids = board.inTheWay(block, start);
    let cost = random.next() * 0.5;
    for (const id of ids) cost += weight.get(id);
    if (step - (recent.get(`${block.id}@${start}`) ?? -MEMORY) < MEMORY) cost += 20;
    if (!best || cost < best.cost) best = { start, ids, cost };
  }
  return best;
}
