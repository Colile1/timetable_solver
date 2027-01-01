/*
 * File: site.test.js
 * Purpose: The pages agree with each other, with their scripts and with the version, and may not contact any server.
 * Author: Colile
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../site/', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
const menu = (html) => html.match(/<nav[^]*<\/nav>/)[0].replace(' class="active" aria-current="page"', '');

test('every page has the same menu and a policy that blocks all connections', () => {
  for (const page of pages) {
    const html = read(page);
    assert.equal(menu(html), menu(read('index.html')), page);
    assert.match(html, /default-src 'none'.*connect-src 'none'/, page);
    assert.doesNotMatch(html, / style="| on[a-z]+="/, page);
  }
});

test('every file that a page names exists', () => {
  for (const page of pages) {
    for (const [, path] of read(page).matchAll(/(?:href|src)="([^"#:]+)"/g)) assert.ok(existsSync(new URL(path, root)), `${page}: ${path}`);
  }
});

test('every element that a page script asks for is on the page', () => {
  const scripts = { 'index.html': ['start.js'], 'lessons.html': ['lessons.js'], 'school.html': ['school.js'], 'timetable.html': ['timetable.js', 'outcome.js'] };
  for (const [page, names] of Object.entries(scripts)) {
    const html = read(page);
    for (const name of names) for (const [, id] of read(`js/${name}`).matchAll(/byId\('([^']+)'\)/g)) assert.ok(html.includes(`id="${id}"`), `${name} needs ${id}`);
  }
});

test('the version on the help page is the version of the package', () => {
  const { version } = JSON.parse(read('../package.json'));
  assert.ok(read('help.html').includes(`<span id="version">${version}</span>`));
});
