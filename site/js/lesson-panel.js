/*
 * File: lesson-panel.js
 * Purpose: What can be done with the chosen lesson: pin it, move it to a free place, or force it somewhere and repair the rest.
 * Author: Colile
 */
import { moveTo, placesFor } from '../engine/edit/moves.js';
import { slotName } from '../engine/model/checker.js';
import { el, fill } from './dom.js';

const same = (a, b) => a.lesson === b.lesson && a.start === b.start && a.length === b.length;
const pinOf = ({ lesson, start, length }) => ({ lesson, start, length });

/** Purpose: take out one pin. */
const without = (pins, entry) => pins.filter((p) => !same(p, entry));

/** Purpose: the control that puts a lesson in a taken place and repairs the rest. */
function forceControl(school, project, entry, places, index, force) {
  const taken = places.filter((p) => p.reasons.length && !p.reasons.some((r) => r.endsWith('is not available')));
  if (!taken.length) return null;
  const pick = el('select', { id: 'force' }, taken.map((p) => el('option', { value: p.start }, `${slotName(school, p.start)} (${p.reasons[0]})`)));
  const go = () => force([...without(project.pins, entry), { ...pinOf(entry), start: Number(pick.value) }], index);
  return el('div', { class: 'shared-settings' }, el('div', { class: 'field-group' }, el('label', { for: 'force' }, 'Or pin it to a taken place'), pick),
    el('button', { type: 'button', class: 'btn-secondary', onclick: go }, 'Move it and repair the rest'));
}

/**
 * Purpose: show the panel.
 * Inputs: element; { school, project, index of the chosen entry or null }; actions { choose(index), keep(change, text, id to focus), force(pins, index) }.
 * Output: what weekTable needs to draw the week: { chosen, places, choose, move }.
 */
export function showPanel(node, { school, project, index }, { choose, keep, force }) {
  const { timetable, pins } = project;
  const entry = timetable[index];
  if (!entry) { fill(node); return { chosen: null, places: null, choose }; }
  const places = placesFor(school, timetable, index);
  const pinned = pins.some((p) => same(p, entry));
  const free = places.filter((p) => !p.reasons.length).length;
  const where = slotName(school, entry.start);
  const pin = () => keep((p) => ({ ...p, pins: pinned ? without(p.pins, entry) : [...p.pins, pinOf(entry)] }), pinned ? `${entry.lesson} may move again.` : `${entry.lesson} is pinned to ${where}.`, `cell-${entry.start}`);
  const move = (start) => keep((p) => ({ ...p, timetable: moveTo(school, timetable, index, start), pins: pinned ? [...without(p.pins, entry), { ...pinOf(entry), start }] : p.pins }), `${entry.lesson} moved to ${slotName(school, start)}. No firm rule is broken.`, `cell-${start}`);
  fill(node, el('div', { class: 'banner banner-info' }, `${entry.lesson}, ${where}${entry.length === 2 ? ' (double period)' : ''}. `, free ? `It can move to ${free} other ${free === 1 ? 'place' : 'places'}, marked "Move here".` : 'It has no free place to move to.'),
    el('div', { class: 'actions' }, el('button', { type: 'button', class: 'btn-secondary', onclick: pin }, pinned ? 'Remove the pin' : 'Pin it here'), el('button', { type: 'button', class: 'btn-link', onclick: () => choose(index) }, 'Close')),
    forceControl(school, project, entry, places, index, force));
  return { chosen: index, places: new Map(places.map((p) => [p.start, p.reasons])), choose, move };
}
