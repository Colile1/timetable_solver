/*
 * File: agree.test.js
 * Purpose: The fast solver against a complete search, on 300 tiny random schools.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prove } from '../src/explain/exact.js';
import { prepare } from '../src/model/school.js';
import { build } from '../src/solver/build.js';
import { seeded } from '../src/solver/random.js';
import { tiny } from './help/schools.js';

test('the fast solver and the complete search agree on 300 tiny random schools', () => {
  const random = seeded(9);
  const count = { possible: 0, impossible: 0 };
  for (let i = 0; i < 300; i++) {
    const off = () => [0, 1, 2, 3, 4, 5].filter(() => random.next() < 0.35);
    const lesson = (n) => ({ id: `L${n}`, class: random.pick(['A', 'B']), teacher: random.pick(['Naidoo', 'Botha']), subject: `S${n}`, count: 1 + random.below(3), doubles: 0, room: random.pick([null, 'laboratory']) });
    const school = prepare(tiny({ teachers: [{ id: 'Naidoo', off: off() }, { id: 'Botha', off: off() }], lessons: [lesson(1), lesson(2), lesson(3)].map((l) => ({ ...l, doubles: l.count > 1 && random.next() < 0.4 ? 1 : 0 })) }));
    const truth = prove(school);
    count[truth]++;
    assert.equal(!!build(school, seeded(i), { limit: 3000 }).board, truth === 'possible', JSON.stringify(school.lessons));
  }
  assert.ok(count.possible > 50 && count.impossible > 50, JSON.stringify(count));
});
