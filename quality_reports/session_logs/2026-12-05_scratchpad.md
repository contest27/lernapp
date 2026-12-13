# Session log — 2026-12-05 — B12: Scratchpad for written calculations

**Goal.** Questions that are meant to be done on paper (column +/−, short and long ×,
short and long ÷, decimal calculations) get a scratchpad on the question screen, so
Severin can write the calculation out on the iPad instead of doing it in his head.

**Plan.** `quality_reports/plans/2026-12-05_scratchpad.md` (approved 2026-12-05).

## Decisions

- 2026-12-05 — Squared paper, freehand (finger or pencil), rubber and clear; he sets the
  calculation out himself. (Sebastian.)
- 2026-12-05 — Open by itself on written-method questions, a button on all others.
  (Sebastian.)
- 2026-12-05 — "Written" is decided from the prompt text by one pure function
  (`maths/written.js`), checked against a sweep of all generators; Y6 content may override
  with `q.written`, Y5 files stay verbatim.

## Trail

- Plan approved; contractor mode.
- `maths/written.js`: `needsPaper(q)`, `onPaper(q)`, `plainPrompt()`. The first sweep
  flagged HCF, prime and percentage questions, sequences and "1,600 + 4,300" stories;
  fixed by keywords and by counting only whole 2-digit numbers in the "34 rows of 46"
  rule. Fraction spans are replaced before numbers are read (11/12 reads "1112").
- Content overrides: bar-model subtraction (u02-addsub t2), u02-multiply t3,
  u02-divide t3, u07-dec-ops t3.
- `ui/scratchpad.js` + CSS; `session.js` wires it in place (no `go()`).
- Manual pass found three layout points, all fixed: the Hide button wrapped (now ✕),
  the sheet height is CSS (`clamp(288px, 100dvh − 440px, 468px)`), MC questions pushed
  their last option off screen (stacked sheet 8 squares, screen widens only beside a
  pad), the toolbar wrapped on a phone (icons only under 700 px).
- Verified: gate 122/0; 768×1024 (sheet beside the pad, Check visible, stroke, Undo,
  Hide/reopen keeps the drawing and the typed "25", wrong answer keeps the working),
  1024×768 (everything on screen), 375×812 (stacked), MC and fraction questions.
  The only console errors are `/api/health` 404s, expected without the Pages server.
- Committed `a6cceb2`, pushed to `main` (Sebastian's go-ahead). Cloudflare Pages check on
  the commit: success, 2026-12-05 22:18 UTC. The live site sits behind Cloudflare Access,
  so `sw.js` could not be read from here; v22 reaches the iPad at its next app start.
- Push note: plain `git push` hung on a Git Credential Manager prompt; pushing with
  `env -u GITHUB_TOKEN git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push`
  uses the contest27 keyring login and goes through at once.

## Open

- Live check on the iPad after deploy: finger writing at 36 px squares, and whether a
  pencil is in use (palm rejection only starts after a pencil has touched the sheet).
