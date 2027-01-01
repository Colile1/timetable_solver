/*
 * File: project.js
 * Purpose: What a user is working on: the lessons, the week, who is away, and the last timetable. Plain data that can be saved.
 * Author: Colile
 */
import { asList } from '../model/validate.js';

export const VERSION = 1;

/** Purpose: an empty project: five days of eight periods. */
export const emptyProject = () => ({
  version: VERSION, name: '', dayPeriods: [8, 8, 8, 8, 8], breaks: [], early: [], lessons: [], off: {}, rooms: {},
  weights: { gap: 1, sameDay: 3, late: 0.5, run: 2 }, pins: [], timetable: null, madeAt: null,
});

const unique = (list) => [...new Set(list)].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
export const teachersOf = (project) => unique(project.lessons.flatMap((l) => asList(l.teacher)));
export const classesOf = (project) => unique(project.lessons.flatMap((l) => asList(l.class)));
export const roomKindsOf = (project) => unique(project.lessons.flatMap((l) => asList(l.room)));
export const subjectsOf = (project) => unique(project.lessons.map((l) => l.subject));
export const periodsOf = (project) => Math.max(0, ...project.dayPeriods);

/** Purpose: give each lesson a readable name that no other lesson has. Inputs: lessons, names already taken. */
export function withIds(lessons, taken = []) {
  const used = new Set(taken);
  return lessons.map((lesson) => {
    const base = `${asList(lesson.class).join('+')} ${lesson.subject}`;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base} (${n})`;
    used.add(id);
    return { ...lesson, id };
  });
}

/** Purpose: the school description that the solver takes. Classes and teachers follow from the lessons. */
export function toSchool(project) {
  const rooms = Object.fromEntries(roomKindsOf(project).map((kind) => [kind, project.rooms[kind] ?? 1]));
  return {
    days: project.dayPeriods.length, periods: periodsOf(project), dayPeriods: project.dayPeriods, breaks: project.breaks, early: project.early,
    teachers: teachersOf(project).map((id) => ({ id, off: project.off[id] ?? [] })), classes: classesOf(project), rooms, lessons: project.lessons, pins: project.pins,
  };
}

/** Purpose: drop pins that no longer belong to a lesson. Output: project. */
export function tidyPins(project) {
  const left = new Map(project.lessons.flatMap((l) => [[`${l.id}|2`, l.doubles ?? 0], [`${l.id}|1`, l.count - 2 * (l.doubles ?? 0)]]));
  const pins = project.pins.filter(({ lesson, length }) => {
    const key = `${lesson}|${length}`;
    left.set(key, (left.get(key) ?? 0) - 1);
    return left.get(key) >= 0;
  });
  return { ...project, pins };
}

/** Purpose: replace all lessons, as after an import. The old timetable and pins no longer apply. */
export const replaceLessons = (project, lessons) => ({ ...project, lessons: withIds(lessons), pins: [], timetable: null, madeAt: null });

/**
 * Purpose: add, change or remove one lesson. The timetable is kept, so it can be repaired with few changes.
 * Inputs: project, id of the lesson to change or null to add, lesson or null to remove. Output: project.
 */
export function editLesson(project, id, lesson) {
  const others = project.lessons.filter((l) => l.id !== id).map((l) => l.id);
  const [changed] = lesson ? withIds([lesson], others) : [null];
  const lessons = id === null ? [...project.lessons, changed] : project.lessons.flatMap((l) => (l.id === id ? changed ?? [] : l));
  const rename = (list) => list.map((e) => (changed && e.lesson === id ? { ...e, lesson: changed.id } : e)).filter((e) => changed || e.lesson !== id);
  return tidyPins({ ...project, lessons, pins: rename(project.pins), timetable: project.timetable && rename(project.timetable) });
}

/** Purpose: change the length of the days, moving absences and pins to their new slot numbers. The timetable is dropped. */
export function changeWeek(project, dayPeriods) {
  const [from, to] = [periodsOf(project), Math.max(0, ...dayPeriods)];
  const move = (slot) => {
    const [day, period] = [Math.floor(slot / from), slot % from];
    return period < (dayPeriods[day] ?? 0) ? day * to + period : null;
  };
  const off = Object.fromEntries(Object.entries(project.off).map(([id, slots]) => [id, slots.map(move).filter((s) => s !== null)]));
  const pins = project.pins.map((p) => ({ ...p, start: move(p.start) })).filter((p) => p.start !== null);
  return { ...project, dayPeriods, breaks: project.breaks.filter((b) => b < to), off, pins, timetable: null, madeAt: null };
}
