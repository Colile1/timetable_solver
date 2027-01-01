/*
 * File: lessons.js
 * Purpose: Lessons page: import a table, and add, change or remove one lesson.
 * Author: Colile
 */
import { readLessons, readNames, writeLessons, writeNames } from '../engine/io/lessons-table.js';
import { editLesson, replaceLessons, roomKindsOf, subjectsOf, teachersOf } from '../engine/project/project.js';
import { byId, download, el, fileName, fill, onFile, showList } from './dom.js';
import { loadOrEmpty, mayReplace, onOtherTab, update } from './store.js';

const EXAMPLE = 'Class,Subject,Teacher,Periods,Doubles,Room\n8A,Mathematics,Naidoo,5,1,\n8A,English,Botha,5,0,\n8A,Natural Sciences,Khumalo,4,1,laboratory\n8B,Mathematics,Naidoo,5,1,\n8B,English,Botha,5,0,\n8B,Natural Sciences,Khumalo,4,1,laboratory\n';
let editing = null;

/** Purpose: read the pasted table; keep nothing unless every row is right. */
function importTable() {
  const { lessons, mistakes } = readLessons(byId('paste').value);
  if (mistakes.length) { showList(byId('banner'), 'Nothing was brought in yet. Correct this first:', mistakes); return; }
  if (!mayReplace('This replaces the lessons and the timetable saved in this browser.')) return;
  update((p) => replaceLessons(p, lessons));
  byId('paste').value = '';
  showBanner(byId('banner'), `${lessons.length} lessons were brought in. Next: check the week, rooms and absences under Week and people.`, 'info');
  stopEditing();
  show();
}

/** Purpose: the lesson in the form, or a message about what is wrong. Output: { lesson } or { mistake }. */
function readForm() {
  const value = (name) => byId(`f-${name}`).value.trim();
  const lesson = { class: readNames(value('class')), subject: value('subject'), teacher: readNames(value('teacher')), count: Number(value('count')), doubles: Number(value('doubles')), room: readNames(value('room')) || null };
  if (!lesson.class || !lesson.subject || !lesson.teacher) return { mistake: 'Fill in the class, subject and teacher.' };
  if (lesson.doubles * 2 > lesson.count) return { mistake: `${lesson.count} periods are too few for ${lesson.doubles} double periods.` };
  return { lesson };
}

function saveForm(event) {
  event.preventDefault();
  const { lesson, mistake } = readForm();
  if (mistake) { showBanner(byId('form-banner'), mistake, 'error'); return; }
  update((p) => editLesson(p, editing, lesson));
  showBanner(byId('form-banner'), editing ? 'The lesson was changed.' : 'The lesson was added.', 'info');
  stopEditing();
  show();
}

/** Purpose: put a lesson in the form. */
function edit(lesson) {
  editing = lesson.id;
  const values = { class: writeNames(lesson.class), subject: lesson.subject, teacher: writeNames(lesson.teacher), count: lesson.count, doubles: lesson.doubles ?? 0, room: writeNames(lesson.room) };
  for (const [name, value] of Object.entries(values)) byId(`f-${name}`).value = value;
  byId('form-title').textContent = `Change ${lesson.id}`;
  byId('f-save').textContent = 'Save changes';
  byId('f-cancel').hidden = false;
  fill(byId('form-banner'));
  byId('f-class').focus();
}

function stopEditing() {
  editing = null;
  byId('form').reset();
  byId('form-title').textContent = 'Add a lesson';
  byId('f-save').textContent = 'Add lesson';
  byId('f-cancel').hidden = true;
}

function removeLesson(lesson) {
  if (!window.confirm(`Remove ${lesson.id}?`)) return;
  update((p) => editLesson(p, lesson.id, null));
  if (editing === lesson.id) stopEditing();
  show();
}

/** Purpose: one row of the list. */
function row(lesson) {
  const button = (text, run) => el('button', { type: 'button', class: 'btn-link', 'aria-label': `${text} ${lesson.id}`, onclick: () => run(lesson) }, text);
  const cells = [writeNames(lesson.class), lesson.subject, writeNames(lesson.teacher), String(lesson.count), String(lesson.doubles ?? 0), writeNames(lesson.room) || '-'];
  return el('tr', {}, cells.map((c) => el('td', {}, c)), el('td', {}, button('Change', edit), ' ', button('Remove', removeLesson)));
}

/** Purpose: show the saved lessons that match the filter. */
function show() {
  const project = loadOrEmpty();
  const wanted = byId('filter').value.trim().toLowerCase();
  const shown = project.lessons.filter((l) => [writeNames(l.class), l.subject, writeNames(l.teacher), writeNames(l.room)].join(' ').toLowerCase().includes(wanted));
  const periods = project.lessons.reduce((sum, l) => sum + l.count, 0);
  byId('summary').textContent = project.lessons.length ? `${shown.length} of ${project.lessons.length} lessons shown. Together all lessons take ${periods} periods a week.` : 'No lessons yet. Bring them in or add one above.';
  const heads = ['Class', 'Subject', 'Teacher', 'Periods', 'Doubles', 'Room', 'Actions'];
  fill(byId('list'), shown.length && el('table', { class: 'data-table plain-head' }, el('thead', {}, el('tr', {}, heads.map((h) => el('th', { scope: 'col' }, h)))), el('tbody', {}, shown.map(row))));
  byId('download').hidden = !project.lessons.length;
  for (const [id, names] of [['subjects', subjectsOf(project)], ['teachers', teachersOf(project)], ['rooms', roomKindsOf(project)]]) fill(byId(id), names.map((value) => el('option', { value })));
}

/** Purpose: run an action and show the reason if it fails. */
const attempt = (action, where = 'banner') => (event) => { try { action(event); } catch (error) { showBanner(byId(where), error.message, 'error'); } };

function main() {
  byId('import').addEventListener('click', attempt(importTable));
  byId('example').addEventListener('click', () => { byId('paste').value = EXAMPLE; });
  onFile(byId('open'), byId('file'), (text) => { byId('paste').value = text.replace(/^\uFEFF/, ''); attempt(importTable)(); }, (message) => showBanner(byId('banner'), message, 'error'));
  byId('form').addEventListener('submit', attempt(saveForm, 'form-banner'));
  byId('f-cancel').addEventListener('click', stopEditing);
  byId('filter').addEventListener('input', attempt(show));
  byId('download').addEventListener('click', attempt(() => { const p = loadOrEmpty(); download(fileName(p.name, 'lessons.csv'), writeLessons(p.lessons), 'text/csv'); }));
  onOtherTab(attempt(show));
  attempt(show)();
}

document.addEventListener('DOMContentLoaded', main);
