/*
 * File: rooms.js
 * Purpose: Give each block a room number. The solver already made sure that enough rooms are free.
 * Author: Colile
 */

/** Purpose: hand out rooms in order of starting time. Inputs: school, starts (Map of block id to slot). Output: timetable entries. */
export function giveRooms(school, starts) {
  const freeFrom = new Map(Object.entries(school.rooms).map(([kind, count]) => [kind, Array(count).fill(0)]));
  return school.blocks.map((block) => ({ block, start: starts.get(block.id) })).sort((a, b) => a.start - b.start).map(({ block, start }) => {
    let room = null;
    if (block.room) {
      const rooms = freeFrom.get(block.room);
      const at = rooms.findIndex((from) => from <= start);
      rooms[at] = start + block.length;
      room = at + 1;
    }
    return { lesson: block.lesson, start, length: block.length, room };
  });
}
