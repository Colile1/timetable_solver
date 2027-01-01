/*
 * File: first-visit.mjs
 * Purpose: Journey 1: a visitor tries the sample school, then pins, moves, undoes and prints.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { matches, prepare, solve, text } from './help.mjs';

export default async (page) => {
  prepare(page);
  await page.click('#sample');
  await page.waitForURL('**/timetable.html');
  matches(await solve(page, '#make'), /ready\. No firm rule is broken/);
  assert.equal(await page.locator('#load tbody tr').count(), 21);

  const first = `#${await page.locator('#week [id^=cell-]').first().getAttribute('id')}`;
  await page.click(first);
  await page.click('text="Pin it here"');
  matches(await text(page, '#chosen'), /is pinned to \w+ period \d/);
  matches(await text(page, first), /Pinned/);

  let moved = false;
  await page.selectOption('#name', '10A');
  for (const id of await page.$$eval('#week [id^=cell-]', (all) => all.map((c) => c.id))) {
    await page.click(`#${id}`);
    const target = page.locator('#week .target').first();
    if (await target.count()) { await target.click(); moved = true; break; }
    await page.click(`#${id}`);
  }
  assert.ok(moved, 'some lesson of 10A can move');
  matches(await text(page, '#chosen'), /moved to .* No firm rule is broken/);
  await page.click('#undo');
  matches(await text(page, '#verdict'), /No firm rule is broken/);

  await page.selectOption('#view', 'teacher');
  await page.evaluate(() => { window.print = () => {}; });
  await page.click('#print-all');
  assert.equal(await page.locator('#print-area table').count(), 21);
  const better = await solve(page, '#better');
  matches(better, /better timetable/);
  return { better };
};
