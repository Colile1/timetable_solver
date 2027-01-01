/*
 * File: away.js
 * Purpose: The week of one teacher, in which periods and whole days can be switched between here and away.
 * Author: Colile
 */
import { isOpen } from '../engine/model/week.js';
import { dayTitles } from '../engine/report/week-view.js';
import { teachersOf, toSchool } from '../engine/project/project.js';
import { el, fill } from './dom.js';

let chosen = null;

/**
 * Purpose: show the absences.
 * Inputs: element, project, save({ teacher: slots }). Output: none.
 */
export function showAway(node, project, save) {
  const teachers = teachersOf(project);
  if (!teachers.length) { fill(node, el('p', { class: 'hint' }, 'Bring in the lessons first. The teachers come from there.')); return; }
  if (!teachers.includes(chosen)) chosen = teachers[0];
  const school = toSchool(project);
  const off = new Set(project.off[chosen] ?? []);
  const label = (t) => `${t}${project.off[t]?.length ? ` (away ${project.off[t].length})` : ''}`;
  const pick = el('select', { id: 'teacher', onchange: (e) => { chosen = e.target.value; showAway(node, project, save); } }, teachers.map((t) => el('option', { value: t, selected: t === chosen }, label(t))));
  const switchAll = (slots) => {
    const away = slots.every((s) => off.has(s));
    for (const s of slots) if (away) off.delete(s); else off.add(s);
    save({ [chosen]: [...off].sort((a, b) => a - b) });
  };
  const days = dayTitles(school);
  const slotsOf = (d) => Array.from({ length: days[d].length }, (_, p) => d * school.periods + p);
  const head = days.map(({ name }, d) => el('th', { scope: 'col' }, el('button', { type: 'button', class: 'btn-link', id: `away-day-${d}`, 'aria-label': `Switch the whole of ${name}`, onclick: () => switchAll(slotsOf(d)) }, name)));
  const cell = (d, p) => {
    const slot = d * school.periods + p;
    if (!isOpen(school, slot)) return el('td', { class: 'closed' });
    const away = off.has(slot);
    return el('td', {}, el('button', { type: 'button', id: `away-${slot}`, class: `cell-button${away ? ' away' : ''}`, 'aria-pressed': String(away), 'aria-label': `${days[d].name} period ${p + 1}: ${away ? 'away' : 'here'}`, onclick: () => switchAll([slot]) }, away ? 'Away' : 'Here'));
  };
  const rows = Array.from({ length: school.periods }, (_, p) => el('tr', { class: school.breaks.includes(p) && 'after-break' }, el('th', { scope: 'row' }, String(p + 1)), days.map((_, d) => cell(d, p))));
  fill(node, el('div', { class: 'shared-settings' }, el('div', { class: 'field-group' }, el('label', { for: 'teacher' }, 'Teacher'), pick)),
    el('div', { class: 'grid-scroll' }, el('table', { class: 'week-grid' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Period'), head)), el('tbody', {}, rows))));
}
