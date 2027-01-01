/*
 * File: moves.js
 * Purpose: Move one lesson by hand: where it can go, what is in the way elsewhere, and the timetable after the move.
 * Author: Colile
 */
import { giveRooms } from '../model/rooms.js';
import { asList } from '../model/validate.js';
import { fitsWeek } from '../model/week.js';

const overlaps = (a, start, length) => a.start < start + length && start < a.start + a.length;
const needsOf = (lesson) => asList(lesson.room).reduce((map, kind) => map.set(kind, (map.get(kind) ?? 0) + 1), new Map());

/**
 * Purpose: every place in the week for one entry.
 * Inputs: school, timetable, index of the entry. Output: [{ start, reasons }] where no reasons means it can move there now.
 */
export function placesFor(school, timetable, index) {
  const entry = timetable[index];
  const lessons = new Map(school.lessons.map((l) => [l.id, l]));
  const lesson = lessons.get(entry.lesson);
  const [teachers, classes, needs] = [asList(lesson.teacher), asList(lesson.class), needsOf(lesson)];
  const places = [];
  for (let start = 0; start < school.days * school.periods; start++) {
    if (start === entry.start || !fitsWeek(school, start, entry.length)) continue;
    const others = timetable.filter((e, i) => i !== index && lessons.has(e.lesson) && overlaps(e, start, entry.length));
    const reasons = [];
    for (const t of teachers) {
      const off = school.teachers.find((x) => x.id === t)?.off ?? [];
      if (off.some((s) => s >= start && s < start + entry.length)) reasons.push(`${t} is not available`);
    }
    for (const other of others) {
      const l = lessons.get(other.lesson);
      for (const t of asList(l.teacher)) if (teachers.includes(t)) reasons.push(`${t} teaches ${l.id}`);
      for (const c of asList(l.class)) if (classes.includes(c)) reasons.push(`${c} has ${l.subject}`);
    }
    for (const [kind, count] of needs) if (fullest(others, kind, start, entry.length) + count > school.rooms[kind]) reasons.push(`no ${kind} is free`);
    places.push({ start, reasons: [...new Set(reasons)] });
  }
  return places;
}

/** Purpose: most rooms of a kind in use in any one period. */
const fullest = (others, kind, start, length) => Math.max(...Array.from({ length }, (_, k) => others.filter((e) => overlaps(e, start + k, 1)).flatMap((e) => e.rooms).filter((r) => r.kind === kind).length));

/**
 * Purpose: the timetable after moving one entry to a place without reasons against it. Other lessons keep their rooms
 *          unless no single room is free for the whole of a double period; then room numbers are given out again.
 * Inputs: school, timetable, index, start. Output: new timetable.
 */
export function moveTo(school, timetable, index, start) {
  const entry = timetable[index];
  const lesson = (id) => school.lessons.find((l) => l.id === id);
  const others = timetable.filter((e, i) => i !== index && overlaps(e, start, entry.length));
  const rooms = [...needsOf(lesson(entry.lesson))].flatMap(([kind, count]) => {
    const used = new Set(others.flatMap((e) => e.rooms).filter((r) => r.kind === kind).map((r) => r.number));
    return Array.from({ length: school.rooms[kind] }, (_, i) => i + 1).filter((n) => !used.has(n)).slice(0, count).map((number) => ({ kind, number }));
  });
  const moved = timetable.map((e, i) => (i === index ? { ...e, start, rooms } : e));
  if (rooms.length === entry.rooms.length) return moved;
  return giveRooms(school.rooms, moved.map((e) => ({ ...e, needs: [...needsOf(lesson(e.lesson))] })));
}

/** Purpose: how many entries of the new timetable were not at that time in the old one. Output: number. */
export function countMoved(before, after) {
  const key = (e) => `${e.lesson}|${e.start}|${e.length}`;
  const old = new Set(before.map(key));
  return after.filter((e) => !old.has(key(e))).length;
}
