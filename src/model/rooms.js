/*
 * File: rooms.js
 * Purpose: Give each block its room numbers. The solver already made sure that enough rooms are free.
 * Author: Colile
 */

/**
 * Purpose: hand out rooms in order of starting time.
 * Inputs: room counts { kind: count }, placed [{ lesson, start, length, needs: [[kind, count]] }].
 * Output: timetable entries [{ lesson, start, length, rooms: [{ kind, number }] }] in order of starting time.
 */
export function giveRooms(counts, placed) {
  const freeFrom = new Map(Object.entries(counts).map(([kind, count]) => [kind, Array(count).fill(0)]));
  return [...placed].sort((a, b) => a.start - b.start).map(({ lesson, start, length, needs }) => {
    const rooms = needs.flatMap(([kind, count]) => Array.from({ length: count }, () => {
      const list = freeFrom.get(kind);
      const at = list.findIndex((from) => from <= start);
      list[at] = start + length;
      return { kind, number: at + 1 };
    }));
    return { lesson, start, length, rooms };
  });
}
