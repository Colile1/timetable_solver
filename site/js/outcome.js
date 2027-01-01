/*
 * File: outcome.js
 * Purpose: Judge what the solver gave back, and say it in words.
 * Author: Colile
 */
import { countMoved } from '../engine/edit/moves.js';
import { toSchool } from '../engine/project/project.js';
import { quality, scoreOf } from '../engine/report/quality.js';
import { byId, el, fill } from './dom.js';

/** Purpose: show the one-sentence answer. Inputs: kind 'positive' | 'null' | 'unclear', text. */
export const say = (kind, text) => fill(byId('verdict'), el('p', { class: `verdict ${kind}` }, text));

/** Purpose: say why there is no timetable, and whether that is proven. */
export function showReasons({ reasons, certain }) {
  if (!certain) { say('unclear', `Not found. ${reasons[0]}`); return; }
  const list = reasons.filter((r) => !r.endsWith(':'));
  fill(byId('verdict'), el('p', { class: 'verdict unclear' }, 'No timetable is possible. This is proven. ', list.length > 1 ? 'These cannot all be kept, so change one of them:' : 'The reason:'), el('ul', { class: 'plain-list' }, list.map((r) => el('li', {}, r))),
    el('p', { class: 'hint' }, 'Change it under ', el('a', { href: 'lessons.html' }, 'Lessons'), ' or ', el('a', { href: 'school.html' }, 'Week and people'), '.'));
}

/** Purpose: keep a first timetable. */
export const made = () => ({ keep: true, kind: 'positive', text: 'The timetable is ready. No firm rule is broken. Choose a lesson in the week to move or pin it.' });

/** Purpose: judge a repair by how little it moved. */
export function repaired(result, project) {
  const moved = countMoved(project.timetable, result.timetable);
  return { keep: true, kind: 'positive', text: `Repaired. ${moved} of ${result.timetable.length} lessons are at a new time. No firm rule is broken.` };
}

/** Purpose: keep another timetable only if it scores better. */
export function betterOnly(result, project) {
  const school = toSchool(project);
  const score = (t) => scoreOf(quality(school, t), project.weights);
  const keep = score(result.timetable) < score(project.timetable);
  return { keep, kind: keep ? 'positive' : 'null', text: keep ? 'A better timetable was found. Undo brings the old one back.' : 'No better timetable was found this time. The current one was kept.' };
}
