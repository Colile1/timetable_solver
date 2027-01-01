/*
 * File: file.js
 * Purpose: Read a saved project and refuse anything that is not one, so a wrong or damaged file cannot break the app.
 * Author: Colile
 */
import { LIMITS } from '../model/validate.js';
import { emptyProject, tidyPins, VERSION, withIds } from './project.js';

export class FileError extends Error {}

const isText = (v) => typeof v === 'string';
const isNames = (v) => isText(v) || (Array.isArray(v) && v.every(isText));
const isCount = (v) => Number.isInteger(v) && v >= 0;
const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const listOf = (test) => (v) => Array.isArray(v) && v.every(test);
const mapOf = (test) => (v) => isPlain(v) && Object.values(v).every(test);
const isLesson = (l) => isPlain(l) && isText(l.subject) && isNames(l.class) && isNames(l.teacher) && isCount(l.count) && isCount(l.doubles ?? 0) && (l.room === null || l.room === undefined || isNames(l.room));
const isPin = (p) => isPlain(p) && isText(p.lesson) && isCount(p.start) && (p.length === 1 || p.length === 2);
const isRoom = (r) => isPlain(r) && isText(r.kind) && isCount(r.number);

const SHAPE = {
  name: isText,
  dayPeriods: (v) => listOf((n) => isCount(n) && n <= LIMITS.periods)(v) && v.length >= 1 && v.length <= LIMITS.days,
  breaks: listOf(isCount),
  early: listOf(isText),
  lessons: (v) => listOf(isLesson)(v) && v.length <= LIMITS.lessons,
  off: mapOf(listOf(isCount)),
  rooms: mapOf((n) => isCount(n) && n <= LIMITS.rooms),
  weights: (v) => isPlain(v) && ['gap', 'sameDay', 'late', 'run'].every((k) => Number.isFinite(v[k]) && v[k] >= 0),
  pins: listOf(isPin),
  timetable: (v) => v === null || listOf((e) => isPin(e) && listOf(isRoom)(e.rooms))(v),
  madeAt: (v) => v === null || isText(v),
};

/** Purpose: text to save. Input: project. */
export const writeProject = (project) => JSON.stringify(project, null, 1);

/**
 * Purpose: read a saved project.
 * Input: text of the file. Output: project. Raises: FileError that says what is wrong.
 */
export function readProject(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new FileError('This file is not a saved timetable project.'); }
  if (!isPlain(data) || !isCount(data.version) || !Array.isArray(data.lessons)) throw new FileError('This file is not a saved timetable project.');
  if (data.version > VERSION) throw new FileError('This file was saved by a newer version of the app. Reload the page and try again.');
  const project = emptyProject();
  for (const [key, fits] of Object.entries(SHAPE)) {
    if (data[key] === undefined) continue;
    if (!fits(data[key])) throw new FileError(`This file is damaged: "${key}" cannot be read.`);
    project[key] = data[key];
  }
  const ids = project.lessons.map((l) => l.id);
  if (ids.some((id) => !isText(id)) || new Set(ids).size !== ids.length) project.lessons = withIds(project.lessons);
  return tidyPins(project);
}
