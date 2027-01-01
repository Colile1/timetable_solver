/*
 * File: dom.js
 * Purpose: Small helpers that build elements, read and download files, and show lists of messages.
 * Author: Colile
 */

/** Purpose: build an element. Inputs: tag, properties (data-, aria- and "class" allowed), children. Text is never read as HTML. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'value' || key === 'checked') node[key] = value;
    else node.setAttribute(key === 'className' ? 'class' : key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== ''));
  return node;
}

export const byId = (id) => document.getElementById(id);

/** Purpose: put new content in an element. */
export const fill = (node, ...children) => node.replaceChildren(...children.flat().filter(Boolean));

/** Purpose: show a message with a list under it. Inputs: element, title, messages, kind 'error' | 'info'. */
export function showList(node, title, messages, kind = 'error') {
  const shown = messages.slice(0, 12);
  const more = messages.length - shown.length;
  fill(node, el('div', { class: `banner banner-${kind}` }, title, el('ul', { class: 'plain-list' }, shown.map((m) => el('li', {}, m)), more > 0 && el('li', {}, `and ${more} more`))));
}

/** Purpose: one headline number. */
export const stat = (value, label) => el('div', { class: 'stat-tile' }, el('div', { class: 'stat-value' }, String(value)), el('div', { class: 'stat-label' }, label));

/** Purpose: give the user a file. Inputs: file name, text, type. */
export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  el('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Purpose: a name that is safe for a file. */
export const fileName = (name, ending) => `${(name || 'school').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'school'}-${ending}`;

const LARGEST = 5_000_000;

/** Purpose: connect a button to a hidden file input. Inputs: button, input, use(text), refuse(message). */
export function onFile(button, input, use, refuse) {
  button.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const [file] = input.files;
    input.value = '';
    if (!file) return;
    if (file.size > LARGEST) { refuse('This file is larger than 5 MB, so it is probably not the right one.'); return; }
    use(await file.text());
  });
}
