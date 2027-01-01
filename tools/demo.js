/*
 * File: demo.js
 * Purpose: Timetable an invented school and print one class's week: npm run demo -- <classes> <seed>
 * Author: Colile
 */
import { problems } from '../src/model/checker.js';
import { makeTimetable } from '../src/timetable.js';
import { sampleSchool } from '../src/project/sample-school.js';

/** Purpose: solve the sample school and print the result. */
function main() {
  const [count = 20, seed = 1] = process.argv.slice(2).map(Number);
  const school = sampleSchool(count, seed);
  const start = performance.now();
  const { timetable, reasons, before, cost } = makeTimetable(school, { seed });
  if (!timetable) { console.log(reasons.join('\n')); process.exitCode = 1; return; }
  console.log(`Lessons placed: ${timetable.length} for ${count} classes and ${school.teachers.length} teachers`);
  console.log(`Time taken: ${((performance.now() - start) / 1000).toFixed(1)} s`);
  console.log(`Firm rules broken: ${problems(school, timetable).length}`);
  console.log(`Wish score: ${before} improved to ${cost} (lower is better)`);
  const [name] = school.classes;
  const week = Array.from({ length: school.periods }, (_, p) => ({ Period: p + 1, Mon: '', Tue: '', Wed: '', Thu: '', Fri: '' }));
  for (const { lesson, start: slot, length } of timetable) {
    if (!lesson.startsWith(`${name}-`)) continue;
    for (let s = slot; s < slot + length; s++) week[s % school.periods][['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][Math.floor(s / school.periods)]] = lesson.slice(name.length + 1);
  }
  console.log(`Class ${name}:`);
  console.table(week);
}

main();
