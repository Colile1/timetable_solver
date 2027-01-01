/*
 * File: timetable.js
 * Purpose: Timetable page: make, repair, judge, print and download. Choosing and moving one lesson is in lesson-panel.js.
 * Author: Colile
 */
import { toCsv } from '../engine/io/table-text.js';
import { problems } from '../engine/model/checker.js';
import { mistakes } from '../engine/model/validate.js';
import { writeProject } from '../engine/project/file.js';
import { toSchool } from '../engine/project/project.js';
import { quality } from '../engine/report/quality.js';
import { longList, namesOf } from '../engine/report/week-view.js';
import { byId, download, el, fileName, fill, showList, stat } from './dom.js';
import { showPanel } from './lesson-panel.js';
import { betterOnly, made, repaired, say, showReasons } from './outcome.js';
import { solve } from './solve.js';
import { loadOrEmpty, onOtherTab, update } from './store.js';
import { weekTable } from './week-table.js';

const STEPS = 120000;
const PHASES = { placing: 'Placing the lessons', improving: 'Making the week nicer', explaining: 'Looking for the reason' };
const state = { chosen: null, previous: null, running: null };

/** Purpose: keep a new timetable, and remember the old one for undo. Input: change(project). */
function change(next) {
  const before = loadOrEmpty();
  update((p) => ({ ...next(p), madeAt: new Date().toISOString() }));
  state.previous = { timetable: before.timetable, pins: before.pins };
  state.chosen = null;
}

/**
 * Purpose: run the solver and show what came of it.
 * Inputs: options for the solver; accept(result, project) gives { keep, kind, text }; pins to use when they are not the saved ones.
 */
async function run(options, accept, pins = null) {
  const project = { ...loadOrEmpty(), ...(pins && { pins }) };
  const school = toSchool(project);
  const wrong = mistakes(school);
  if (wrong.length) { showList(byId('verdict'), 'Correct this before making the timetable:', wrong); return; }
  state.running = solve(school, { weights: project.weights, steps: STEPS, ...options }, showProgress);
  showProgress({ phase: 'placing' });
  showButtons(project);
  try {
    const result = await state.running.done;
    state.running = null;
    if (result?.timetable) {
      const { keep, kind, text } = accept(result, project);
      if (keep) change((p) => ({ ...p, pins: project.pins, timetable: result.timetable }));
      show();
      say(kind, text);
    } else {
      show();
      if (result) showReasons(result); else say('null', 'Stopped. Nothing was changed.');
    }
  } catch (error) {
    state.running = null;
    show();
    showList(byId('verdict'), 'The timetable could not be made:', error.list ?? [error.message]);
  }
}

function showProgress({ phase, done, steps }) {
  byId('progress-text').textContent = PHASES[phase];
  if (phase === 'improving') byId('bar').value = done / steps; else byId('bar').removeAttribute('value');
}

/** Purpose: show only the buttons that make sense now. */
function showButtons({ timetable }, broken = false) {
  const busy = state.running !== null;
  const visible = { make: !timetable, repair: timetable && broken, better: timetable && !broken, undo: state.previous, stop: false };
  for (const [id, wanted] of Object.entries(visible)) byId(id).hidden = busy ? id !== 'stop' : !wanted;
  byId('progress').hidden = !busy;
  byId('week-card').hidden = busy || !timetable;
  byId('load-card').hidden = busy || !timetable;
}

/** Purpose: headline numbers and the table of teachers. */
function showQuality(school, timetable) {
  const q = quality(school, timetable);
  fill(byId('facts'), stat(timetable.length, 'Lessons placed'), stat(q.gaps, 'Gaps in teachers\' days'), stat(q.tiring, 'Lessons after five in a row'), stat(q.repeats, 'Times a subject comes back on the same day'), stat(q.late, 'Demanding subjects in a last period'));
  fill(byId('load'), buildTable(q.teachers.map((t) => ({ Teacher: t.name, 'Periods a week': t.periods, 'Gaps a week': t.gaps, 'Longest run': t.longest }))));
}

/** Purpose: fill the list of names for the chosen kind of week, keeping the name if it is still there. */
function showNames(school) {
  const names = namesOf(school)[byId('view').value];
  const old = byId('name').value;
  fill(byId('name'), names.map((n) => el('option', { value: n, selected: n === old }, n)));
}

/** Purpose: show the week that is asked for, and what can be done with the chosen lesson. */
function showWeek() {
  const project = loadOrEmpty();
  const school = toSchool(project);
  const [view, name] = [byId('view').value, byId('name').value];
  const ui = showPanel(byId('chosen'), { school, project, index: state.chosen }, {
    choose: (index) => { const at = document.activeElement?.id; state.chosen = state.chosen === index ? null : index; showWeek(); byId(at)?.focus(); },
    keep: (next, text, focus) => { change(next); show(); showBanner(byId('chosen'), text, 'info'); byId(focus)?.focus(); },
    force: (pins, index) => run({ from: project.timetable.filter((_, i) => i !== index) }, repaired, pins),
  });
  fill(byId('week'), name ? weekTable(school, project.timetable, view, name, name, ui) : el('p', { class: 'hint' }, 'No lesson uses a special room.'));
}

/** Purpose: show everything from the saved project. */
function show() {
  const project = loadOrEmpty();
  const school = toSchool(project);
  const broken = project.timetable ? problems(school, project.timetable) : [];
  showButtons(project, broken.length > 0);
  byId('facts').hidden = !project.timetable;
  if (!project.lessons.length) { say('null', 'There are no lessons yet. Bring them in under Lessons, or try the sample school on the start page.'); byId('make').hidden = true; return; }
  if (!project.timetable) { say('null', `Ready to plan ${project.lessons.length} lessons for ${school.classes.length} classes and ${school.teachers.length} teachers.`); return; }
  if (broken.length) showList(byId('verdict'), 'The school was changed, and the timetable no longer fits:', broken);
  else say('positive', 'No firm rule is broken. Choose a lesson in the week to move or pin it.');
  showQuality(school, project.timetable);
  showNames(school);
  showWeek();
}

/** Purpose: print one week, or every week of the chosen kind. */
function print(names) {
  const project = loadOrEmpty();
  const school = toSchool(project);
  fill(byId('print-area'), names.map((n) => weekTable(school, project.timetable, byId('view').value, n, [project.name, n].filter(Boolean).join(': '))));
  window.print();
}

function undo() {
  const back = state.previous;
  update((p) => ({ ...p, ...back }));
  state.previous = null;
  state.chosen = null;
  show();
}

function main() {
  const on = (id, event, action) => byId(id).addEventListener(event, async () => { try { await action(); } catch (error) { showBanner(byId('verdict'), error.message, 'error'); } });
  on('make', 'click', () => run({}, made));
  on('repair', 'click', () => run({ from: loadOrEmpty().timetable }, repaired));
  on('better', 'click', () => run({ seed: Math.floor(Math.random() * 1e9) }, betterOnly));
  on('stop', 'click', () => state.running?.stop());
  on('undo', 'click', undo);
  on('view', 'change', () => { state.chosen = null; showNames(toSchool(loadOrEmpty())); showWeek(); });
  on('name', 'change', () => { state.chosen = null; showWeek(); });
  on('print', 'click', () => print([byId('name').value].filter(Boolean)));
  on('print-all', 'click', () => print([...byId('name').options].map((o) => o.value)));
  on('csv', 'click', () => { const p = loadOrEmpty(); download(fileName(p.name, 'timetable.csv'), toCsv(longList(toSchool(p), p.timetable)), 'text/csv'); });
  on('save', 'click', () => { const p = loadOrEmpty(); download(fileName(p.name, 'timetable.json'), writeProject(p), 'application/json'); });
  const refresh = () => { try { state.chosen = null; state.previous = null; show(); } catch (error) { showBanner(byId('verdict'), error.message, 'error'); } };
  onOtherTab(() => { if (!state.running) refresh(); });
  refresh();
}

document.addEventListener('DOMContentLoaded', main);
