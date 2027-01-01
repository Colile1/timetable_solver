# browser

The user journeys of `docs/user-journeys.md`, run in a real browser against any copy of the site. Each file exports `async (page) => result` for a Playwright page that is already at the start page, and throws when a step fails. They are independent, so they can run side by side.

- `first-visit.mjs`: sample school, timetable, pin, move, undo, print
- `own-school.mjs`: wrong and right imports, add, change and remove a lesson, hostile text, download
- `impossible.mjs`: the reason is named, and changing it helps
- `change.mjs`: a teacher is away, repair with few changes, saved file
- `small-screen.mjs`: every page at the width of a phone
