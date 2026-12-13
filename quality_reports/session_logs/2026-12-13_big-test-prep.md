# Session log — 2026-12-13 — B13: Big test prep

**Goal.** The Unit 5 test (Fractions (2)) is tomorrow, Monday 14 Dec, a week late because
Severin was ill. A long preparation round for the car, beside the normal one-per-lesson
test practice.

**Plan.** `quality_reports/plans/2026-12-13_big-test-prep.md` (approved 2026-12-13,
including the push tonight).

## Decisions

- 2026-12-13 — The test is Unit 5: multiplying and dividing fractions, fractions of
  amounts, the unit before coordinates. (Sebastian.)
- 2026-12-13 — An extra round, longer than the usual one. (Sebastian.) Shape chosen here
  and approved with the plan: part 1 every lesson twice in book order (tiers 1, 2, lesson
  named), part 2 a mixed test (every lesson once at tier 2, plus 2 tier-3 word problems per
  topic). Unit 5: 31 questions.

## Trail

- `school.js`: `buildTestSession(..., { long })`, `longTestCount`, word problems from the
  topic generator booked to the topic's last lesson (L7, L9).
- `session.js`: `isTestRound(unit, lessonIds, { long })`; question tags "Part 1 of 2 · L3
  …" / "Part 2 of 2 · Mixed, like the test"; a word problem reopens the topic explanation;
  summary "Big test prep done!" with "3 of 4" per lesson. `focus.js`/`parent.js`: history
  entry `long`, "Unit 5 big test prep".
- `checkin.js`: third choice on the test card; the test-date screen offers three units.
- Found in the manual pass: the tricky-ones button was hidden after the big round while the
  normal round was open part-way; it now follows the round he finished last. The count on a
  solid lesson row is grey.
- Verified: gate 124/0 (the long round over 20 seeds: structure, tiers, no repeated
  question, every answer accepted). Preview at 768×1024: set Unit 5 · Tomorrow on the
  test-date screen (three units offered) → three choices → 1/31 answered for real (9/10)
  → part 2 tag, a word problem, its explanation is the topic's → back → the normal round
  starts at 1/9 → the big one resumes at 22/31 → summary 29 of 31 with L6 and L9 to
  practise → the card offers the tricky ones (2) → parent history "Unit 5 big test prep —
  practise more: L6, L9". Console: only the expected `/api/health` 404s.
- Build/cache: lernapp-v23.

## Open

- On the iPad: enter the test (📝 Test coming up? → Unit 5 → Tomorrow) if it is not set.
