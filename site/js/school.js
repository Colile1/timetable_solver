/*
 * File: school.js
 * Purpose: Week and people page: days, breaks, rooms and wishes. The absences are in away.js.
 * Author: Colile
 */
import { dayName } from '../engine/model/checker.js';
import { changeWeek, periodsOf, roomKindsOf, subjectsOf } from '../engine/project/project.js';
import { showAway } from './away.js';
import { byId, el, fill } from './dom.js';
import { loadOrEmpty, onOtherTab, update } from './store.js';

const MOST_PERIODS = 16;
const STRENGTHS = [['0', 'Ignore'], ['0.5', 'A little'], ['1', 'Normal'], ['2', 'More'], ['3', 'Strong'], ['8', 'Very strong']];
const WISHES = [['gap', 'Few gaps in a teacher\'s day'], ['sameDay', 'A subject once a day for a class'], ['run', 'At most five lessons in a row for a teacher'], ['late', 'Demanding subjects not in the last period']];

/** Purpose: run an action, show the page again, and show the reason if it fails. */
const attempt = (action) => { try { fill(byId('banner')); action(); show(); } catch (error) { showBanner(byId('banner'), error.message, 'error'); } };
const group = (id, label, control) => el('div', { class: 'field-group' }, el('label', { for: id }, label), control);
const options = (pairs, chosen) => pairs.map(([value, text]) => el('option', { value, selected: value === String(chosen) }, text));

/** Purpose: save another length of the days. Asks first, because the timetable no longer fits. */
function setWeek(dayPeriods) {
  attempt(() => {
    if (loadOrEmpty().timetable && !window.confirm('The current timetable no longer fits another week and will be removed. Go on?')) return;
    update((p) => changeWeek(p, dayPeriods));
  });
}

function showDays({ dayPeriods }) {
  const count = el('select', { id: 'day-count', onchange: (e) => setWeek(Array.from({ length: Number(e.target.value) }, (_, d) => dayPeriods[d] ?? dayPeriods[0])) }, options([1, 2, 3, 4, 5, 6, 7].map((n) => [String(n), `${n} ${n === 1 ? 'day' : 'days'}`]), dayPeriods.length));
  const days = dayPeriods.map((n, d) => group(`day-${d}`, dayName(d), el('input', { type: 'number', id: `day-${d}`, min: d ? 0 : 1, max: MOST_PERIODS, value: n, onchange: (e) => {
    const value = Math.min(MOST_PERIODS, Math.max(d ? 0 : 1, Math.round(Number(e.target.value) || 0)));
    setWeek(dayPeriods.map((old, i) => (i === d ? value : old)));
  } })));
  fill(byId('days'), group('day-count', 'Days in the week', count), days);
}

/** Purpose: a list of checkboxes that are kept as an array. Inputs: element, [[value, text]], key of the project. */
function showChecks(node, pairs, key, project) {
  fill(node, pairs.map(([value, text]) => el('label', { class: 'checkbox-item' }, el('input', { type: 'checkbox', checked: project[key].includes(value), onchange: (e) => attempt(() => update((p) => ({ ...p, [key]: e.target.checked ? [...p[key], value] : p[key].filter((v) => v !== value) }))) }), text)));
  if (!pairs.length) fill(node, el('p', { class: 'hint' }, 'Bring in the lessons first.'));
}

function showRooms(project) {
  const kinds = roomKindsOf(project);
  const box = (kind, i) => group(`room-${i}`, kind, el('input', { type: 'number', id: `room-${i}`, min: 0, max: 200, value: project.rooms[kind] ?? 1, onchange: (e) => attempt(() => update((p) => ({ ...p, rooms: { ...p.rooms, [kind]: Math.min(200, Math.max(0, Math.round(Number(e.target.value) || 0))) } }))) }));
  fill(byId('rooms'), kinds.length ? kinds.map(box) : el('p', { class: 'hint' }, 'No lesson asks for a special room.'));
}

function showWishes({ weights }) {
  fill(byId('wishes'), WISHES.map(([key, label]) => el('div', { class: 'field-row' }, el('label', { for: `wish-${key}` }, label),
    el('select', { id: `wish-${key}`, onchange: (e) => attempt(() => update((p) => ({ ...p, weights: { ...p.weights, [key]: Number(e.target.value) } }))) }, options(STRENGTHS, weights[key])))));
}

/** Purpose: show everything from the saved project, and keep the focus where it was. */
function show() {
  const project = loadOrEmpty();
  const focus = document.activeElement?.id;
  showDays(project);
  showChecks(byId('breaks'), Array.from({ length: Math.max(0, periodsOf(project) - 1) }, (_, p) => [p + 1, `Period ${p + 1}`]), 'breaks', project);
  showChecks(byId('early'), subjectsOf(project).map((s) => [s, s]), 'early', project);
  showRooms(project);
  showWishes(project);
  showAway(byId('away'), project, (off) => attempt(() => update((p) => ({ ...p, off: { ...p.off, ...off } }))));
  if (focus) byId(focus)?.focus();
}

document.addEventListener('DOMContentLoaded', () => { onOtherTab(() => attempt(() => {})); attempt(() => {}); });
