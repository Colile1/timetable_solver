/*
 * File: table-text.js
 * Purpose: Read and write tables as text: CSV files with commas or semicolons, and cells pasted from a spreadsheet.
 * Author: Colile
 */

/** Purpose: guess what separates the cells, from the first line. Output: one character. */
function separatorOf(text) {
  const line = text.split(/\r?\n/, 1)[0];
  const count = (c) => line.split(c).length;
  return ['\t', ';', ','].reduce((best, c) => (count(c) > count(best) ? c : best));
}

/** Purpose: split a table into rows of trimmed cells, without empty rows. Input: text. Output: string[][]. */
export function parseTable(input) {
  const text = input.replace(/^\uFEFF/, '').replace(/^\s*\n/, '');
  const separator = separatorOf(text);
  const rows = [[]];
  let [cell, quoted] = ['', false];
  const endCell = () => { rows.at(-1).push(cell.trim()); cell = ''; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (c === separator) endCell();
    else if (c === '\n') { endCell(); rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  endCell();
  return rows.filter((row) => row.some(Boolean));
}

/** Purpose: make one cell safe. A cell that a spreadsheet would run as a formula gets a quote mark in front. */
function cellText(value) {
  const text = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text) ? `'${text}` : text;
  return /[",;\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** Purpose: write rows as CSV that Excel opens correctly. Input: values[][]. Output: text. */
export const toCsv = (rows) => `\uFEFF${rows.map((row) => row.map(cellText).join(',')).join('\r\n')}\r\n`;
