# Timetable solver

Makes a school timetable without clashes, or names the few rules that cannot all be kept.

**Try it: https://colile1.github.io/timetable_solver/** (beta, free, no account; choose "Try the sample school")

[![Test and deploy](https://github.com/Colile1/timetable_solver/actions/workflows/test-and-deploy.yml/badge.svg)](https://github.com/Colile1/timetable_solver/actions/workflows/test-and-deploy.yml)

![The week of one class, with a lesson chosen](docs/images/timetable.png)

## The problem

In many schools one deputy principal makes the timetable by hand. One change breaks five other things, and nobody can say whether a wish is impossible or only difficult. This app answers both: it makes the week in seconds, and when that is impossible it shows why.

It is built around four journeys: a first visit, bringing in your own school, finding out why it cannot be done, and a change in the middle of the year. See [docs/user-journeys.md](docs/user-journeys.md).

## What it does

- **Always kept:** no clashes, teacher availability, special rooms, double periods that do not cross a break, short days, pinned lessons, and lessons shared by several teachers and classes.
- **Met as far as possible:** few gaps, at most five lessons in a row, a subject once a day, demanding subjects not in the last period.
- **By hand:** pin or move a lesson. Only places without a clash are offered.
- **During the year:** change something, and only what must move is moved.
- **In and out:** paste from Excel, CSV, print, and a file to save.

## Results

| Check | Result |
|---|---|
| Invented schools of 5 to 25 classes | 21 of 21 solved, no firm rule broken |
| Tiny random schools, compared with a complete search | 300 of 300 agree |
| Tiny random schools with the newer rules, compared with trying every placement | 150 of 150 agree |
| Sample school of 281 blocks, one teacher away for a day | 3 lessons moved |
| Explaining an impossible school of 20 classes | 2 seconds; it was 47 |

The schools are invented. It has not been tried on a real school's data, which is usually tighter.

## How it works

```
pages (site) -> worker -> validate -> count -> build -> improve -> timetable -> checker
                                        |        |
                                        +--------+--> explain: the rules that conflict
```

Plain HTML, CSS and JavaScript, with no dependencies and no server. The solver runs in a background worker in the visitor's browser.

## Decisions

- **No server.** Staff names and absences are personal information. The safest way to look after them is never to receive them, so the pages are not allowed to contact any server once loaded. The cost: two people cannot work on one school at the same time.
- **The checker shares no code with the solver.** If both used the same function, one mistake would hide itself. The page shows "no firm rule is broken" only when the checker agrees.
- **Explain from the trouble.** Proving that a whole school is impossible is slow. The solver remembers which lessons kept getting in the way. If those few alone are impossible, so is the school, and the proof is small.
- **Say when it is not proven.** "Not possible" and "not found in time" are different answers, and the page never mixes them.
- **Repair instead of starting again.** A new timetable in May would upset everybody. The old one is put back first, and only what no longer fits is moved.

## Next

Names for cycle days ("Day 1"), weeks that alternate, ordinary classrooms, and trying it with a real school.

## Run it

Needs Node 22 or newer. Nothing to install.

```
npm start          # the site, on http://127.0.0.1:8400
npm test
npm run demo -- 20 1
```

```js
import { makeTimetable } from './src/timetable.js';
const { timetable, reasons, certain } = makeTimetable({ days: 5, periods: 8, teachers, classes, rooms, lessons });
```

| Folder | Purpose |
|---|---|
| `src` | The engine. Nothing in it touches the screen |
| `site` | The pages |
| `test` | Tests; `test/browser` holds the journeys in a real browser |
| `tools` | Build, local server and a demo in the terminal |
| `docs` | User journeys and the guide for beta testers |

Testing it for your school? Start with [docs/beta-testing.md](docs/beta-testing.md).
