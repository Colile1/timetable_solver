/*
 * File: start.js
 * Purpose: Start page: open the sample, a saved file or an empty school, and show what is saved here.
 * Author: Colile
 */
import { readProject, writeProject } from '../engine/project/file.js';
import { classesOf, emptyProject, replaceLessons, teachersOf } from '../engine/project/project.js';
import { sampleProject } from '../engine/project/sample-school.js';
import { byId, download, fileName, fill, onFile, stat } from './dom.js';
import { load, mayReplace, onOtherTab, remove, save, update } from './store.js';

const REPLACES = 'This replaces the school saved in this browser.';
const fail = (error) => showBanner(byId('banner'), error.message, 'error');

/** Purpose: run an action and show the reason if it fails. */
const attempt = (action) => () => { try { action(); } catch (error) { fail(error); } };

function openSample() {
  if (!mayReplace(REPLACES)) return;
  const sample = sampleProject();
  save(replaceLessons({ ...emptyProject(), ...sample }, sample.lessons));
  location.href = 'timetable.html';
}

function startOwn() {
  if (!mayReplace(REPLACES)) return;
  save(emptyProject());
  location.href = 'lessons.html';
}

function openFile(text) {
  const project = readProject(text);
  if (!mayReplace(REPLACES)) return;
  save(project);
  show();
  showBanner(byId('banner'), 'The file is open.', 'info');
}

/** Purpose: show the saved school, or hide the card when there is none. */
function show() {
  const project = load();
  byId('current').hidden = !project;
  if (!project) return;
  byId('name').value = project.name;
  fill(byId('facts'), stat(project.lessons.length, 'Lessons'), stat(classesOf(project).length, 'Classes'), stat(teachersOf(project).length, 'Teachers'), stat(project.timetable ? 'Yes' : 'Not yet', 'Timetable made'));
}

function main() {
  byId('sample').addEventListener('click', attempt(openSample));
  byId('own').addEventListener('click', attempt(startOwn));
  onFile(byId('open'), byId('file'), (text) => attempt(() => openFile(text))(), (message) => fail({ message }));
  byId('name').addEventListener('change', attempt(() => update((p) => ({ ...p, name: byId('name').value.trim() }))));
  byId('save').addEventListener('click', attempt(() => { const p = load(); download(fileName(p.name, 'timetable.json'), writeProject(p), 'application/json'); }));
  byId('clear').addEventListener('click', () => { if (window.confirm('Remove this school from the browser? This cannot be undone.')) { remove(); show(); } });
  onOtherTab(attempt(show));
  attempt(show)();
}

document.addEventListener('DOMContentLoaded', main);
