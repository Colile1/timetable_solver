# Timetable solver

Give it a school's teachers, classes, lessons and rooms. It gives back a timetable with no clashes, or names the few rules that cannot all be kept.

This is the tested core. There is no spreadsheet import, screen or login yet.

## Results

| Check | Result |
|---|---|
| Invented schools of 6 to 25 classes | 20 of 20 solved, no firm rule broken |
| School of 30 classes and 44 teachers, 930 blocks | Solved in under a second |
| Tiny random schools, compared with a search of every option | 300 of 300 agree |

The schools are invented. It has not been tried on a real school's data, which is usually tighter.

## Run it

Needs Node 22 or newer. No dependencies.

```
npm test
npm run demo -- 20 1
```

## What it understands

- **Firm rules:** no clashes, teacher availability, special rooms, double periods.
- **Wishes:** few gaps for teachers, a subject once a day, demanding subjects not in the last period.

```js
import { makeTimetable } from './src/timetable.js';
const { timetable, reasons } = makeTimetable({ days: 5, periods: 8, teachers, classes, rooms, lessons });
```

When no timetable is found, `certain` says whether that is proven. If it is false, one may still exist.

## Folders

| Folder | Purpose |
|---|---|
| `src/model` | The school, rooms and the independent checker |
| `src/solver` | Building and improving a timetable |
| `src/explain` | Why no timetable is possible |
| `tools` | Demo and an invented school |
| `test` | Tests |
