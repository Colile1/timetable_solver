/*
 * File: change.mjs
 * Purpose: Journey 4: a teacher is away, the timetable is repaired with few changes, and the school is saved and opened again.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { go, matches, prepare, solve, text } from './help.mjs';

export default async (page) => {
  prepare(page);
  await page.click('#sample');
  await page.waitForURL('**/timetable.html');
  await solve(page, '#make');
  await go(page, 'Week and people');
  await page.selectOption('#teacher', 'Meyer');
  await page.click('#away-day-1');
  await go(page, 'Timetable');
  matches(await text(page, '#verdict'), /no longer fits.*Meyer is not available at Tuesday/);
  const repaired = await solve(page, '#repair');
  matches(repaired, /Repaired\. \d+ of 281/);
  const moved = Number(repaired.match(/Repaired\. (\d+)/)[1]);
  assert.ok(moved < 60, `${moved} lessons moved`);

  await page.locator('#week [id^=cell-]').first().click();
  await page.click('text="Move it and repair the rest"');
  await page.waitForFunction(() => document.querySelector('#progress').hidden);
  const forced = await text(page, '#verdict');
  matches(forced, /Repaired|No timetable is possible|Not found/);

  await go(page, 'Start');
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#save')]);
  const path = await file.path();
  await page.click('#clear');
  assert.equal(await page.isVisible('#current'), false);
  await page.setInputFiles('#file', path);
  matches(await text(page, '#facts'), /80 Lessons 11 Classes 21 Teachers Yes/);
  await page.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  matches(await text(page, '#banner'), /not a saved timetable project/);
  return { moved, forced };
};
