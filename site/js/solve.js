/*
 * File: solve.js
 * Purpose: Run the worker and give back a promise that can be stopped.
 * Author: Colile
 */

/**
 * Purpose: start making a timetable.
 * Inputs: school, options for makeTimetable, onProgress. Output: { done: promise of the result or null when stopped, stop() }.
 * Raises (through the promise): Error with "list" holding every mistake.
 */
export function solve(school, options, onProgress) {
  const worker = new Worker('js/worker.js', { type: 'module' });
  let stop;
  const done = new Promise((resolve, reject) => {
    const refuse = (list) => reject(Object.assign(new Error(list.join(' ')), { list }));
    stop = () => { worker.terminate(); resolve(null); };
    worker.onmessage = ({ data }) => {
      if (data.progress) { onProgress(data.progress); return; }
      worker.terminate();
      if (data.error) refuse(data.error); else resolve(data.result);
    };
    worker.onerror = () => { worker.terminate(); refuse(['The solver could not start. Reload the page, or update the browser.']); };
    worker.postMessage({ school, options });
  });
  return { done, stop };
}
