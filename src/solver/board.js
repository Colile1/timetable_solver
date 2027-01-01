/*
 * File: board.js
 * Purpose: A timetable being built: who is busy when, and which blocks are in the way of another.
 * Author: Colile
 */
import { possibleStarts } from '../model/school.js';

export class Board {
  /** Input: prepared school. */
  constructor(school) {
    this.school = school;
    this.starts = new Map();
    this.domains = new Map(school.blocks.map((b) => [b.id, possibleStarts(school, b)]));
    this.byId = new Map(school.blocks.map((b) => [b.id, b]));
    const row = () => Array(school.slots).fill(null);
    this.classes = new Map(school.classes.map((c) => [c, row()]));
    this.teachers = new Map(school.teachers.map((t) => [t.id, row()]));
    this.rooms = new Map(Object.keys(school.rooms).map((kind) => [kind, Array.from({ length: school.slots }, () => new Set())]));
  }

  place(block, start) {
    this.starts.set(block.id, start);
    for (let s = start; s < start + block.length; s++) {
      this.classes.get(block.class)[s] = block.id;
      this.teachers.get(block.teacher)[s] = block.id;
      if (block.room) this.rooms.get(block.room)[s].add(block.id);
    }
  }

  remove(block) {
    const start = this.starts.get(block.id);
    this.starts.delete(block.id);
    for (let s = start; s < start + block.length; s++) {
      this.classes.get(block.class)[s] = null;
      this.teachers.get(block.teacher)[s] = null;
      if (block.room) this.rooms.get(block.room)[s].delete(block.id);
    }
  }

  /** Purpose: blocks that would have to move for this one to start here. Output: Set of block ids. */
  inTheWay(block, start) {
    const ids = new Set();
    for (let s = start; s < start + block.length; s++) {
      for (const row of [this.classes.get(block.class), this.teachers.get(block.teacher)]) if (row[s] && row[s] !== block.id) ids.add(row[s]);
      if (!block.room) continue;
      const using = [...this.rooms.get(block.room)[s]].filter((id) => id !== block.id);
      const spare = this.school.rooms[block.room] - using.filter((id) => !ids.has(id)).length;
      if (spare < 1) ids.add(using.find((id) => !ids.has(id)));
    }
    return ids;
  }

  isFree(block, start) { return this.inTheWay(block, start).size === 0; }
}
