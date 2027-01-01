/*
 * File: own-school.mjs
 * Purpose: Journey 2: wrong and right imports, one lesson changed by hand, hostile text, and a download.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { go, matches, paste, prepare, solve, text } from './help.mjs';

const HOSTILE = '<img src=x onerror=alert(1)>';

export default async (page) => {
  prepare(page);
  await page.click('#own');
  await page.waitForURL('**/lessons.html');
  matches(await paste(page, 'Name\tx\n1\t2'), /Not found: Class, Subject, Teacher, Periods/);
  matches(await paste(page, 'Class;Subject;Teacher;Periods\n8A;Art;Smith;many'), /Row 2: check periods/);
  matches(await paste(page, `Class\tSubject\tTeacher\tPeriods\n8A\t${HOSTILE}\tSmith\t2\n8A + 8B\tArt\tSmith + Zulu\t2`), /2 lessons were brought in/);
  assert.equal(await page.locator('#list img').count(), 0);

  await page.fill('#f-class', '8B');
  await page.fill('#f-subject', 'English');
  await page.fill('#f-teacher', 'Botha');
  await page.fill('#f-count', '3');
  await page.fill('#f-doubles', '2');
  await page.click('#f-save');
  matches(await text(page, '#form-banner'), /too few for 2 double/);
  await page.fill('#f-doubles', '1');
  await page.click('#f-save');
  matches(await text(page, '#summary'), /3 of 3 lessons.* 7 periods/);
  await page.click('[aria-label="Change 8B English"]');
  await page.fill('#f-count', '4');
  await page.click('#f-save');
  matches(await text(page, '#summary'), /8 periods/);

  await go(page, 'Timetable');
  matches(await solve(page, '#make'), /No firm rule is broken/);
  assert.equal(await page.locator('#week img').count(), 0);
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#csv')]);
  const csv = await readFile(await file.path(), 'utf8');
  assert.equal(csv.trim().split('\r\n').length, 9);
  matches(csv, /8A \+ 8B,Art,Smith \+ Zulu/);

  await go(page, 'Lessons');
  await page.click('[aria-label="Remove 8B English"]');
  matches(await text(page, '#summary'), /2 of 2 lessons/);
  return { rows: 8 };
};
