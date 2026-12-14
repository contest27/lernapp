# Session log — big test prep for the Unit 6 test (2026-12-14)

## Goal

Sebastian: the test for Unit 6 (Geometry – position and direction) is tomorrow,
Tuesday 15 December; he wants an extensive practice programme for it.

## Approach

The big test prep of B13 (2026-12-13) already builds a round for any unit, but
Unit 6 has four lessons and one topic: one pass gave 14 questions (8 + 4 + 2),
little more than the usual round. No new content was needed; the generators of
the four lessons and of `u06-position` (tier 3: reflection, fourth corner of a
rectangle, map translation, point on the y-axis) cover the unit.

## Decisions

- 2026-12-14: `longReps(unit) = max(1, ceil(LONG_MIN / one pass))`, `LONG_MIN` = 25.
  Every share is repeated that often. Unit 6: 2, so 28 questions (part 1: 4 per lesson,
  tiers 1, 1, 2, 2; part 2: every lesson twice at tier 2 plus 4 word problems).
  Units 4 and 5 unchanged (39, 31). The card says "every lesson 4 times".
- 2026-12-14: the test-date screen lists up to five units with lessons, from the
  tracker's unit + 1 downwards. The preview state, like the iPad most likely, had
  the tracker at U5 L9: the old list (5, 4, 3) did not offer Unit 6 at all.

## Trail

- `school.js`: `LONG_MIN`, `longReps`, `longPerLesson`; `testSpecs` repeats shares.
- `checkin.js`: card text from `longPerLesson`; unit list on the test-date screen.
- `tests/main.js`: the Unit 6 round over 20 seeds (28 items, structure, tiers,
  four word problems booked to L4, no identical question, every answer accepted).
- Verified: gate 125/0 (Chrome fallback). Preview at 768×1024 with the tracker
  at U5 L9 and the Unit 5 test set for today: the test-date screen offers Unit 6 →
  Unit 6 · Tomorrow 15 Dec → check-in "No new lesson today" → test card: 4-question
  practice, warm-up, "Big test prep — 28 questions: every lesson 4 times" → 1/28
  "Part 1 of 2 · L1 Plotting coordinates in the first quadrant", answered right →
  2/28. The 28 prompts read varied. Console: only the `/api/health` 404s.
- Build/cache: lernapp-v24.

## Open

- On the iPad: open the app twice (v24), then "📝 … change" → Unit 6 → Tomorrow.
- Seen in passing: the topic's tier-3 rectangle prompt writes "-2" with a hyphen,
  the lessons write "−2". Cosmetic.
