# site

Plain pages. `npm run build` copies them to `dist`, with `src` beside them as `engine`.

- `css/theme.css`, `js/common.js`: the house style, copied unchanged
- `css/app.css`: what this app adds
- `js/store.js`: keeps the project in the browser
- `js/start.js`, `lessons.js`, `school.js` (with `away.js`), `timetable.js` (with `lesson-panel.js`, `week-table.js`, `outcome.js`): one per page
- `js/solve.js`, `js/worker.js`: run the engine beside the page
