/*
 * File: help.mjs
 * Purpose: Shared steps for the browser journeys.
 * Author: Colile
 */
import assert from 'node:assert/strict';

/** Purpose: set short waits and agree to every question. */
export function prepare(page) {
  page.setDefaultTimeout(8000);
  page.on('dialog', (d) => d.accept());
}

export const text = (page, selector) => page.innerText(selector);

/** Purpose: go to a page by its name in the menu. */
export async function go(page, name) {
  await page.click(`nav >> text="${name}"`);
  await page.waitForLoadState('load');
}

/** Purpose: press a button that starts the solver and wait for the answer. Output: the answer in words. */
export async function solve(page, button) {
  await page.click(button);
  await page.waitForFunction(() => document.querySelector('#progress').hidden, null, { timeout: 25000 });
  return text(page, '#verdict');
}

/** Purpose: bring lessons in by pasting. Output: the message. */
export async function paste(page, rows) {
  await page.fill('#paste', rows);
  await page.click('#import');
  return text(page, '#banner');
}

export const matches = (value, pattern) => assert.match(value.replace(/\s+/g, ' '), pattern);
