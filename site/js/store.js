/*
 * File: store.js
 * Purpose: Keep the project in this browser. Every change starts from what is saved, so two tabs do not undo each other.
 * Author: Colile
 */
import { readProject, writeProject } from '../engine/project/file.js';
import { emptyProject } from '../engine/project/project.js';

const KEY = 'timetable-solver/project';

/** Purpose: the saved project, or null. Raises: FileError when what is saved is damaged. */
export function load() {
  const text = localStorage.getItem(KEY);
  return text === null ? null : readProject(text);
}

/** Purpose: the saved project, or an empty one. */
export const loadOrEmpty = () => load() ?? emptyProject();

/** Purpose: save a project. Output: the project. Raises: Error when the browser has no room or does not allow it. */
export function save(project) {
  try { localStorage.setItem(KEY, writeProject(project)); } catch { throw new Error('The browser could not save this. Save your work to a file, and check that the browser allows sites to store data.'); }
  return project;
}

/** Purpose: change the saved project. Input: change(project) gives the new one. Output: the new project. */
export const update = (change) => save(change(loadOrEmpty()));

export const remove = () => localStorage.removeItem(KEY);

/** Purpose: run again when another tab changes the project. */
export const onOtherTab = (run) => window.addEventListener('storage', (e) => { if (e.key === KEY) run(); });

/** Purpose: ask before something is lost. Output: true when it may go on. */
export function mayReplace(what) {
  let project;
  try { project = load(); } catch { return true; }
  if (!project?.lessons.length) return true;
  return window.confirm(`${what} Save to a file first if you want to keep it. Go on?`);
}
