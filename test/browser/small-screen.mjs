/*
 * File: small-screen.mjs
 * Purpose: Every page at the width of a phone: nothing sticks out, every control has a name.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { go, prepare, solve } from './help.mjs';

const unnamed = () => [...document.querySelectorAll('button, input:not([hidden]), select, textarea')].filter((c) => !(c.labels?.length || c.textContent.trim() || c.ariaLabel)).map((c) => c.outerHTML);

export default async (page) => {
  prepare(page);
  await page.setViewportSize({ width: 375, height: 720 });
  await page.click('#sample');
  await page.waitForURL('**/timetable.html');
  await solve(page, '#make');
  await page.locator('#week [id^=cell-]').first().click();
  for (const name of ['Timetable', 'Start', 'Lessons', 'Week and people', 'Help and feedback']) {
    await go(page, name);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} is too wide`);
    assert.deepEqual(await page.evaluate(unnamed), [], name);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/small-${name.split(' ')[0]}.png` });
  }
  return { width: 375 };
};
