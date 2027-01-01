/*
 * File: impossible.mjs
 * Purpose: Journey 3: no timetable is possible, the cause is named, and changing it helps.
 * Author: Colile
 */
import { go, matches, paste, prepare, solve, text } from './help.mjs';

export default async (page) => {
  prepare(page);
  await page.click('#own');
  await page.waitForURL('**/lessons.html');
  await go(page, 'Timetable');
  matches(await text(page, '#verdict'), /no lessons yet/);
  await go(page, 'Lessons');
  await paste(page, 'Class,Subject,Teacher,Periods,Doubles,Room\n8A,Science,Naidoo,3,0,laboratory\n8B,Science,Botha,3,0,laboratory\n8A,English,Khumalo,5,0,');
  await go(page, 'Week and people');
  for (const name of ['Naidoo', 'Botha']) {
    await page.selectOption('#teacher', name);
    for (const day of [1, 2, 3, 4]) await page.click(`#away-day-${day}`);
    for (const slot of [5, 6, 7]) await page.click(`#away-${slot}`);
  }
  await go(page, 'Timetable');
  const reason = await solve(page, '#make');
  matches(reason, /proven.*Naidoo.*Botha.*1 of this room: laboratory/);
  if (/English/.test(reason)) throw new Error('A lesson that has nothing to do with it was named.');
  await go(page, 'Week and people');
  await page.fill('#room-0', '2');
  await page.locator('#room-0').blur();
  await go(page, 'Timetable');
  matches(await solve(page, '#make'), /No firm rule is broken/);
  return { reason };
};
