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
    this.rooms = new Map(Object.keys(school.rooms).map((kind) => [kind, Array.from({ length: school.slots }, () => new Map())]));
    this.rows = new Map(school.blocks.map((b) => [b.id, [...b.classes.map((c) => this.classes.get(c)), ...b.teachers.map((t) => this.teachers.get(t))]]));
  }

  place(block, start) {
    this.starts.set(block.id, start);
    for (let s = start; s < start + block.length; s++) {
      for (const row of this.rows.get(block.id)) row[s] = block.id;
      for (const [kind, count] of block.rooms) this.rooms.get(kind)[s].set(block.id, count);
    }
  }

  remove(block) {
    const start = this.starts.get(block.id);
    this.starts.delete(block.id);
    for (let s = start; s < start + block.length; s++) {
      for (const row of this.rows.get(block.id)) row[s] = null;
      for (const [kind] of block.rooms) this.rooms.get(kind)[s].delete(block.id);
    }
  }

  /** Purpose: blocks that would have to move for this one to start here. Output: Set of block ids. */
  inTheWay(block, start) {
    const ids = new Set();
    for (let s = start; s < start + block.length; s++) {
      for (const row of this.rows.get(block.id)) if (row[s] && row[s] !== block.id) ids.add(row[s]);
      for (const [kind, count] of block.rooms) {
        let spare = this.school.rooms[kind] - count;
        const using = [];
        for (const [id, n] of this.rooms.get(kind)[s]) if (id !== block.id && !ids.has(id)) { spare -= n; using.push([id, n]); }
        for (const [id, n] of using) { if (spare >= 0) break; ids.add(id); spare += n; }
      }
    }
    return ids;
  }

  isFree(block, start) { return this.inTheWay(block, start).size === 0; }

  /** Purpose: the placed blocks in the form that giveRooms takes. */
  placed() {
    return this.school.blocks.map((b) => ({ lesson: b.lesson, start: this.starts.get(b.id), length: b.length, needs: b.rooms }));
  }
}
