/*
 * File: build-site.js
 * Purpose: Put the pages and the engine together in "dist", the folder that goes online: npm run build
 * Author: Colile
 */
import { cp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const wanted = (path) => !path.endsWith('.md');

/** Purpose: copy "site" to dist and "src" to dist/engine. Output: none. */
async function main() {
  await rm(at('dist'), { recursive: true, force: true });
  await cp(at('site'), at('dist'), { recursive: true, filter: wanted });
  await cp(at('src'), at('dist/engine'), { recursive: true, filter: wanted });
  console.log('Site: dist');
}

await main();
