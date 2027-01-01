/*
 * File: week-table.js
 * Purpose: Draw one week, for the screen (lessons can be chosen and moved) or for paper.
 * Author: Colile
 */
import { asList } from '../engine/model/validate.js';
import { dayTitles, roomText, weekOf } from '../engine/report/week-view.js';
import { el } from './dom.js';

/** Purpose: the lines in a cell. What the week is about is left out. Output: texts. */
function linesOf(school, view, { lesson, entry }) {
  const who = { class: asList(lesson.class).join(' + '), teacher: asList(lesson.teacher).join(' + '), room: entry.rooms.map((r) => roomText(school, r)).join(' + ') };
  const shown = { class: ['teacher', 'room'], teacher: ['class', 'room'], room: ['class', 'teacher'] }[view];
  const shared = view === 'class' && asList(lesson.class).length > 1 ? [who.class] : [];
  return [lesson.subject, ...shared, ...shown.map((k) => who[k])].filter(Boolean);
}

const isPinned = (school, entry) => school.pins.some((p) => p.lesson === entry.lesson && p.start === entry.start && p.length === entry.length);

/** Purpose: a cell on the screen. "ui" holds { chosen, places: Map of start to reasons, choose(index), move(start) }. */
function liveCell(school, view, cell, ui) {
  if (cell.state === 'busy') {
    const [first, ...rest] = linesOf(school, view, cell);
    if (isPinned(school, cell.entry)) rest.push('Pinned');
    return el('button', { type: 'button', class: 'cell-button', id: `cell-${cell.slot}`, 'aria-pressed': String(cell.index === ui.chosen), onclick: () => ui.choose(cell.index) }, first, rest.map((t) => el('span', { class: 'sub' }, t)));
  }
  const reasons = ui.places?.get(cell.slot);
  if (reasons && !reasons.length) return el('button', { type: 'button', class: 'cell-button target', onclick: () => ui.move(cell.slot) }, 'Move here');
  if (reasons) return el('span', { class: 'note' }, reasons.slice(0, 2).join('; '));
  return cell.state === 'away' ? el('span', { class: 'note' }, 'Away') : null;
}

/** Purpose: a cell on paper. */
function paperCell(school, view, cell) {
  if (cell.state !== 'busy') return null;
  return el('span', { class: 'note' }, linesOf(school, view, cell).map((t) => el('div', {}, t)));
}

/**
 * Purpose: the table of one week.
 * Inputs: school, timetable, view, name, caption, ui (left out for paper). Output: table element.
 */
export function weekTable(school, timetable, view, name, caption, ui = null) {
  const rows = weekOf(school, timetable, view, name).map((row, p) => el('tr', { class: school.breaks.includes(p) && 'after-break' }, el('th', { scope: 'row' }, String(p + 1)),
    row.map((cell) => el('td', { class: cell.state === 'closed' && 'closed' }, ui ? liveCell(school, view, cell, ui) : paperCell(school, view, cell)))));
  const head = el('tr', {}, el('th', { scope: 'col' }, 'Period'), dayTitles(school).map((d) => el('th', { scope: 'col' }, d.name)));
  return el('table', { class: 'week-grid' }, el('caption', {}, caption), el('thead', {}, head), el('tbody', {}, rows));
}
