/*
 * File: schools.js
 * Purpose: Small schools shared by the tests.
 * Author: Colile
 */

/** Purpose: a tiny school of 2 days with 3 periods. Input: changes. */
export const tiny = (changes = {}) => ({
  days: 2, periods: 3, classes: ['A', 'B'], teachers: [{ id: 'Naidoo' }, { id: 'Botha' }], rooms: { laboratory: 1 },
  lessons: [{ id: 'A-Sci', class: 'A', teacher: 'Naidoo', subject: 'Science', count: 3, doubles: 1, room: 'laboratory' }, { id: 'B-Sci', class: 'B', teacher: 'Botha', subject: 'Science', count: 2, room: 'laboratory' }],
  ...changes,
});

/** Purpose: two teachers can each only teach on Monday, their classes share one laboratory, and unrelated lessons add noise. */
export const clash = () => tiny({
  teachers: [{ id: 'Naidoo', off: [3, 4, 5] }, { id: 'Botha', off: [3, 4, 5] }, { id: 'Khumalo' }],
  lessons: [{ id: 'A-Sci', class: 'A', teacher: 'Naidoo', subject: 'Science', count: 2, room: 'laboratory' }, { id: 'B-Sci', class: 'B', teacher: 'Botha', subject: 'Science', count: 2, room: 'laboratory' },
    { id: 'A-Eng', class: 'A', teacher: 'Khumalo', subject: 'English', count: 1 }],
});

/** Purpose: room 1 of the laboratory, as a timetable entry holds it. */
export const lab = (number = 1) => [{ kind: 'laboratory', number }];
