/*
 * File: worker.js
 * Purpose: Make the timetable beside the page, so the page stays usable and the work can be stopped.
 * Author: Colile
 */
import { makeTimetable } from '../engine/timetable.js';

self.onmessage = ({ data: { school, options } }) => {
  try {
    const result = makeTimetable(school, { ...options, onProgress: (progress) => self.postMessage({ progress }) });
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: error.mistakes ?? [error.message] });
  }
};
