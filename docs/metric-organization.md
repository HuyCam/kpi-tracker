# Organize metrics by home cadence

KPI and OKR practice for a personal tracker. One dated log feeds every horizon. The home cadence is the period you score. Finer windows are pace. Worked dates use December 2026.

Use this note to propose a couple of objectives. Keep the three existing weekly habits. Add a coarser metric only when that coarser number is the real commitment.

## Terms

- **Home cadence.** The period the target belongs to. LeetCode’s home cadence is the week, because the target is 7 problems per week. A savings target of $2,000 has a home cadence of the month. You still log each event on the day it happens. The home cadence picks which window is the score. Other windows are pace checks.
- **One log, four windows.** Each event is stored once, with a date and an amount. The week, the month, the quarter, and the year all read that same event.
- **One stored target.** The target lives on the home cadence. A weekly pace number is computed from it. There is no second target to maintain.
- **Consistency bar.** Score a KPI at 80% of its period target. Perfection every period is not the goal.

## Context for this tracker

Personal tracker for Huy, November 2026 through February 2027. The plan is 16 weeks starting Sunday, Nov 8, 2026. Weeks run Sunday–Saturday. “Today” uses America/Chicago.

Current metrics, all weekly habits:

| Metric | Weekly target | 16-week total | 80% of 16 weeks |
| --- | --- | --- | --- |
| LeetCode, problems solved and understood | 7 | 112 | 90 |
| Workout hours (badminton, strength, or other intentional exercise) | 3 | 48 | 39 |
| English speaking sessions, at least 15 minutes of active speaking each | 5 | 80 | 64 |

Each week has a Sunday review of about 10–15 minutes with four questions: Did I meet my weekly targets? What helped, and what got in the way? Am I moving closer, and what is the evidence? What one adjustment will I make next week?

Life areas already in view: career, physical health, English fluency. Money, reading, and rare outcomes below are examples of how coarser cadences work. They are not commitments yet.

## Classify each metric first

The class decides whether a monthly, quarterly, or yearly number gets a weekly slice. The weekly slice is a pace check. The home cadence is still the score.

| Class | Home cadence | Weekly slice | Examples |
| --- | --- | --- | --- |
| Habit | Week | The week is the score. Month and quarter are sums of the same logs. | LeetCode 7, workout 3h, English 5 |
| Paced outcome | Month or quarter | Show this week’s share of the coarser target. Log the action once. | Savings $2,000/month, 6 coffee chats/quarter, 2 books/month |
| Rare outcome | Quarter or year | Leave it off the weekly rings. Track milestone actions if you want a weekly list. | 1 release/quarter, 2 conferences/year |
| Reading | Whenever you measure | Record the latest value. Do not divide it across weeks. | Body weight this month |

## December savings, broken into weeks

Home target is $2,000 for December, 31 days. Each week’s share is 2000 times the December days that fall in that week, divided by 31. A deposit is stored once, on the day it happens, and both the week and the month read it.

| Week (Sun–Sat) | December days in that week | Weekly share of $2,000 | What you log |
| --- | --- | --- | --- |
| Nov 29 – Dec 5 | 5 | $323 | Deposits dated Dec 1–5 |
| Dec 6 – Dec 12 | 7 | $452 | Deposits dated Dec 6–12 |
| Dec 13 – Dec 19 | 7 | $452 | Deposits dated Dec 13–19 |
| Dec 20 – Dec 26 | 7 | $452 | Deposits dated Dec 20–26 |
| Dec 27 – Jan 2 | 5 | $323 | Dec 27–31 count here and in December. Jan 1–2 count here and in January. |

Dollar shares are `2000 × December days in the week ÷ 31`, rounded to the nearest dollar. Exact shares sum to $2,000. The week of Dec 27 is one week for a weekly habit, and two partial months for a monthly outcome.

## Slice it into weeks when

- The number is a sum or a count.
- You can do a real portion of it this week.
- Missing that portion would change what you do next week.

Books, dollars saved, chats, and practice sessions all qualify. Judge the month. Use the week as the early signal.

## Leave it on its home cadence when

- The event is rare. A release is not one thirteenth of a release each week.
- The value is a level, such as weight or an account balance.
- The weekly piece would be a fraction you cannot act on.

If you still want it on the weekly list, add a different metric for the next action: pick the conference, register, attend.

## Group by life area, then by home cadence

Categorize by the goal the number serves. Inside a goal, the home cadence decides where it sits on the dashboard. Other horizons are views of the same logs.

| Area | Metric | Home | Target | On the weekly screen |
| --- | --- | --- | --- | --- |
| Career | LeetCode | Week | 7 problems | Ring against 7. Month view is the sum of solves in that month. |
| Health | Workout | Week | 3 hours | Ring against 3h. |
| English | Speaking | Week | 5 sessions | Ring against 5. |
| Money | Savings deposited | Month | $2,000 | Ring against this week’s dollar share, from the table above. |
| Career | Coffee chats | Quarter | 6 chats | Ring against this week’s share of the quarter. |
| Career | Release shipped | Quarter | 1 release | Off the weekly rings. A milestone metric can sit there instead. |
| Career | Conferences | Year | 2 events | Off the weekly rings. Score it on the year. |

LeetCode, workout, and English are the metrics already in the app. The others are examples of coarser home cadences.

## OKR mapping

| OKR piece | In this app | Cadence |
| --- | --- | --- |
| Objective | The life area, plus the Sunday notes on whether you are moving | Reviewed weekly in prose |
| Key result | A metric whose home cadence is the quarter or the year | Scored when that period closes |
| KPI | A metric whose home cadence is the week or the month | Scored every period, 80% is the consistency bar |
| Leading indicator | The weekly share of a monthly or quarterly metric | Computed. No second target to maintain. |

## Model that supports this

### `metrics`

The definition and the one target.

Fields: `name`, `unit`, `aggregation` (`sum` or `latest`), `direction`, `home_cadence`, `target`, `weekly_pace` (yes or no), `step`.

### `metric_facts`

The only number you write.

Fields: `metric_id`, `occurred_on`, `amount`. A + tap inserts a fact. Setting a period total writes an adjustment fact so the sum still matches.

### Scores

Computed, not stored as the source of truth.

Week, month, quarter, and year each sum the facts whose date falls in that window. Pace is `target × days elapsed ÷ days in the home period`.

`weekly_reviews` stays as it is: four notes per Sunday, about the week, across every area. A monthly metric does not get its own essay.

## Current KPIs

Keep LeetCode, workout, and English as weekly habits. A monthly or quarterly total is the sum of the logs whose dates fall in that window, compared with 7, 3, or 5 times the weeks in the window. Add a separate home cadence only when the coarser number is the real commitment, as with a monthly savings target or a yearly conference count.

## What to produce

Propose two or three objectives for this 16-week plan. For each objective include:

- The life area and a one-sentence outcome.
- Key results only where the home cadence is the quarter or the full 16-week plan.
- KPIs with a home cadence of week or month, a unit, a target, and whether `weekly_pace` is yes.
- Leading indicators left as a formula, not as a second stored target.
- Anything that should stay off the weekly rings (rare outcomes and readings).

Stay inside career, health, and English unless a new area is necessary. Prefer few metrics. The three habits above already exist. Reuse them where they serve an objective.
