# User journeys

## Who it is for

**The deputy principal who makes the timetable.** Works in Excel. Has a list of who teaches what, and two weeks in January to turn it into a week that works. Goal: a timetable without clashes that the staff accept. Frustration: one change breaks five other things, and nobody can say whether a wish is impossible or only difficult.

**The head of department.** Receives the timetable and checks the teachers of one department. Wants one page per teacher, and to ask "can this lesson move?".

## Journey 1: the first visit

| Step | What the user does | What they see | Possible pain | How the app answers |
|---|---|---|---|---|
| 1 | Opens the link | What it does, and three ways to start | "Must I register?" | No account. The page says that data stays in the browser |
| 2 | Chooses the sample school | The timetable page, ready to run | Typing in data only to try it | An invented school is filled in |
| 3 | Chooses "Make the timetable" | Progress, then a verdict and a class's week | "Can I trust it?" | A separate checker reports broken rules; the count is shown |

**Success signal:** the page says that no firm rule is broken and shows a week.

## Journey 2: my own school

| Step | What the user does | What they see | Possible pain | How the app answers |
|---|---|---|---|---|
| 1 | Pastes rows from Excel, or opens a CSV file | The lessons in a table | Wrong headings or a typing mistake | Common headings are understood; each wrong row is named |
| 2 | Sets days, breaks, rooms and who is away | Plain forms and a clickable week | Short Fridays | Each day has its own length |
| 3 | Makes the timetable | A week for every class, teacher and room | It is needed on paper and in Excel | Print one or all; download CSV |

**Success signal:** a printed or downloaded timetable.

## Journey 3: it cannot be done

| Step | What the user does | What they see | Possible pain | How the app answers |
|---|---|---|---|---|
| 1 | Makes the timetable | "No timetable is possible" and the few rules that conflict | "Error" with no reason | Only the rules that matter are listed |
| 2 | Changes one of them and tries again | A timetable | Not knowing if it is proven | The page says whether it is proven or only not found |

**Success signal:** a timetable after changing one named rule.

## Journey 4: a change in the middle of the year

| Step | What the user does | What they see | Possible pain | How the app answers |
|---|---|---|---|---|
| 1 | Marks a teacher as away | The rules that the current timetable now breaks | Starting again upsets everybody | "Repair with few changes" moves only what it must |
| 2 | Chooses a lesson in the week | Where it can move, and why not elsewhere | Hidden clashes | Only free places offer "Move here" |
| 3 | Pins what must stay | "Pinned" in the cell | The next run moves it | Pins are kept |

**Success signal:** the page says how many lessons moved, and that no rule is broken.
