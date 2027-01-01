/*
 * File: schools-large.test.js
 * Purpose: Solve invented schools of 15 to 25 classes and check every firm rule.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { problems } from '../src/model/checker.js';
import { sampleSchool } from '../src/project/sample-school.js';
import { makeTimetable } from '../src/timetable.js';

for (let classes = 15; classes <= 25; classes++) {
  test(`an invented school of ${classes} classes is solved with no firm rule broken`, () => {
    const seed = classes - 5;
    const school = sampleSchool(classes, seed);
    const { timetable, before, cost } = makeTimetable(school, { seed, steps: 4000 });
    assert.ok(timetable);
    assert.deepEqual(problems(school, timetable), []);
    assert.ok(cost <= before);
  });
}
