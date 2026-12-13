# Plan — Big test prep for the Unit 5 test (2026-12-13)

Status: APPROVED (2026-12-13).

## Context

The Unit 5 test (Fractions (2): multiplying and dividing fractions, fractions of amounts —
the unit before the coordinates unit) is tomorrow, Monday 14 December. It was due last
week and Severin was ill. Sebastian wants a long, thorough preparation he can do in the
car, as an extra beside the normal test practice. The normal test practice (B11) is one
question per lesson: 9 for Unit 5 (11 for Unit 4).

## Design

### 1. The long round — `app/js/maths/school.js`

`buildTestSession(slice, today, rng, unit, lessonIds = null, { long = false } = {})`.
With `long`, the round has two parts (Unit 5: 31 questions):

- **Part 1 · lesson by lesson** (book order): 2 questions per lesson, tier 1 then tier 2,
  from the lesson's own warm-up generator (`previewOf(id).gen`). The lesson is named on the
  question, and "📖 Show the explanation again" opens that lesson's intro. Unit 5: 18.
- **Part 2 · mixed, like the test**: 1 question per lesson at the standard tier, plus 2
  word problems per topic of the unit from the topic's tier 3 (`topicById(id).gen(rng, 3)`:
  the cake/pizza/ribbon and pocket-money/eggs/class stories), all shuffled, the lesson not
  named. A word problem is booked to the topic's last lesson (L7 Four rules, L9 Problem
  solving – fractions of amounts) so the per-lesson summary counts it. Unit 5: 9 + 4 = 13.
- Normal practice mechanics (hint, second try), as decided for B11. The round is stored and
  resumes where he stopped, so the car ride can end mid-round.
- Items carry `tag: 'test'` and `section: 1 | 2`; the session carries `long: true`.
  The repeat guard (`seen`) is shared across the whole round.

### 2. Screens

- `app/js/ui/checkin.js` `testTodayCard`: a third choice under the two existing ones,
  "📚 Big test prep — 31 questions: every lesson twice, then a mixed test with word
  problems. Stop any time, it waits." Status line as for the others (Start / Part-way
  through — continue / Done today — again).
- `testdate` screen: offer the current unit and the two before it (now only one before), so
  a test postponed after the class moved on can still be entered.
- `app/js/ui/session.js`: `isTestRound(unit, lessonIds, { long })` keeps the three rounds
  apart (full, tricky, long), so each parks and resumes on its own. The question tag reads
  "📚 Part 1 of 2 · L3 Multiplying a fraction by a fraction (2)" / "📚 Part 2 of 2 · Mixed,
  like the test". The summary title is "Big test prep done!"; each lesson row also shows
  its count ("3 of 4"), since a lesson now has several questions. "Practise the tricky
  ones" works as before.
- `app/js/ui/focus.js`: the history entry gets `long: true`; `app/js/ui/parent.js` names it
  "Unit 5 big test prep".

### 3. Build, docs

- `BUILD` and `CACHE_VERSION` to `lernapp-v23` (no new files, ASSETS unchanged).
- `MEMORY.md` decision entry, `CLAUDE.md` phase line (B13), session log, this plan copied to
  `quality_reports/plans/2026-12-13_big-test-prep.md`.

## Tests (`app/tests/main.js`)

- Long round for Unit 5: 31 items; part 1 is every lesson in book order, tiers 1, 2; part 2
  has each lesson once at tier 2 plus 2 tier-3 questions per topic; every answer accepted by
  `checkAnswer`; no prompt repeats; resumable.
- `isTestRound`: the long, full and tricky rounds do not match each other; switching parks.
- History entry carries `long`; `testResults` counts several questions per lesson.
- Unit 4 long round builds too (11 lessons, 3 topics: 22 + 11 + 6 = 39).

## Verification

1. `python tools/run_tests.py`: 0 failed.
2. Preview at 768×1024: set "Unit 5 · tomorrow" on the test-date screen → the test card
   shows three choices → Big test prep: part 1 names the lesson, part 2 does not → leave
   half-way and come back (resumes) → finish (scripted) → summary with counts per lesson →
   tricky-ones button → parent corner history line. Screenshot.
3. Commit on `main`, then push (deploy v23) tonight so it is on the iPad before the car.
   Pushing is part of this plan: approving it is the go-ahead for the deploy.

## Files

Changed: `app/js/maths/school.js`, `app/js/ui/checkin.js`, `app/js/ui/session.js`,
`app/js/ui/focus.js`, `app/js/ui/parent.js`, `app/tests/main.js`, `app/sw.js`,
`app/js/shell/build.js`, `MEMORY.md`, `CLAUDE.md`.
