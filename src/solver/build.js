/*
 * File: build.js
 * Purpose: Find a timetable that keeps every firm rule. Places the hardest block first; when it does not fit,
 *          it moves the blocks that are in the way, and remembers which ones keep causing trouble.
 * Author: Colile
 */
import { Board } from './board.js';

/**
 * Purpose: build a timetable.
 * Inputs: prepared school, random source, limit on steps. Output: Board, or null when none was found in time.
 */
export function build(school, random, limit = 60000) {
  const board = new Board(school);
  const weight = new Map(school.blocks.map((b) => [b.id, 1]));
  const waiting = new Set(school.blocks.map((b) => b.id));
  const recent = new Map();
  if ([...board.domains.values()].some((starts) => !starts.length)) return null;

  for (let step = 0; waiting.size; step++) {
    if (step >= limit) return null;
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
  return board;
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
