/*
 * File: exact.js
 * Purpose: Prove whether a small set of rules can be met. Tries every option, but gives up on a branch as soon as
 *          some block has nowhere to go, or some teacher, class or room kind has too few places left.
 * Author: Colile
 */
import { Board } from '../solver/board.js';

/** Purpose: search completely. Inputs: prepared school, limit on steps, outOfTime() to stop early. Output: 'possible', 'impossible' or 'unknown'. */
export function prove(school, limit = 20000, outOfTime = () => false) {
  const board = new Board(school);
  let steps = 0;
  const groups = groupBlocks(school);

  const search = (left) => {
    if (!left.length) return 'possible';
    if (++steps > limit || outOfTime()) { steps = limit + 1; return 'unknown'; }
    const options = new Map(left.map((b) => [b.id, board.domains.get(b.id).filter((s) => board.isFree(b, s))]));
    if (!roomForAll(groups, board, options)) return 'impossible';
    const block = left.reduce((a, b) => (options.get(b.id).length < options.get(a.id).length ? b : a));
    let unsure = false;
    for (const start of options.get(block.id)) {
      board.place(block, start);
      const result = search(left.filter((b) => b !== block));
      board.remove(block);
      if (result === 'possible') return result;
      if (result === 'unknown') { unsure = true; if (steps > limit) break; }
    }
    return unsure ? 'unknown' : 'impossible';
  };
  return search(school.blocks);
}

/** Purpose: blocks that compete for the same teacher, class or kind of room. Output: [{ blocks, places, uses(block) }]. */
function groupBlocks(school) {
  const people = [...school.teachers.map((t) => school.blocks.filter((b) => b.teachers.includes(t.id))), ...school.classes.map((c) => school.blocks.filter((b) => b.classes.includes(c)))];
  const rooms = Object.entries(school.rooms).map(([kind, places]) => {
    const uses = (b) => b.rooms.find(([k]) => k === kind)?.[1] ?? 0;
    return { blocks: school.blocks.filter(uses), places, uses };
  });
  return [...people.map((blocks) => ({ blocks, places: 1, uses: () => 1 })), ...rooms].filter((g) => g.blocks.length);
}

/** Purpose: could every waiting block still fit, counting the slots its group can reach? Output: boolean. */
function roomForAll(groups, board, options) {
  for (const { blocks, places, uses } of groups) {
    const reach = new Set();
    let need = 0;
    for (const b of blocks) {
      if (board.starts.has(b.id)) continue;
      const starts = options.get(b.id);
      if (!starts.length) return false;
      need += b.length * uses(b);
      for (const s of starts) for (let k = 0; k < b.length; k++) reach.add(s + k);
    }
    if (need > reach.size * places) return false;
  }
  return true;
}
