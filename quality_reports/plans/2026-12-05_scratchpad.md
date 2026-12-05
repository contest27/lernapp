# Plan — Scratchpad for written calculations (B12, 2026-12-05)

Status: APPROVED 2026-12-05.

## Context

Many questions are meant to be done on paper: column addition and subtraction (Y5
`u03-column`, Y6 `u02-addsub`), short and long multiplication, short and long division,
and the decimal calculations of Unit 7. The review pool brings several of these every day.
On the iPad Severin only has the number pad, so he either does them in his head or not at
all. Sebastian wants a scratchpad on the question screen.

Decisions (Sebastian, 2026-12-05):
- **Squared paper, freehand.** Finger or pencil on maths squares, with a rubber and
  "clear all". He copies the calculation into columns himself, as in his exercise book;
  the app does not set it out for him.
- **Open by itself on written-method questions, a button everywhere else.**

## Design

### 1. Which questions are "written" — `app/js/maths/written.js` (new, pure)

`needsPaper(q)` decides from the prompt text. Checked against a sweep of every generator
(Y6 topics, Y5 review topics, lesson warm-ups; about 2,800 questions) on 2026-12-05:

1. `q.written` (boolean), if set, wins. Content sets it where the text cannot tell.
2. Only `num`, `mc` and `tf` qualify (fraction questions get the button).
3. Plain text: fraction spans become a placeholder (otherwise 11/12 reads "1112"), tags
   stripped.
4. **No** when the prompt says estimate, mental trick, known fact, round, as one number,
   value of / digit, more than / less than, checks that, or contains `%`.
5. **Yes** when it names the method: column method, use columns, long multiplication,
   long/short division, bus stop.
6. An explicit `a op b` (op = + − × ÷; ASCII hyphen is never minus, so coordinates stay
   out) decides by the operands:
   - `+ −`: both have ≥ 3 digits and one has ≥ 3 significant digits
     (catches 80,000 − 61,047; skips 4,500 + 3,200 and 5.9 − 1.4);
   - `×`: neither a power of ten, significant digits together ≥ 4 (7.85 × 6, 32 × 18 yes;
     25 × 4, 0.47 × 1,000, 40 × 18 no);
   - `÷`: divisor not a power of ten, dividend ≥ 3 significant digits (784 ÷ 4, 6.48 ÷ 2
     yes; 72 ÷ 3, 4,500 ÷ 300 no).
   If an explicit calculation is present and none is hard: no (order of operations).
7. Word problems (`num`, no explicit calculation): yes with two or more numbers of which one
   has ≥ 3 significant digits ("127 scouts, tents for 6"), or two 2-digit numbers
   ("34 rows of 46 chairs").

Content overrides (`written: true`, set on the question after it is built, as with
`allowDecimal`): `u02-addsub` tier-2 bar model (the numbers sit in the picture),
`u02-multiply` and `u02-divide` tier-3 stories ("a fortnight" hides the 14), `u07-dec-ops`
tier 3 (£9.60 shared by 5). Y5 files stay verbatim copies; they rely on the rules alone.

### 2. The pad — `app/js/ui/scratchpad.js` (new)

`scratchpad({ onHide })` returns one element:
- toolbar: ✏️ Pencil · 🧽 Rubber · ↶ Undo · 🗑 Clear · ✕ Hide;
- a `<canvas>` over a CSS squared-paper background (36 px squares, about 8 mm on the iPad,
  big enough for a finger; 10 rows). The squares are background, so the rubber removes only
  ink;
- pointer events with `touch-action: none` on the canvas only (the page still scrolls
  outside it); once a pen has touched it, finger and palm contacts are ignored; one stroke at
  a time;
- strokes kept as point lists, so Undo and a resize (rotation) redraw them; devicePixelRatio
  scaling for sharp lines;
- nothing goes to localStorage: the drawing belongs to the question and goes with it.

### 3. Question screen — `app/js/ui/session.js` (`itemView`)

- The row under the prompt (now only "📖 Show the explanation again") gets
  "✏️ Scratchpad" as well; it shows whenever the pad is closed.
- `needsPaper(q)` opens the pad before the first render.
- Opening and closing happen in place, without `go()`: the digits already typed on the pad
  and the drawing both survive.
- While the pad is open the screen widens (`.screen.wide`, max 780 px) and, from 700 px wide
  and for `num`/`frac` questions, the pad and the number pad sit side by side: squares on the
  left, keys on the right. That keeps the Check button on screen in portrait (768 × 1024) and
  landscape. Narrower screens, and MC/TF/order questions, stack the pad above the answers.
- After a wrong answer the drawing stays, so he can find his slip next to the hint.

### 4. Styles, service worker, docs

- `app/css/app.css`: `.scratch`, toolbar, canvas, `.work.side` grid, `.screen.wide`.
- `app/sw.js`: add `./js/ui/scratchpad.js` and `./js/maths/written.js` to `ASSETS`; bump
  `CACHE_VERSION` and `BUILD` (`app/js/shell/build.js`) together, v21 → v22.
- `MEMORY.md` decision entry; `CLAUDE.md` phase line (B12); session log; this plan copied to
  `quality_reports/plans/2026-12-05_scratchpad.md`.

## Tests (`app/tests/main.js`)

- Classifier table pinned with real prompts: positives (column +/− including across zeros,
  ×1-digit, long ×, ÷ incl. remainder, decimal × ÷, Y5 word problems); negatives (estimate
  MC, mental trick, known fact, place value, rounding, × ÷ by powers of ten, fractions,
  percentages, coordinates, order of operations).
- Sweep: every `u02-addsub` tier 1, `u02-multiply`/`u02-divide` tiers 1 and 3 and
  `u03-column` question flags; no question whose prompt starts with "Estimate" flags; no
  `frac` question flags.
- Pad in the DOM: a synthetic pointer stroke leaves ink and one stroke; Undo returns to
  none; Clear empties; a touch after a pen is ignored.

## Verification

1. `python tools/run_tests.py` — 0 failed.
2. Preview at 768 × 1024 and 1024 × 768: a column subtraction opens with the pad beside the
   number pad and the Check button visible; a drawn stroke appears; Undo and Clear work;
   hiding and reopening keeps typed digits; a mental question shows only the button; an MC
   question with the pad opened stacks; 375 px wide stacks. Screenshots.
3. Commit on `main`.

## Files

New: `app/js/maths/written.js`, `app/js/ui/scratchpad.js`.
Changed: `app/js/ui/session.js`, `app/css/app.css`, `app/js/maths/content/y6a.js`,
`app/js/maths/content/y6b.js`, `app/sw.js`, `app/js/shell/build.js`, `app/tests/main.js`,
`MEMORY.md`, `CLAUDE.md`.
